/**
 * Profile Editor - Modern SaaS Design
 *
 * Modern profile editing component with improved UX and SaaS styling.
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { useApp } from "@/shared/contexts/app-context";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import {
  User,
  Phone,
  MapPin,
  FileText,
  Loader2,
  Save,
  CheckCircle2,
  AlertCircle,
  Shield,
} from "lucide-react";
import { useAuthenticatedFetch } from "@/features/auth/hooks/use-authenticated-fetch";
import { toast } from "sonner";
import { debugLog } from "@/shared/utils/debug";
import { Badge } from "@/shared/components/ui/badge";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { ErrorAlert } from "@/shared/components/custom-ui/error-alert";
import { ApiResponse } from "@/shared/types/api.types";

const COMPONENT_NAME = "ProfileEditor";
const API_ENDPOINT = "/api/customer/profile";
// MESSAGES moved to translations - using t() function instead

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

interface ProfileUpdateResponse {
  profile: Profile;
  message?: string;
}

export function ProfileEditor() {
  const t = useTranslations();
  const { user } = useApp();
  const { authenticatedFetchJson } = useAuthenticatedFetch();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isOAuthUser, setIsOAuthUser] = useState(false);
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
  const [success, setSuccess] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (!user) return;

    try {
      const response =
        await authenticatedFetchJson<ApiResponse<ProfileResponse>>(
          API_ENDPOINT
        );
      // Unwrap the data property from the standardized API response
      const data = response.data;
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
      const errorMessage =
        err instanceof Error ? err.message : t("errors.generic");
      debugLog.error(
        "Failed to fetch profile",
        { component: COMPONENT_NAME },
        err
      );
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [user, authenticatedFetchJson, t]);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user, fetchProfile]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSuccess(false);
    setError("");
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    setError("");
    setSuccess(false);

    try {
      const requestData: any = {
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        notes: formData.notes || null,
      };

      if (!isOAuthUser) {
        requestData.email = formData.email;
      }

      const response = await authenticatedFetchJson<
        ApiResponse<ProfileUpdateResponse>
      >(API_ENDPOINT, {
        method: "PUT",
        body: JSON.stringify(requestData),
      });

      // Unwrap the data property from the standardized API response
      const data = response.data;
      setProfile(data.profile);
      setSuccess(true);
      toast.success(t("account.profile.updated.successfully"));

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : t("errors.generic");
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
      <Card className="border-2">
        <CardContent className="py-16 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="mt-4 text-sm text-muted-foreground">
            {t("account.profile.loading")}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (error && !profile) {
    return (
      <Card className="border-2">
        <CardContent className="py-12 text-center">
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button onClick={fetchProfile}>
            {t("account.profile.try.again")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <User className="h-5 w-5 text-primary" />
                </div>
                {t("account.profile.settings")}
              </CardTitle>
              <CardDescription className="mt-2">
                {t("account.profile.manage.account")}
              </CardDescription>
            </div>
            {isOAuthUser && (
              <Badge variant="secondary">
                {t("account.profile.oauth.account")}
              </Badge>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Main Form Card */}
      <Card className="border-2">
        <CardContent className="p-6 space-y-8">
          {success && (
            <Alert className="border-green-500/50 bg-green-500/10">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-700 font-medium">
                {t("account.profile.updated.successfully")}
              </AlertDescription>
            </Alert>
          )}

          <ErrorAlert error={error} />

          {/* Basic Information Section */}
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                {t("account.profile.basic.information")}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t("account.profile.primary.details")}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium">
                  {t("account.profile.full.name")}
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder={t("account.profile.enter.full.name")}
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  {t("account.profile.email.address")}
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  placeholder={t("account.profile.enter.email")}
                  disabled={isOAuthUser}
                  className="h-11"
                />
                <p className="text-xs text-muted-foreground">
                  {isOAuthUser
                    ? t("account.profile.oauth.email.note")
                    : t("account.profile.email.change.note")}
                </p>
              </div>
            </div>
          </div>

          {/* Contact Information Section */}
          <div className="space-y-6 border-t pt-6">
            <div>
              <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" />
                {t("account.profile.contact.information")}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t("account.profile.how.to.reach")}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium">
                  {t("account.profile.phone.number")}
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder="(123) 456-7890"
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="address"
                  className="text-sm font-medium flex items-center gap-2"
                >
                  <MapPin className="h-3 w-3" />
                  {t("account.profile.address")}
                </Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => handleInputChange("address", e.target.value)}
                  placeholder={t("account.profile.enter.address")}
                  rows={3}
                  className="resize-none"
                />
              </div>
            </div>
          </div>

          {/* Additional Notes Section */}
          <div className="space-y-6 border-t pt-6">
            <div>
              <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                {t("account.profile.additional.information")}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t("account.profile.share.preferences")}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes" className="text-sm font-medium">
                {t("account.profile.notes.preferences")}
              </Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleInputChange("notes", e.target.value)}
                placeholder={t("account.profile.enter.notes")}
                rows={5}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                {t("account.profile.notes.privacy")}
              </p>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t pt-6">
            <div className="text-sm text-muted-foreground">
              {profile && (
                <span>
                  {t("account.profile.last.updated")}{" "}
                  {profile.updatedAt
                    ? new Date(profile.updatedAt).toLocaleDateString()
                    : "N/A"}
                </span>
              )}
            </div>
            <Button
              onClick={handleSave}
              disabled={saving || !hasChanges()}
              className="min-w-[140px] h-11 font-semibold shadow-sm hover:shadow-md transition-all"
              size="lg"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("common.loading")}
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {t("common.save")}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Privacy Notice Card */}
      <Card className="border-2 bg-muted/30">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold mb-2">
                {t("account.profile.privacy.security")}
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1.5">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span>{t("account.profile.encrypted.secure")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span>{t("account.profile.shared.authorized")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span>{t("account.profile.update.delete")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span>{t("account.profile.comply.regulations")}</span>
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
