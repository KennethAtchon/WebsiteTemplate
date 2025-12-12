/**
 * Admin Subscriptions Page - Modern SaaS Design
 *
 * Admin view for managing all subscriptions, viewing analytics,
 * and subscription-related operations.
 * Optimized: Server component with client view component.
 */

import { SubscriptionsView } from "@/features/admin/components/subscriptions/subscriptions-view";
import { getTranslations } from "next-intl/server";
import { requireServerAdmin } from "@/shared/services/auth/server-auth";
import { getSubscriptionAnalytics } from "@/shared/services/db/services";
import type { Metadata } from "next";

// Force dynamic rendering since this page requires authentication and user context
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("metadata_admin_subscriptions_title"),
    description: t("metadata_admin_subscriptions_description"),
  };
}

export default async function AdminSubscriptionsPage() {
  await requireServerAdmin();

  // Fetch subscription analytics server-side
  let initialAnalytics = null;
  try {
    initialAnalytics = await getSubscriptionAnalytics();
  } catch {
    // Gracefully fall back - analytics may be unavailable
  }

  return <SubscriptionsView initialAnalytics={initialAnalytics} />;
}
