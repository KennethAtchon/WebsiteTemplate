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
import { getTierConfig } from "@/shared/constants/subscription.constants";
import { toSubscriptionTier } from "@/shared/utils/type-guards/subscription-type-guards";
import {
  isCalculatorFree,
  CALCULATOR_TIER_REQUIREMENTS,
} from "@/shared/utils/permissions/calculator-permissions";
import { getUsageStats } from "@/shared/services/db/services";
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

    // Count only gated calculators (exclude free ones)
    const freeCalculators = (
      Object.keys(CALCULATOR_TIER_REQUIREMENTS) as Array<
        keyof typeof CALCULATOR_TIER_REQUIREMENTS
      >
    ).filter((calc) => isCalculatorFree(calc));

    // Use calculator service to fetch usage stats
    const usageStats = await getUsageStats(authResult.user.id, {
      usageLimit,
      freeCalculatorTypes: freeCalculators,
    });

    return createSuccessResponse(usageStats);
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
export const GET = withGetProtection(getHandler, {
  requireAuth: "user",
  rateLimitType: "customer",
});
