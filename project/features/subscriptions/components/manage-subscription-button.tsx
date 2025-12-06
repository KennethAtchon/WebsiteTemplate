/**
 * Manage Subscription Button Component
 *
 * Button that opens the Stripe Customer Portal for users to manage their subscriptions.
 */

"use client";

import { useState } from "react";
import { debugLog } from "@/shared/utils/debug";

interface ManageSubscriptionButtonProps {
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
}

export function ManageSubscriptionButton({
  className = "",
  children = "Manage Subscription",
  disabled = false,
}: ManageSubscriptionButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (loading || disabled) return;

    setLoading(true);

    try {
      // Get Firebase ID token
      const { getAuth } = await import("firebase/auth");
      const auth = getAuth();
      const token = await auth.currentUser?.getIdToken();

      if (!token) {
        throw new Error("User not authenticated");
      }

      const response = await fetch("/api/subscriptions/portal-link", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ error: "Failed to create portal link" }));
        throw new Error(errorData.error || "Failed to create portal link");
      }

      const { url } = await response.json();

      if (!url) {
        throw new Error("No portal URL received");
      }

      // Redirect to Stripe Customer Portal
      window.location.href = url;
    } catch (error) {
      debugLog.error(
        "Error opening customer portal",
        {
          service: "subscription-button",
          operation: "handleClick",
        },
        error
      );

      alert("Failed to open customer portal. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading || disabled}
      className={className}
    >
      {loading ? "Loading..." : children}
    </button>
  );
}

