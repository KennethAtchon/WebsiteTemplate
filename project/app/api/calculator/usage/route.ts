/**
 * Calculator Usage API Route - Modern SaaS Design
 *
 * GET: Get current usage statistics for the authenticated user
 * Uses Firebase Auth custom claims (stripeRole) to determine tier limits
 */

// External packages
import { NextRequest, NextResponse } from "next/server";

// Features (domain logic)
import { requireAuth } from "@/features/auth/services/firebase-middleware";

// Shared (reusable code)
import {
  getTierConfig,
  toSubscriptionTier,
} from "@/shared/constants/subscription.constants";
import {
  isCalculatorFree,
  CALCULATOR_TIER_REQUIREMENTS,
} from "@/shared/utils/permissions/calculator-permissions";
import { prisma } from "@/shared/services/db/prisma";
import { debugLog } from "@/shared/utils/debug";
import { withGetProtection } from "@/shared/middleware/api-route-protection";
import {
  createSuccessResponse,
  createInternalErrorResponse,
} from "@/shared/utils/api/response-helpers";

async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    // Get subscription tier from Firebase Auth custom claims
    // Use type guard instead of unsafe type assertion
    const stripeRole = toSubscriptionTier(authResult.firebaseUser.stripeRole);

    if (!stripeRole) {
      return createSuccessResponse({
        currentUsage: 0,
        usageLimit: null,
        percentageUsed: 0,
        limitReached: false,
      });
    }

    const tierConfig = getTierConfig(stripeRole);
    const usageLimit =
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

    const currentUsage = await prisma.calculatorUsage.count({
      where: {
        userId: authResult.user.id,
        calculationType: { notIn: freeCalculators },
        createdAt: {
          gte: startOfMonth,
        },
      },
    });

    const percentageUsed =
      usageLimit === null
        ? 0
        : Math.min(100, (currentUsage / usageLimit) * 100);
    const limitReached = usageLimit !== null && currentUsage >= usageLimit;

    // Calculate reset date (end of current month)
    const resetDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    return createSuccessResponse({
      currentUsage,
      usageLimit,
      percentageUsed: Math.round(percentageUsed * 100) / 100,
      limitReached,
      resetDate: resetDate.toISOString(),
    });
  } catch (error) {
    debugLog.error(
      "Error fetching usage stats",
      {
        service: "calculator-api",
        operation: "GET",
      },
      error
    );

    return createInternalErrorResponse(
      "Failed to fetch usage statistics",
      error
    );
  }
}

// API Route Protection
import { paginationQuerySchema } from "@/shared/utils/validation/api-validation";
import { z } from "zod";

const calculatorUsageQuerySchema = paginationQuerySchema.extend({
  type: z.enum(["mortgage", "loan", "investment", "retirement"]).optional(),
});

export const GET = withGetProtection(getHandler, {
  querySchema: calculatorUsageQuerySchema, // Automatic query parameter validation
  requireAuth: "user",
  rateLimitType: "customer",
});
