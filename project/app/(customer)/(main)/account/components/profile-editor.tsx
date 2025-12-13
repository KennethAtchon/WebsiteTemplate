/**
 * Profile Editor - Modern SaaS Design
 *
 * Modern profile editing component with improved UX and SaaS styling.
 */

"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useApp } from "@/shared/contexts/app-context";
import { updateProfileAction } from "@/app/(customer)/(main)/account/actions";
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
  Loader2,
  Save,
  CheckCircle2,
  AlertCircle,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { debugLog } from "@/shared/utils/debug";
import { Badge } from "@/shared/components/ui/badge";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { ErrorAlert } from "@/shared/components/custom-ui/error-alert";

const COMPONENT_NAME = "ProfileEditor";

interface ProfileEditorProps {
  /**
   * Initial profile data fetched in Server Component.
   * Used to initialize form immediately, eliminating loading state.
   */
  initialProfile?: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    address: string | null;
    role: string;
    timezone: string | null;
    createdAt: Date;
    updatedAt: Date;
  } | null;
}

export function ProfileEditor({ initialProfile }: ProfileEditorProps = {}) {
  const t = useTranslations();
  const router = useRouter();
  const { profile, profileLoading, profileError, isOAuthUser, refreshProfile } =
    useApp();

  // Initialize form data with initialProfile if available, otherwise use empty values
  const [formData, setFormData] = useState({
    name: initialProfile?.name || "",
    email: initialProfile?.email || "",
    phone: initialProfile?.phone || "",
    address: initialProfile?.address || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Update form data when profile loads from app context (overrides initialProfile if different)
  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        address: profile.address || "",
      });
    }
  }, [profile]);

  // Set error from app-context
  useEffect(() => {
    if (profileError) {
      setError(profileError);
    } else {
      setError("");
    }
  }, [profileError]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSuccess(false);
    setError("");
  };

  const handleSave = async () => {
    if (!displayProfile) return;

    setSaving(true);
    setError("");
    setSuccess(false);

    try {
      const updates: {
        name?: string;
        email?: string;
        phone?: string | null;
        address?: string | null;
      } = {
        name: formData.name,
        phone: formData.phone || null,
        address: formData.address || null,
      };

      // Only include email if not OAuth user
      if (!isOAuthUser) {
        updates.email = formData.email;
      }

      // Use Server Action instead of app-context updateProfile
      const result = await updateProfileAction(updates);

      if (!result.success) {
        throw new Error(result.error || t("errors_generic"));
      }

      // Refresh the Server Component to get updated data
      router.refresh();

      // Also refresh app-context profile if it exists (for backward compatibility)
      if (refreshProfile) {
        await refreshProfile();
      }

      setSuccess(true);
      toast.success(t("account_profile_updated_successfully"));

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : t("errors_generic");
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
    if (!displayProfile) return false;
    return (
      formData.name !== (displayProfile.name || "") ||
      (!isOAuthUser && formData.email !== (displayProfile.email || "")) ||
      formData.phone !== (displayProfile.phone || "") ||
      formData.address !== (displayProfile.address || "")
    );
  };

  // Use initialProfile if available, otherwise wait for profile from app context
  const displayProfile =
    profile ||
    (initialProfile
      ? {
          id: initialProfile.id,
          name: initialProfile.name,
          email: initialProfile.email,
          phone: initialProfile.phone,
          address: initialProfile.address,
          role: initialProfile.role,
          timezone: initialProfile.timezone,
          createdAt: initialProfile.createdAt.toString(),
          updatedAt: initialProfile.updatedAt.toString(),
        }
      : null);

  // Only show loading if we don't have initialProfile and profile is still loading
  if (profileLoading && !initialProfile) {
    return (
      <Card className="border-2">
        <CardContent className="py-16 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="mt-4 text-sm text-muted-foreground">
            {t("account_profile_loading")}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (error && !displayProfile) {
    return (
      <Card className="border-2">
        <CardContent className="py-12 text-center">
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button onClick={() => refreshProfile()}>
            {t("account_profile_try_again")}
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
                {t("account_profile_settings")}
              </CardTitle>
              <CardDescription className="mt-2">
                {t("account_profile_manage_account")}
              </CardDescription>
            </div>
            {isOAuthUser && (
              <Badge variant="secondary">
                {t("account_profile_oauth_account")}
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
                {t("account_profile_updated_successfully")}
              </AlertDescription>
            </Alert>
          )}

          <ErrorAlert error={error} />

          {/* Basic Information Section */}
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                {t("account_profile_basic_information")}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t("account_profile_primary_details")}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium">
                  {t("account_profile_full_name")}
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder={t("account_profile_enter_full_name")}
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  {t("account_profile_email_address")}
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  placeholder={t("account_profile_enter_email")}
                  disabled={isOAuthUser}
                  className="h-11"
                />
                <p className="text-xs text-muted-foreground">
                  {isOAuthUser
                    ? t("account_profile_oauth_email_note")
                    : t("account_profile_email_change_note")}
                </p>
              </div>
            </div>
          </div>

          {/* Contact Information Section */}
          <div className="space-y-6 border-t pt-6">
            <div>
              <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" />
                {t("account_profile_contact_information")}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t("account_profile_how_to_reach")}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium">
                  {t("account_profile_phone_number")}
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder={t("account_profile_placeholder_phone")}
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="address"
                  className="text-sm font-medium flex items-center gap-2"
                >
                  <MapPin className="h-3 w-3" />
                  {t("account_profile_address")}
                </Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => handleInputChange("address", e.target.value)}
                  placeholder={t("account_profile_enter_address")}
                  rows={3}
                  className="resize-none"
                />
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t pt-6">
            <div className="text-sm text-muted-foreground">
              {displayProfile && (
                <span>
                  {t("account_profile_last_updated")}{" "}
                  {displayProfile.updatedAt
                    ? new Date(displayProfile.updatedAt).toLocaleDateString()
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
                  {t("common_loading")}
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {t("common_save")}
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
                {t("account_profile_privacy_security")}
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1.5">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span>{t("account_profile_encrypted_secure")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span>{t("account_profile_shared_authorized")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span>{t("account_profile_update_delete")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span>{t("account_profile_comply_regulations")}</span>
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
