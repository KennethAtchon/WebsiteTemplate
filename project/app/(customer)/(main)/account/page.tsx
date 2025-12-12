/**
 * Account Page - Modern SaaS Design
 *
 * User account dashboard with subscription management, usage tracking, and calculator access.
 * Optimized: Server component with client components for interactivity.
 *
 * Fetches initial profile data in Server Component for faster initial load.
 */

import { PageLayout } from "@/shared/components/layout/page-layout";
import { Section } from "@/shared/components/custom-ui/section";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import { AccountInteractive } from "./account-interactive";
import { getTranslations } from "next-intl/server";
import { getServerUser } from "@/shared/services/auth/server-auth";
import {
  getUserProfile,
  getUsageStats,
  getCalculationHistory,
  getCustomerOrders,
} from "@/shared/services/db/services";
import { getTierConfig } from "@/shared/constants/subscription.constants";
import {
  isCalculatorFree,
  CALCULATOR_TIER_REQUIREMENTS,
} from "@/shared/utils/permissions/calculator-permissions";
import { toSubscriptionTier } from "@/shared/utils/type-guards/subscription-type-guards";
import type { Metadata } from "next";

// Force dynamic rendering since we use headers() for auth
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return createPageMetadata({
    title: t("metadata_account_title"),
    description: t("metadata_account_description"),
    path: "/account",
  }).metadata;
}

export default async function AccountPage() {
  const t = await getTranslations();

  // Try to fetch initial profile data in Server Component
  // If auth token is not available, this will be null and client will handle it
  let initialProfile = null;
  let initialUsageStats = null;
  let initialHistory = null;
  let initialOrders = null;

  try {
    const authResult = await getServerUser();
    if (authResult) {
      const [profile, usageData, orders] = await Promise.all([
        getUserProfile(authResult.user.id),
        (async () => {
          try {
            // Get subscription tier from Firebase custom claims
            const stripeRole = toSubscriptionTier(
              authResult.firebaseUser.stripeRole
            );

            if (!stripeRole) {
              return { usageStats: null, history: null };
            }

            const tierConfig = getTierConfig(stripeRole);
            const usageLimit =
              tierConfig.features.maxCalculationsPerMonth === -1
                ? null
                : tierConfig.features.maxCalculationsPerMonth;

            // Get free calculator types
            const freeCalculators = (
              Object.keys(CALCULATOR_TIER_REQUIREMENTS) as Array<
                keyof typeof CALCULATOR_TIER_REQUIREMENTS
              >
            ).filter((calc) => isCalculatorFree(calc));

            // Fetch usage stats and history in parallel
            const [usageStats, historyResult] = await Promise.all([
              getUsageStats(authResult.user.id, {
                usageLimit,
                freeCalculatorTypes: freeCalculators,
              }),
              getCalculationHistory(authResult.user.id, { limit: 10 }),
            ]);

            return {
              usageStats,
              history: historyResult.calculations.map((calc) => ({
                id: calc.id,
                calculationType: calc.calculationType,
                createdAt: calc.createdAt,
                calculationTime: calc.calculationTime,
              })),
            };
          } catch {
            return { usageStats: null, history: null };
          }
        })(),
        (async () => {
          try {
            const ordersResult = await getCustomerOrders(authResult.user.id, {
              page: 1,
              limit: 20,
            });
            // Transform Prisma Order (with Decimal) to client-friendly format
            return {
              ...ordersResult,
              orders: ordersResult.orders.map((order) => ({
                id: order.id,
                createdAt: order.createdAt,
                totalAmount:
                  typeof order.totalAmount === "object" &&
                  "toNumber" in order.totalAmount
                    ? order.totalAmount.toNumber()
                    : Number(order.totalAmount),
                status: order.status || "pending",
              })),
            };
          } catch {
            return null;
          }
        })(),
      ]);

      initialProfile = profile;
      initialUsageStats = usageData.usageStats;
      initialHistory = usageData.history;
      initialOrders = orders;
    }
  } catch {
    // Gracefully fall back to client-side fetching
    // This is expected if auth token is not available in Server Component context
  }

  return (
    <PageLayout variant="customer">
      <Section maxWidth="7xl" padding="sm">
        {/* Header Section - Server Component */}
        <div className="mb-8 space-y-2">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            {t("account_page_title")}
          </h1>
          <p className="text-lg text-muted-foreground">
            {t("account_page_description")}
          </p>
        </div>

        {/* Interactive Tabs - Client Component */}
        <AccountInteractive
          initialProfile={initialProfile}
          initialUsageStats={initialUsageStats}
          initialHistory={initialHistory}
          initialOrders={initialOrders}
        />
      </Section>
    </PageLayout>
  );
}
