/**
 * Account Data Loader - Server Component
 *
 * Handles async data fetching for account page with proper error handling.
 * Wrapped in Suspense boundary for progressive loading.
 */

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

interface AccountData {
  profile: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    address: string | null;
    role: string;
    timezone: string | null;
    createdAt: Date;
    updatedAt: Date;
  } | null;
  usageStats: {
    currentUsage: number;
    usageLimit: number | null;
    percentageUsed: number;
    resetDate?: string;
  } | null;
  history: Array<{
    id: string;
    calculationType: string;
    createdAt: Date;
    calculationTime: number;
  }> | null;
  orders: {
    orders: Array<{
      id: string;
      createdAt: Date;
      totalAmount: string | number;
      status: string;
    }>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
    hasPrevious: boolean;
  } | null;
}

interface AccountDataLoaderProps {
  children: (data: AccountData) => React.ReactNode;
}

export async function AccountDataLoader({ children }: AccountDataLoaderProps) {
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

  return children({
    profile: initialProfile,
    usageStats: initialUsageStats,
    history: initialHistory,
    orders: initialOrders,
  });
}
