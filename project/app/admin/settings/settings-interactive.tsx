/**
 * Settings Interactive Component - Client Component
 *
 * Handles interactive parts of settings page: form state, API calls, and user data fetching
 */

"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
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
import { useAuthenticatedFetch } from "@/features/auth/hooks/use-authenticated-fetch";
import { debugLog } from "@/shared/utils/debug";
import {
  User,
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";

interface UpdateData {
  name: string;
  phone: string;
  address: string;
  password?: string;
}

interface UserData {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  role?: string;
}

export function SettingsInteractive() {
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
  const [userId, setUserId] = useState<string | null>(null);
  const [fetching, setFetching] = useState<boolean>(true);
  const { authenticatedFetchJson } = useAuthenticatedFetch();

  // Memoize fetch function to prevent unnecessary re-renders
  const fetchUserData = useCallback(async () => {
    try {
      const userData: UserData =
        await authenticatedFetchJson("/api/users/me");

      setUserId(userData.id);
      setForm({
        name: userData.name || "",
        email: userData.email || "",
        phone: userData.phone || "",
        address: userData.address || "",
        role: userData.role || "",
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      debugLog.info("User profile loaded successfully", {
        service: "admin-settings",
        operation: "fetchUserData",
        userId: userData.id,
      });
    } catch (error) {
      const errorMessage = (error as Error).message;
      debugLog.error(
        "Failed to fetch user data",
        {
          service: "admin-settings",
          operation: "fetchUserData",
        },
        error
      );
      setMessage(errorMessage);
    } finally {
      setFetching(false);
    }
  }, [authenticatedFetchJson]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  // Memoize change handler
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
      setMessage("");
    },
    []
  );

  // Memoize validation
  const isFormValid = useMemo(() => {
    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      return false;
    }
    return !!userId;
  }, [form.newPassword, form.confirmPassword, userId]);

  // Memoize submit handler
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setMessage("");

      if (form.newPassword && form.newPassword !== form.confirmPassword) {
        setMessage("New password and confirm password do not match.");
        return;
      }

      if (!userId) {
        setMessage("User ID not found. Please reload the page.");
        return;
      }

      setLoading(true);

      try {
        const updateData: UpdateData = {
          name: form.name,
          phone: form.phone,
          address: form.address,
        };

        if (form.newPassword) {
          updateData.password = form.newPassword;
        }

        await authenticatedFetchJson("/api/users", {
          method: "PATCH",
          body: JSON.stringify({ id: userId, ...updateData }),
        });

        debugLog.info("Settings updated successfully", {
          service: "admin-settings",
          operation: "handleSubmit",
          userId,
          hasPasswordUpdate: !!form.newPassword,
        });
        setMessage("Settings updated successfully.");
        setForm((prev) => ({
          ...prev,
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        }));
      } catch (error) {
        const errorMessage = (error as Error).message;
        debugLog.error(
          "Failed to update settings",
          {
            service: "admin-settings",
            operation: "handleSubmit",
            userId,
          },
          error
        );
        setMessage(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    [form, userId, authenticatedFetchJson]
  );

  // Memoize user info display
  const userInfo = useMemo(
    () => ({
      name: form.name || "Unavailable",
      email: form.email || "Unavailable",
      phone: form.phone || "Unavailable",
      address: form.address || "Unavailable",
      role: form.role || "Unavailable",
    }),
    [form]
  );

  if (fetching) {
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
              {userInfo.name !== "Unavailable" ? (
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
              {userInfo.email !== "Unavailable" ? (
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
            <p className="text-sm font-medium text-muted-foreground">
              Address
            </p>
            <p className="text-base font-semibold">
              {userInfo.address !== "Unavailable" ? (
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
              {userInfo.role !== "Unavailable" ? (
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
                  placeholder="Enter your name"
                  autoComplete="name"
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  value={form.email}
                  readOnly
                  disabled
                  placeholder="Email"
                  autoComplete="email"
                  className="h-11 bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Email cannot be changed
                </p>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  autoComplete="tel"
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter your address"
                  autoComplete="street-address"
                  className="h-11"
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-lg font-semibold">Change Password</h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <Input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    value={form.currentPassword}
                    onChange={handleChange}
                    placeholder="Enter current password"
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
                      placeholder="Enter new password"
                      autoComplete="new-password"
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">
                      Confirm New Password
                    </Label>
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder="Confirm new password"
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
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
