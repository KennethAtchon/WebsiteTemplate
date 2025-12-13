/**
 * Admin Dashboard Page - Modern SaaS Design
 *
 * Main admin dashboard page with business metrics and analytics.
 * Optimized: Server component with client view component.
 *
 * Fetches initial analytics data in Server Component for faster initial load.
 */

import { Suspense } from "react";
import { DashboardView } from "./components/dashboard-view";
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

/**
 * Loading placeholder for dashboard data
 */
function DashboardLoadingPlaceholder() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-96 animate-pulse rounded-lg bg-muted" />
        <div className="h-96 animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("metadata_admin_dashboard_title"),
    description: t("admin_dashboard_overview"),
  };
}

async function DashboardDataLoader() {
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

export default async function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoadingPlaceholder />}>
      <DashboardDataLoader />
    </Suspense>
  );
}
