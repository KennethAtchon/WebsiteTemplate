"use client";

import React, { useState, useEffect } from "react";
import { Input } from '@/shared/components/ui/input';
import { Button } from '@/shared/components/ui/button';
import { Label } from '@/shared/components/ui/label';
import { Card } from '@/shared/components/ui/card';
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { debugLog } from '@/shared/utils/debug';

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

/**
 * Admin settings page for updating user profile and password
 * @returns JSX.Element - The settings page component
 */
export default function SettingsPage() {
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
  const { authenticatedFetchJson } = useAuthenticatedFetch();

  useEffect(() => {
    /**
     * Fetches user profile data from the API
     */
    async function fetchUserData() {
      try {
        // Fetch user profile data
        const userData: UserData = await authenticatedFetchJson("/api/users/me");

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

        debugLog.info('User profile loaded successfully', {
          service: 'admin-settings',
          operation: 'fetchUserData',
          userId: userData.id
        });
      } catch (error) {
        const errorMessage = (error as Error).message;
        debugLog.error('Failed to fetch user data', {
          service: 'admin-settings',
          operation: 'fetchUserData'
        }, error);
        setMessage(errorMessage);
      }
    }
    fetchUserData();
  }, [authenticatedFetchJson]);

  /**
   * Handles input field changes
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (form.newPassword !== form.confirmPassword) {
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

      debugLog.info('Settings updated successfully', {
        service: 'admin-settings',
        operation: 'handleSubmit',
        userId,
        hasPasswordUpdate: !!form.newPassword
      });
      setMessage("Settings updated successfully.");
      setForm({
        ...form,
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      const errorMessage = (error as Error).message;
      debugLog.error('Failed to update settings', {
        service: 'admin-settings',
        operation: 'handleSubmit',
        userId
      }, error);
      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    
      <div className="max-w-6xl mx-auto mt-10 flex gap-10">
        <Card className="w-1/3 p-6">
        <h3 className="text-xl font-semibold mb-4">Your Information</h3>
        <div className="space-y-3 text-sm">
          <div>
            <strong>Name:</strong> {form.name || <em>Unavailable</em>}
          </div>
          <div>
            <strong>Email:</strong> {form.email || <em>Unavailable</em>}
          </div>
          <div>
            <strong>Phone:</strong> {form.phone || <em>Unavailable</em>}
          </div>
          <div>
            <strong>Address:</strong> {form.address || <em>Unavailable</em>}
          </div>
          <div>
            <strong>Role:</strong> {form.role || <em>Unavailable</em>}
          </div>
        </div>
      </Card>
      <Card className="flex-1 p-8">
        <h2 className="text-2xl font-bold mb-6">Account Settings</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter your name"
              autoComplete="name"
            />
          </div>
          <div>
            <Label htmlFor="email">Email (read-only)</Label>
            <Input
              id="email"
              name="email"
              value={form.email}
              readOnly
              disabled
              placeholder="Email"
              autoComplete="email"
            />
          </div>
          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter your phone number"
              autoComplete="tel"
            />
          </div>
          <div>
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="Enter your address"
              autoComplete="street-address"
            />
          </div>
          <div>
            <Label htmlFor="currentPassword">Current Password</Label>
            <Input
              id="currentPassword"
              name="currentPassword"
              type="password"
              value={form.currentPassword}
              onChange={handleChange}
              placeholder="Enter current password"
              autoComplete="current-password"
            />
          </div>
          <div>
            <Label htmlFor="newPassword">New Password</Label>
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              value={form.newPassword}
              onChange={handleChange}
              placeholder="Enter new password"
              autoComplete="new-password"
            />
          </div>
          <div>
            <Label htmlFor="confirmPassword">Confirm New Password</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Confirm new password"
              autoComplete="new-password"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Saving..." : "Save Changes"}
          </Button>
          {message && (
            <div
              className="text-center mt-2"
              style={{
                color: message.includes("successfully") ? "green" : "red",
              }}
            >
              {message}
            </div>
          )}
        </form>
      </Card>
    </div>
    
  );
}
