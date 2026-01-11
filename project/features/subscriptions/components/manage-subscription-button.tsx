/**
 * Manage Subscription Button Component
 *
 * Button that opens the Stripe Customer Portal for users to manage their subscriptions.
 */

"use client";

import { useState } from "react";
import { debugLog } from "@/shared/utils/debug";
import { useTranslations } from "next-intl";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { Button } from "@/shared/components/ui/button";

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
      // Use authenticatedFetchJson which auto-unwraps { data: { url } } responses
      const { url } = await authenticatedFetchJson<{ url: string }>(
        "/api/subscriptions/portal-link",
        {
          method: "POST",
        }
      );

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
    <Button
      onClick={handleClick}
      disabled={loading || disabled}
      className={className}
    >
      {loading ? t("subscription_manage_loading") : defaultChildren}
    </Button>
  );
}
