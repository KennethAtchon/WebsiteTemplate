/**
 * Manage Subscription Button Component
 *
 * Button that opens the Stripe Customer Portal for users to manage their subscriptions.
 */

"use client";

import { useState } from "react";
import { debugLog } from "@/shared/utils/debug";
import { useTranslations } from "next-intl";
import { authenticatedFetch } from "@/shared/services/api/authenticated-fetch";

interface ManageSubscriptionButtonProps {
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
}

export function ManageSubscriptionButton({
  className = "",
  children,
  disabled = false,
}: ManageSubscriptionButtonProps) {
  const t = useTranslations();
  const [loading, setLoading] = useState(false);
  const defaultChildren =
    children || t("account_subscription_manage_subscription");

  const handleClick = async () => {
    if (loading || disabled) return;

    setLoading(true);

    try {
      const response = await authenticatedFetch(
        "/api/subscriptions/portal-link",
        {
          method: "POST",
        }
      );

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

      alert(t("subscription_manage_failed"));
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
      {loading ? t("subscription_manage_loading") : defaultChildren}
    </button>
  );
}
