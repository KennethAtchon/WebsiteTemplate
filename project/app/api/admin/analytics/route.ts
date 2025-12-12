import { NextRequest } from "next/server";
import { getAnalyticsData } from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import { withAdminProtection } from "@/shared/middleware/api-route-protection";
import {
  createSuccessResponse,
  createInternalErrorResponse,
} from "@/shared/utils/api/response-helpers";

/**
 * Analytics API route for admin dashboard.
 * Returns conversion rates, appointment completion metrics, and month-over-month comparisons.
 */
async function getHandler(_request: NextRequest) {
  // Verify admin authentication
  try {
    // Use analytics service to fetch data
    const analyticsData = await getAnalyticsData();

    return createSuccessResponse(analyticsData);
  } catch (error) {
    debugLog.error(
      "Failed to fetch analytics data",
      { service: "admin-analytics", operation: "GET" },
      error
    );
    return createInternalErrorResponse("Failed to fetch analytics data", error);
  }
}

// API Route Protection
export const GET = withAdminProtection(getHandler, {
  rateLimitType: "admin",
});
