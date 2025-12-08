/**
 * Profile Editor - Modern SaaS Design
 *
 * Modern profile editing component with improved UX and SaaS styling.
 */

"use client";

import { useState, useEffect } from "react";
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
import useSWR from "swr";
import { useSWRFetcher } from "@/shared/hooks/use-swr-fetcher";
import { mutate } from "swr";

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
  const fetcher = useSWRFetcher<ProfileResponse>();

  // Use SWR for profile fetching with 5-minute cache
  const {
    data: profileResponse,
    error: profileError,
    isLoading: loading,
  } = useSWR<ProfileResponse>(user ? API_ENDPOINT : null, fetcher, {
    // 5-minute cache configuration
    revalidateIfStale: false, // Don't automatically revalidate stale data
    revalidateOnFocus: false, // Don't revalidate on window focus (respect 5 min cache)
    revalidateOnReconnect: false, // Don't revalidate on reconnect (respect 5 min cache)
    refreshInterval: 300000, // Refresh every 5 minutes (300000ms)
    dedupingInterval: 2000, // Dedupe requests within 2 seconds
    onError: (err) => {
      debugLog.error(
        "Failed to fetch profile",
        { component: COMPONENT_NAME },
        err
      );
    },
  });

  const profile = profileResponse?.profile || null;
  const isOAuthUser = profileResponse?.isOAuthUser || false;

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Update form data when profile loads
  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        address: profile.address || "",
        notes: profile.notes || "",
      });
    }
  }, [profile]);

  // Set error from SWR
  useEffect(() => {
    if (profileError) {
      const errorMessage =
        profileError instanceof Error
          ? profileError.message
          : t("errors_generic");
      setError(errorMessage);
    }
  }, [profileError, t]);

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

      const response = await authenticatedFetchJson<ProfileUpdateResponse>(
        API_ENDPOINT,
        {
          method: "PUT",
          body: JSON.stringify(requestData),
        }
      );

      // Response is auto-unwrapped by authenticatedFetchJson
      // Update SWR cache with new profile data
      await mutate(
        API_ENDPOINT,
        {
          profile: response.profile,
          isOAuthUser: isOAuthUser,
        },
        false // Don't revalidate immediately
      );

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
            {t("account_profile_loading")}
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
          <Button onClick={() => mutate(API_ENDPOINT)}>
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

          {/* Additional Notes Section */}
          <div className="space-y-6 border-t pt-6">
            <div>
              <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                {t("account_profile_additional_information")}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t("account_profile_share_preferences")}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes" className="text-sm font-medium">
                {t("account_profile_notes_preferences")}
              </Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleInputChange("notes", e.target.value)}
                placeholder={t("account_profile_enter_notes")}
                rows={5}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                {t("account_profile_notes_privacy")}
              </p>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t pt-6">
            <div className="text-sm text-muted-foreground">
              {profile && (
                <span>
                  {t("account_profile_last_updated")}{" "}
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
