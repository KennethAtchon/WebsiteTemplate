/**
 * Calculator History API Route - Modern SaaS Design
 *
 * GET: Get calculation history for the authenticated user
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import { getCalculationHistory } from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import { withGetProtection } from "@/shared/middleware/api-route-protection";
import { createInternalErrorResponse } from "@/shared/utils/api/response-helpers";

async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const type = searchParams.get("type") || undefined; // Optional filter by calculation type

    // Use calculator service to fetch history
    const result = await getCalculationHistory(authResult.user.id, {
      page,
      limit,
      type,
    });

    debugLog.info("Calculation history fetched", {
      service: "calculator-api",
      operation: "GET",
      userId: authResult.user.id,
      count: result.calculations.length,
    });

    return NextResponse.json({
      data: result.calculations,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
        hasMore: result.hasMore,
        hasPrevious: result.hasPrevious,
        showing: result.showing,
        from: result.from,
        to: result.to,
      },
    });
  } catch (error) {
    debugLog.error(
      "Error fetching calculation history",
      {
        service: "calculator-api",
        operation: "GET",
      },
      error
    );

    return createInternalErrorResponse(
      "Failed to fetch calculation history",
      error
    );
  }
}

// API Route Protection
export const GET = withGetProtection(getHandler, {
  requireAuth: "user",
  rateLimitType: "customer",
});
