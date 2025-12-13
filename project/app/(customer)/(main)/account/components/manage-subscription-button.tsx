/**
 * Manage Subscription Button Component
 *
 * Button that opens the Stripe Customer Portal for users to manage their subscriptions.
 */

"use client";

import { useState } from "react";
import { debugLog } from "@/shared/utils/debug";
import { useTranslations } from "next-intl";
import { createPortalLinkAction } from "@/app/(customer)/(main)/account/actions";
import { Button } from "@/shared/components/ui/button";
import { Loader2 } from "lucide-react";
import { cn } from "@/shared/utils/helpers/utils";

interface ManageSubscriptionButtonProps {
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
  variant?:
    | "default"
    | "destructive"
    | "outline"
    | "secondary"
    | "ghost"
    | "link";
}

export function ManageSubscriptionButton({
  className = "",
  children,
  disabled = false,
  variant = "outline",
}: ManageSubscriptionButtonProps) {
  const t = useTranslations();
  const [loading, setLoading] = useState(false);
  const defaultChildren =
    children || t("account_subscription_manage_subscription");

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

      // Call server action with Firebase ID token
      const result = await createPortalLinkAction(token);

      if (!result.success || !result.url) {
        throw new Error(result.error || "Failed to create portal link");
      }

      // Redirect to Stripe Customer Portal
      window.location.href = result.url;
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
      variant={variant}
      className={cn(className)}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          {t("subscription_manage_loading")}
        </>
      ) : (
        defaultChildren
      )}
    </Button>
  );
}
