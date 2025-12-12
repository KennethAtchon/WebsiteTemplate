/**
 * Admin Dashboard Page - Modern SaaS Design
 *
 * Main admin dashboard page with business metrics and analytics.
 * Optimized: Server component with client view component.
 *
 * Fetches initial analytics data in Server Component for faster initial load.
 */

import { DashboardView } from "@/features/admin/components/dashboard/dashboard-view";
import { getTranslations } from "next-intl/server";
import { requireServerAdmin } from "@/shared/services/auth/server-auth";
import {
  getAnalyticsData,
  getCustomersCount,
  getRevenueData,
  getSubscriptionAnalytics,
} from "@/shared/services/db/services";
import type { Metadata } from "next";

// Force dynamic rendering since we use headers() for auth
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("metadata_admin_dashboard_title"),
    description: t("admin_dashboard_overview"),
  };
}

export default async function DashboardPage() {
  // Require admin authentication
  await requireServerAdmin();

  // Fetch initial analytics data in parallel
  let initialAnalytics = null;
  let initialCustomersCount = null;
  let initialRevenue = null;
  let initialSubscriptions = null;

  try {
    const [analytics, customersCount, revenue, subscriptions] =
      await Promise.all([
        getAnalyticsData(),
        getCustomersCount(),
        getRevenueData().catch(() => null),
        getSubscriptionAnalytics().catch(() => null),
      ]);

    initialAnalytics = analytics;
    initialCustomersCount = customersCount;

    if (revenue) {
      initialRevenue = {
        totalRevenue: revenue.totalRevenue,
        percentChange: revenue.revenueChange,
      };
    }

    if (subscriptions) {
      initialSubscriptions = {
        activeSubscriptions: subscriptions.activeSubscriptions,
        mrr: subscriptions.mrr,
        churnRate: subscriptions.churnRate,
        arpu: subscriptions.arpu,
      };
    }
  } catch {
    // Gracefully fall back - some data may be unavailable
    // This is expected if there are any issues
  }

  return (
    <DashboardView
      initialAnalytics={initialAnalytics}
      initialCustomersCount={initialCustomersCount}
      initialRevenue={initialRevenue}
      initialSubscriptions={initialSubscriptions}
    />
  );
}
