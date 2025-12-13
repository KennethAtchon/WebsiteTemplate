/**
 * Admin Orders API (Developer tooling / introspection)
 *
 * NOTE: Admin UI primarily uses Server Components + Server Actions.
 * This endpoint exists to support developer tooling that references /api/admin/orders.
 */

import { NextRequest } from "next/server";
import { withAdminProtection } from "@/shared/middleware/api-route-protection";
import { getOrders } from "@/shared/services/db/services";
import {
  createBadRequestResponse,
  createInternalErrorResponse,
  createSuccessResponse,
} from "@/shared/utils/api/response-helpers";
import { debugLog } from "@/shared/utils/debug";

async function getHandler(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const search = searchParams.get("search") || undefined;
    const status = searchParams.get("status") || undefined;
    const includeDeleted = searchParams.get("includeDeleted") === "true";

    if (Number.isNaN(page) || Number.isNaN(limit) || page < 1 || limit < 1) {
      return createBadRequestResponse("Invalid pagination parameters");
    }

    const data = await getOrders({ page, limit, search, status, includeDeleted });
    return createSuccessResponse(data);
  } catch (error) {
    debugLog.error(
      "Failed to fetch admin orders",
      { service: "admin-orders-api", operation: "GET" },
      error
    );
    return createInternalErrorResponse("Failed to fetch orders", error);
  }
}

export const GET = withAdminProtection(getHandler, { rateLimitType: "admin" });


