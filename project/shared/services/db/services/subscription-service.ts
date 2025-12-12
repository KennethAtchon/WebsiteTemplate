/**
 * Subscription Service - Data Access Layer
 *
 * Provides reusable operations for subscription analytics from Firestore.
 * Used by both Server Components and API routes.
 *
 * @example
 * ```typescript
 * // In Server Component
 * const analytics = await getSubscriptionAnalytics();
 * ```
 */

import { getFirestore } from "@/shared/services/firebase/admin";
import {
  getTierConfig,
  SubscriptionTier,
} from "@/shared/constants/subscription.constants";
import { STRIPE_MAP } from "@/shared/constants/stripe.constants";
import { debugLog } from "@/shared/utils/debug";

export interface SubscriptionAnalytics {
  activeSubscriptions: number;
  mrr: number;
  arr: number;
  arpu: number;
  churnRate: number;
  tierDistribution: {
    basic: number;
    pro: number;
    enterprise: number;
  };
  statusDistribution: {
    active: number;
    trialing: number;
    past_due: number;
    canceled: number;
  };
  revenueByTier: Array<{
    tier: string;
    revenue: number;
    count: number;
  }>;
  total: {
    total: number;
    active: number;
    trialing: number;
  };
}

export interface CurrentSubscription {
  tier: string | null;
  billingCycle: "monthly" | "annual" | null;
}

/**
 * Get current subscription for a user from Firestore
 *
 * @param firebaseUid - Firebase UID of the user
 * @returns Current subscription tier and billing cycle, or null if no subscription
 */
export async function getCurrentSubscription(
  firebaseUid: string
): Promise<CurrentSubscription | null> {
  try {
    const db = getFirestore();
    const customerRef = db.collection("customers").doc(firebaseUid);
    const subscriptionsRef = customerRef.collection("subscriptions");

    // Get active subscriptions
    const subscriptionsSnapshot = await subscriptionsRef
      .where("status", "in", ["active", "trialing"])
      .get();

    if (subscriptionsSnapshot.empty) {
      return {
        tier: null,
        billingCycle: null,
      };
    }

    // Get the first active subscription
    const subscriptionDoc = subscriptionsSnapshot.docs[0];
    const subData = subscriptionDoc.data();

    // Extract tier from metadata
    const tierFromMetadata = subData.metadata?.tier || "basic";

    // Determine billing cycle from Stripe price ID or metadata
    let billingCycle: "monthly" | "annual" | null = null;

    if (subData.metadata?.billingCycle) {
      billingCycle = subData.metadata.billingCycle as "monthly" | "annual";
    } else if (subData.items?.data?.[0]?.price?.interval) {
      // Extract from Stripe subscription items
      const interval = subData.items.data[0].price.interval;
      billingCycle = interval === "month" ? "monthly" : "annual";
    } else if (subData.items?.data?.[0]?.price?.id) {
      // Determine from price ID by checking against STRIPE_MAP
      const priceId = subData.items.data[0].price.id;
      for (const [, tierConfig] of Object.entries(STRIPE_MAP.tiers)) {
        if (tierConfig.prices.monthly.priceId === priceId) {
          billingCycle = "monthly";
          break;
        } else if (tierConfig.prices.annual.priceId === priceId) {
          billingCycle = "annual";
          break;
        }
      }
    }

    return {
      tier: tierFromMetadata,
      billingCycle,
    };
  } catch (error) {
    debugLog.error(
      "Error fetching current subscription",
      {
        service: "subscription-service",
        operation: "getCurrentSubscription",
      },
      error
    );
    return null;
  }
}

/**
 * Get subscription analytics from Firestore
 * Calculates MRR, ARR, ARPU, churn rate, and tier distribution.
 *
 * @returns Subscription analytics data
 */
export async function getSubscriptionAnalytics(): Promise<SubscriptionAnalytics> {
  try {
    const db = getFirestore();
    const customersRef = db.collection("customers");
    const customersSnapshot = await customersRef.get();

    const allSubscriptions: Array<{
      tier: string;
      status: string;
      canceledAt: Date | null;
    }> = [];
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Collect all subscriptions from Firestore
    for (const customerDoc of customersSnapshot.docs) {
      const subscriptionsRef = customerDoc.ref.collection("subscriptions");
      const subscriptionsSnapshot = await subscriptionsRef.get();

      for (const subDoc of subscriptionsSnapshot.docs) {
        const subData = subDoc.data();

        // Extract tier from metadata or product metadata
        const tierFromMetadata =
          subData.metadata?.tier ||
          subData.items?.data?.[0]?.price?.product?.metadata?.firebaseRole ||
          "basic";

        const status = subData.status || "incomplete";
        const canceledAt = subData.canceled_at
          ? new Date(subData.canceled_at * 1000)
          : null;

        allSubscriptions.push({
          tier: tierFromMetadata,
          status,
          canceledAt,
        });
      }
    }

    // Filter active subscriptions
    const activeSubscriptions = allSubscriptions.filter(
      (sub) => sub.status === "active" || sub.status === "trialing"
    );

    // Calculate MRR (Monthly Recurring Revenue)
    let mrr = 0;
    activeSubscriptions.forEach((sub) => {
      const tierConfig = getTierConfig(sub.tier as SubscriptionTier);
      if (tierConfig) {
        mrr += tierConfig.price;
      }
    });

    // Calculate ARR (Annual Recurring Revenue)
    const arr = mrr * 12;

    // Calculate ARPU (Average Revenue Per User)
    const arpu =
      activeSubscriptions.length > 0 ? mrr / activeSubscriptions.length : 0;

    // Calculate tier distribution
    const tierDistribution = {
      basic: activeSubscriptions.filter((s) => s.tier === "basic").length,
      pro: activeSubscriptions.filter((s) => s.tier === "pro").length,
      enterprise: activeSubscriptions.filter((s) => s.tier === "enterprise")
        .length,
    };

    // Calculate status distribution
    const statusDistribution = {
      active: allSubscriptions.filter((s) => s.status === "active").length,
      trialing: allSubscriptions.filter((s) => s.status === "trialing").length,
      past_due: allSubscriptions.filter((s) => s.status === "past_due").length,
      canceled: allSubscriptions.filter((s) => s.status === "canceled").length,
    };

    // Get canceled subscriptions in last 30 days for churn calculation
    const canceledRecently = allSubscriptions.filter(
      (sub) =>
        sub.status === "canceled" &&
        sub.canceledAt &&
        sub.canceledAt >= thirtyDaysAgo
    ).length;

    // Simple churn rate calculation (canceled in last 30 days / total active)
    const churnRate =
      activeSubscriptions.length > 0
        ? (canceledRecently / activeSubscriptions.length) * 100
        : 0;

    // Calculate revenue by tier
    const revenueByTier = [
      {
        tier: "basic",
        revenue: tierDistribution.basic * getTierConfig("basic").price,
        count: tierDistribution.basic,
      },
      {
        tier: "pro",
        revenue: tierDistribution.pro * getTierConfig("pro").price,
        count: tierDistribution.pro,
      },
      {
        tier: "enterprise",
        revenue:
          tierDistribution.enterprise * getTierConfig("enterprise").price,
        count: tierDistribution.enterprise,
      },
    ];

    debugLog.info("Subscription analytics fetched from Firestore", {
      service: "subscription-service",
      operation: "getSubscriptionAnalytics",
    });

    return {
      activeSubscriptions: activeSubscriptions.length,
      mrr: Math.round(mrr * 100) / 100,
      arr: Math.round(arr * 100) / 100,
      arpu: Math.round(arpu * 100) / 100,
      churnRate: Math.round(churnRate * 100) / 100,
      tierDistribution,
      statusDistribution,
      revenueByTier,
      total: {
        total: allSubscriptions.length,
        active: statusDistribution.active,
        trialing: statusDistribution.trialing,
      },
    };
  } catch (error) {
    debugLog.error(
      "Error fetching subscription analytics",
      {
        service: "subscription-service",
        operation: "getSubscriptionAnalytics",
      },
      error
    );
    throw error;
  }
}
