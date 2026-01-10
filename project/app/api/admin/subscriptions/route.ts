/**
 * Admin Subscriptions API Route - Modern SaaS Design
 *
 * GET: List all subscriptions with filtering and pagination
 * Queries Firestore subscriptions collection managed by Firebase Stripe Extension
 *
 * ARCHITECTURE NOTE:
 * ==================
 * This route queries Firestore for SUBSCRIPTIONS only.
 *
 * For one-time orders:
 *   - Use: /api/admin/orders (queries Prisma)
 *   - Orders are stored in Prisma for one-time purchases
 *
 * Separation:
 *   - Subscriptions → Firestore (this route, managed by Firebase Extension)
 *   - One-time Orders → Prisma (/api/admin/orders)
 *
 * Subscriptions are automatically synced from Stripe to Firestore via Firebase Extension.
 * No manual sync needed - Firebase Extension handles all subscription lifecycle events.
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/firebase-middleware";
import { prisma } from "@/shared/services/db/prisma";
import { getFirestore } from "firebase-admin/firestore";
import { debugLog } from "@/shared/utils/debug";
import { withAdminProtection } from "@/shared/middleware/api-route-protection";
import {
  createSuccessResponse,
  createInternalErrorResponse,
} from "@/shared/utils/api/response-helpers";
import { getTierConfig } from "@/shared/constants/subscription.constants";
import {
  isCalculatorFree,
  CALCULATOR_TIER_REQUIREMENTS,
} from "@/shared/utils/permissions/calculator-permissions";

async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) {
    return adminResult;
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const status = searchParams.get("status");
    const tier = searchParams.get("tier");
    const search = searchParams.get("search");

    const db = getFirestore();

    // Query all subscriptions from Firestore
    // Structure: customers/{uid}/subscriptions/{subscriptionId}
    const customersRef = db.collection("customers");
    const customersSnapshot = await customersRef.get();

    interface SubscriptionData {
      id: string;
      userId: string;
      user: { id: string; name: string; email: string };
      tier: string;
      status: string;
      stripeCustomerId: string | null;
      stripeSubscriptionId: string;
      usageCount: number;
      usageLimit: number | null;
      currentPeriodStart: Date | null;
      currentPeriodEnd: Date | null;
      createdAt: Date;
      updatedAt: Date;
    }

    const allSubscriptions: SubscriptionData[] = [];

    // Collect all subscriptions from all customers
    for (const customerDoc of customersSnapshot.docs) {
      const subscriptionsRef = customerDoc.ref.collection("subscriptions");
      const subscriptionsSnapshot = await subscriptionsRef.get();

      for (const subDoc of subscriptionsSnapshot.docs) {
        const subData = subDoc.data();

        // Get user info from Prisma
        const dbUser = await prisma.user.findUnique({
          where: { firebaseUid: customerDoc.id },
          select: {
            id: true,
            name: true,
            email: true,
          },
        });

        // Extract tier from metadata or product metadata
        const tierFromMetadata =
          subData.metadata?.tier ||
          subData.items?.data?.[0]?.price?.product?.metadata?.firebaseRole ||
          "basic";

        // Helper function to convert Firestore timestamp to Date
        const convertTimestamp = (timestamp: unknown): Date | null => {
          if (!timestamp) return null;
          // If it's a Firestore Timestamp object with toDate method
          if (
            timestamp &&
            typeof timestamp === "object" &&
            "toDate" in timestamp &&
            typeof timestamp.toDate === "function"
          ) {
            return timestamp.toDate();
          }
          // If it's a Firestore Timestamp object with seconds property
          if (
            timestamp &&
            typeof timestamp === "object" &&
            "seconds" in timestamp &&
            typeof timestamp.seconds === "number"
          ) {
            return new Date(timestamp.seconds * 1000);
          }
          // If it's already a Date
          if (timestamp instanceof Date) {
            return timestamp;
          }
          // If it's a number (Unix timestamp)
          if (typeof timestamp === "number") {
            // Check if it's in seconds (less than year 2100 in seconds) or milliseconds
            // Timestamps in seconds are typically < 1e12 (year ~2001-2286)
            // Timestamps in milliseconds are typically > 1e12
            if (timestamp < 1e12) {
              // It's in seconds, convert to milliseconds
              return new Date(timestamp * 1000);
            } else {
              // It's already in milliseconds
              return new Date(timestamp);
            }
          }
          return null;
        };

        // Get usage data if user exists in Prisma
        let usageCount = 0;
        let usageLimit: number | null = null;

        if (dbUser) {
          try {
            const tierConfig = getTierConfig(
              tierFromMetadata as "basic" | "pro" | "enterprise"
            );
            usageLimit =
              tierConfig.features.maxCalculationsPerMonth === -1
                ? null
                : tierConfig.features.maxCalculationsPerMonth;

            // Count calculations for current month
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

            // Count only gated calculators (exclude free ones)
            const freeCalculators = (
              Object.keys(CALCULATOR_TIER_REQUIREMENTS) as Array<
                keyof typeof CALCULATOR_TIER_REQUIREMENTS
              >
            ).filter((calc) => isCalculatorFree(calc));

            usageCount = await prisma.calculatorUsage.count({
              where: {
                userId: dbUser.id,
                calculationType: { notIn: freeCalculators },
                createdAt: {
                  gte: startOfMonth,
                },
              },
            });
          } catch (usageError) {
            debugLog.warn(
              "Failed to fetch usage for subscription",
              {
                service: "admin-subscriptions-api",
                userId: dbUser.id,
              },
              usageError
            );
          }
        }

        const subscription: SubscriptionData = {
          id: subDoc.id,
          userId: customerDoc.id,
          user: dbUser || {
            id: customerDoc.id,
            name: subData.metadata?.userEmail || "Unknown",
            email: subData.metadata?.userEmail || "",
          },
          tier: tierFromMetadata,
          status: subData.status || "incomplete",
          stripeCustomerId: subData.customer,
          stripeSubscriptionId: subData.id,
          usageCount,
          usageLimit,
          currentPeriodStart: convertTimestamp(subData.current_period_start),
          currentPeriodEnd: convertTimestamp(subData.current_period_end),
          createdAt: subData.created
            ? convertTimestamp(subData.created) ||
              subDoc.createTime?.toDate() ||
              new Date()
            : subDoc.createTime?.toDate() || new Date(),
          updatedAt: subData.updated
            ? convertTimestamp(subData.updated) ||
              subDoc.updateTime?.toDate() ||
              new Date()
            : subDoc.updateTime?.toDate() || new Date(),
        };

        // Apply filters
        if (status && status !== "all" && subscription.status !== status) {
          continue;
        }

        if (tier && tier !== "all" && subscription.tier !== tier) {
          continue;
        }

        if (search) {
          const searchLower = search.toLowerCase();
          const matchesSearch =
            subscription.userId.toLowerCase().includes(searchLower) ||
            subscription.stripeCustomerId
              ?.toLowerCase()
              .includes(searchLower) ||
            subscription.stripeSubscriptionId
              ?.toLowerCase()
              .includes(searchLower) ||
            subscription.user?.email?.toLowerCase().includes(searchLower);

          if (!matchesSearch) {
            continue;
          }
        }

        allSubscriptions.push(subscription);
      }
    }

    // Sort by createdAt descending
    allSubscriptions.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );

    // Apply pagination
    const total = allSubscriptions.length;
    const skip = (page - 1) * limit;
    const paginatedSubscriptions = allSubscriptions.slice(skip, skip + limit);

    // Serialize dates to ISO strings for JSON response
    const serializedSubscriptions = paginatedSubscriptions.map((sub) => ({
      ...sub,
      currentPeriodStart: sub.currentPeriodStart
        ? sub.currentPeriodStart.toISOString()
        : null,
      currentPeriodEnd: sub.currentPeriodEnd
        ? sub.currentPeriodEnd.toISOString()
        : null,
      createdAt: sub.createdAt.toISOString(),
      updatedAt: sub.updatedAt.toISOString(),
    })) as Array<
      Omit<
        SubscriptionData,
        "currentPeriodStart" | "currentPeriodEnd" | "createdAt" | "updatedAt"
      > & {
        currentPeriodStart: string | null;
        currentPeriodEnd: string | null;
        createdAt: string;
        updatedAt: string;
      }
    >;

    debugLog.info("Admin subscriptions fetched from Firestore", {
      service: "admin-subscriptions-api",
      operation: "GET",
      count: paginatedSubscriptions.length,
      total,
    });

    // Return in old format for backward compatibility with existing components
    // TODO: Update components to use new { data, pagination } format
    return createSuccessResponse({
      subscriptions: serializedSubscriptions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: skip + paginatedSubscriptions.length < total,
      },
    });
  } catch (error) {
    debugLog.error(
      "Error fetching admin subscriptions",
      {
        service: "admin-subscriptions-api",
        operation: "GET",
      },
      error
    );

    return createInternalErrorResponse("Failed to fetch subscriptions", error);
  }
}

// API Route Protection
import { paginationQuerySchema } from "@/shared/utils/validation/api-validation";

const adminSubscriptionsQuerySchema = paginationQuerySchema.extend({
  status: z
    .enum(["active", "canceled", "past_due", "trialing", "paused"])
    .optional(),
  tier: z.enum(["free", "basic", "pro", "enterprise"]).optional(),
});

export const GET = withAdminProtection(getHandler, {
  querySchema: adminSubscriptionsQuerySchema, // Automatic query parameter validation
  rateLimitType: "admin",
});
