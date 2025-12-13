/**
 * Shared Contact Messages API (Admin-only)
 *
 * Admin pages use Server Actions, but developer tooling references this endpoint.
 * Keep admin-only because it returns potentially sensitive PII.
 */

import { NextRequest } from "next/server";
import { withAdminProtection } from "@/shared/middleware/api-route-protection";
import { getContactMessages } from "@/shared/services/db/services";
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
    const dateFrom = searchParams.get("dateFrom") || undefined;
    const dateTo = searchParams.get("dateTo") || undefined;

    if (Number.isNaN(page) || Number.isNaN(limit) || page < 1 || limit < 1) {
      return createBadRequestResponse("Invalid pagination parameters");
    }

    const data = await getContactMessages({
      page,
      limit,
      search,
      dateFrom,
      dateTo,
    });
    return createSuccessResponse(data);
  } catch (error) {
    debugLog.error(
      "Failed to fetch contact messages",
      { service: "contact-messages-api", operation: "GET" },
      error
    );
    return createInternalErrorResponse(
      "Failed to fetch contact messages",
      error
    );
  }
}

export const GET = withAdminProtection(getHandler, { rateLimitType: "admin" });
