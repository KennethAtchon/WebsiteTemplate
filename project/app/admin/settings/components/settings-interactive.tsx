/**
 * Settings Interactive Component - Client Component
 *
 * Handles interactive parts of settings page: form state and server actions.
 * Uses server actions for profile and password updates.
 */

"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  updateAdminProfileAction,
  updateAdminPasswordAction,
} from "../actions";
import { User, Lock, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";

interface SettingsInteractiveProps {
  /**
   * Initial profile data fetched in Server Component.
   */
  initialProfile?: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    address: string | null;
    role: string | null;
    timezone: string | null;
    createdAt: Date;
    updatedAt: Date;
  } | null;
}

export function SettingsInteractive({
  initialProfile,
}: SettingsInteractiveProps) {
  const t = useTranslations();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    role: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [profile, setProfile] = useState(initialProfile);

  // Initialize form from profile when it loads
  useEffect(() => {
    if (profile) {
      setForm({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        address: profile.address || "",
        role: profile.role || "",
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    }
  }, [profile]);

  // Memoize change handler
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setMessage("");
  }, []);

  // Memoize validation
  const isFormValid = useMemo(() => {
    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      return false;
    }
    return !!profile?.id;
  }, [form.newPassword, form.confirmPassword, profile]);

  // Submit handler using server actions
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setMessage("");

      if (form.newPassword && form.newPassword !== form.confirmPassword) {
        setMessage("New password and confirm password do not match.");
        return;
      }

      if (!profile?.id) {
        setMessage("User profile not loaded. Please reload the page.");
        return;
      }

      setLoading(true);

      try {
        // Update profile fields using server action
        const profileResult = await updateAdminProfileAction({
          name: form.name,
          phone: form.phone || null,
          address: form.address || null,
        });

        if (!profileResult.success) {
          setMessage(profileResult.error || "Failed to update profile");
          setLoading(false);
          return;
        }

        // Update local profile state (preserve role from current profile)
        if (profileResult.profile) {
          setProfile({
            ...profileResult.profile,
            role: profile?.role || null,
          });
        }

        // Handle password update separately if provided
        if (form.newPassword) {
          const passwordResult = await updateAdminPasswordAction({
            currentPassword: form.currentPassword,
            newPassword: form.newPassword,
          });

          if (!passwordResult.success) {
            setMessage(
              passwordResult.error ||
                "Profile updated but password update failed"
            );
            setLoading(false);
            return;
          }
        }

        setMessage("Settings updated successfully.");
        setForm((prev) => ({
          ...prev,
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        }));
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to update settings";
        setMessage(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    [form, profile]
  );

  // Memoize user info display
  const userInfo = useMemo(
    () => ({
      name: form.name || t("common_unavailable"),
      email: form.email || t("common_unavailable"),
      phone: form.phone || t("common_unavailable"),
      address: form.address || t("common_unavailable"),
      role: form.role || t("common_unavailable"),
    }),
    [form, t]
  );

  if (!profile) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Profile Info Card */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Your Information
          </CardTitle>
          <CardDescription>Current account details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Name</p>
            <p className="text-base font-semibold">
              {userInfo.name !== t("common_unavailable") ? (
                userInfo.name
              ) : (
                <span className="text-muted-foreground italic">
                  {userInfo.name}
                </span>
              )}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Email</p>
            <p className="text-base font-semibold">
              {userInfo.email !== t("common_unavailable") ? (
                userInfo.email
              ) : (
                <span className="text-muted-foreground italic">
                  {userInfo.email}
                </span>
              )}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Phone</p>
            <p className="text-base font-semibold">
              {userInfo.phone !== "Unavailable" ? (
                userInfo.phone
              ) : (
                <span className="text-muted-foreground italic">
                  {userInfo.phone}
                </span>
              )}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Address</p>
            <p className="text-base font-semibold">
              {userInfo.address !== t("common_unavailable") ? (
                userInfo.address
              ) : (
                <span className="text-muted-foreground italic">
                  {userInfo.address}
                </span>
              )}
            </p>
          </div>
          <div className="space-y-1 pt-2 border-t">
            <p className="text-sm font-medium text-muted-foreground">Role</p>
            <p className="text-base font-semibold">
              {userInfo.role !== t("common_unavailable") ? (
                userInfo.role
              ) : (
                <span className="text-muted-foreground italic">
                  {userInfo.role}
                </span>
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Settings Form */}
      <Card className="lg:col-span-2 border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-primary" />
            Account Settings
          </CardTitle>
          <CardDescription>
            Update your profile information and password
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder={t("admin_settings_placeholder_name")}
                  autoComplete="name"
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">{t("common_email_address")}</Label>
                <Input
                  id="email"
                  name="email"
                  value={form.email}
                  readOnly
                  disabled
                  placeholder={t("admin_settings_placeholder_email")}
                  autoComplete="email"
                  className="h-11 bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  {t("common_email_cannot_be_changed")}
                </p>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">{t("common_phone_number")}</Label>
                <Input
                  id="phone"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder={t("admin_settings_placeholder_phone")}
                  autoComplete="tel"
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">{t("common_address")}</Label>
                <Input
                  id="address"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder={t("admin_settings_placeholder_address")}
                  autoComplete="street-address"
                  className="h-11"
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-lg font-semibold">
                {t("common_change_password")}
              </h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">
                    {t("common_current_password")}
                  </Label>
                  <Input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    value={form.currentPassword}
                    onChange={handleChange}
                    placeholder={t(
                      "admin_settings_placeholder_current_password"
                    )}
                    autoComplete="current-password"
                    className="h-11"
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password</Label>
                    <Input
                      id="newPassword"
                      name="newPassword"
                      type="password"
                      value={form.newPassword}
                      onChange={handleChange}
                      placeholder={t("admin_settings_placeholder_new_password")}
                      autoComplete="new-password"
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">
                      {t("common_confirm_new_password")}
                    </Label>
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder={t(
                        "admin_settings_placeholder_confirm_password"
                      )}
                      autoComplete="new-password"
                      className="h-11"
                    />
                  </div>
                </div>
              </div>
            </div>

            {message && (
              <Alert
                variant={
                  message.includes("successfully") ? "default" : "destructive"
                }
                className="border-2"
              >
                {message.includes("successfully") ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <AlertDescription className="font-medium">
                  {message}
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              disabled={loading || !isFormValid}
              className="w-full h-11 font-semibold shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("common_loading")}
                </>
              ) : (
                t("common_save")
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
