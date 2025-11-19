"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/features/auth/components/firebase-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { User, Phone, Heart, Loader2, Save } from "lucide-react";
import { useAuthenticatedFetch } from "@/features/auth/hooks/use-authenticated-fetch";
import { toast } from "sonner";
import { debugLog } from "@/shared/utils/debug";

// Constants
const COMPONENT_NAME = "ProfileEditor";
const API_ENDPOINT = "/api/customer/profile";
const FORM_FIELDS = {
  name: "name",
  email: "email",
  phone: "phone",
  address: "address",
  notes: "notes",
} as const;

const MESSAGES = {
  success: "Profile updated successfully!",
  fetchError: "Failed to fetch profile",
  updateError: "Failed to update profile",
  emailChangeNote: "Changing your email will update your login credentials.",
  oauthEmailNote: "Email cannot be changed for Google/OAuth accounts. Please update through your OAuth provider.",
  notesPrivacy: "This information helps us provide you with better service. All information is kept confidential.",
} as const;

const PLACEHOLDERS = {
  name: "Enter your full name",
  email: "Enter your email address",
  phone: "Enter your phone number",
  address: "Enter your full address",
  notes: "Enter any additional notes or preferences here...",
} as const;

interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ProfileResponse {
  profile: Profile;
  isOAuthUser: boolean;
}

export function ProfileEditor() {
  const { user } = useAuth()
  const { authenticatedFetchJson } = useAuthenticatedFetch()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isOAuthUser, setIsOAuthUser] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchProfile = useCallback(async () => {
    if (!user) return;

    try {
      const data: ProfileResponse = await authenticatedFetchJson(API_ENDPOINT);
      setProfile(data.profile);
      setIsOAuthUser(data.isOAuthUser);
      setFormData({
        name: data.profile.name || "",
        email: data.profile.email || "",
        phone: data.profile.phone || "",
        address: data.profile.address || "",
        notes: data.profile.notes || "",
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : MESSAGES.fetchError;
      debugLog.error(
        "Failed to fetch profile",
        { component: COMPONENT_NAME },
        err
      );
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchProfile()
    }
  }, [user, fetchProfile])

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    setError("");

    try {
      const requestData: any = {
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        notes: formData.notes || null,
      };

      // Only include email for non-OAuth users
      if (!isOAuthUser) {
        requestData.email = formData.email;
      }

      const data = await authenticatedFetchJson<ProfileResponse>(API_ENDPOINT, {
        method: "PUT",
        body: JSON.stringify(requestData),
      });

      setProfile(data.profile);
      toast.success(MESSAGES.success);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : MESSAGES.updateError;
      debugLog.error(
        "Failed to update profile",
        { component: COMPONENT_NAME },
        err
      );
      setError(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = () => {
    if (!profile) return false;

    return (
      formData.name !== (profile.name || "") ||
      (!isOAuthUser && formData.email !== (profile.email || "")) ||
      formData.phone !== (profile.phone || "") ||
      formData.address !== (profile.address || "") ||
      formData.notes !== (profile.notes || "")
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
        </CardContent>
      </Card>
    );
  }

  if (error && !profile) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-lg text-red-600">Error: {error}</p>
          <Button onClick={fetchProfile} className="mt-4">
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Profile Information
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <div className="bg-destructive/10 border border-destructive/20 text-destructive p-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid gap-4">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
              Basic Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange(FORM_FIELDS.name, e.target.value)}
                  placeholder={PLACEHOLDERS.name}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange(FORM_FIELDS.email, e.target.value)}
                  placeholder={PLACEHOLDERS.email}
                  disabled={isOAuthUser}
                />
                <p className="text-xs text-muted-foreground">
                  {isOAuthUser ? MESSAGES.oauthEmailNote : MESSAGES.emailChangeNote}
                </p>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Contact Information
            </h3>
            
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => handleInputChange(FORM_FIELDS.phone, e.target.value)}
                placeholder={PLACEHOLDERS.phone}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={formData.address}
                onChange={(e) => handleInputChange(FORM_FIELDS.address, e.target.value)}
                placeholder={PLACEHOLDERS.address}
                rows={3}
              />
            </div>
          </div>

          {/* Additional Notes */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide flex items-center gap-2">
              <Heart className="h-4 w-4" />
              Additional Information
            </h3>
            
            <div className="space-y-2">
              <Label htmlFor="notes">
                Notes & Preferences
              </Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleInputChange(FORM_FIELDS.notes, e.target.value)}
                placeholder={PLACEHOLDERS.notes}
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                {MESSAGES.notesPrivacy}
              </p>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {profile && (
              <>Last updated: {profile.updatedAt ? new Date(profile.updatedAt).toLocaleDateString() : "N/A"}</>
            )}
          </div>
          <Button
            onClick={handleSave}
            disabled={saving || !hasChanges()}
            className="flex items-center gap-2"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>

        {/* Privacy Notice */}
        <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg text-sm">
          <h4 className="font-medium mb-2">Privacy & Security</h4>
          <ul className="text-muted-foreground space-y-1">
            <li>• Your personal information is encrypted and secure</li>
            <li>• Information is only shared with authorized personnel</li>
            <li>• You can update or delete your information at any time</li>
            <li>• We comply with all privacy regulations</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}