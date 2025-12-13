/**
 * Customer Profile API
 *
 * Re-added for backward compatibility with legacy client code.
 * Prefer Server Actions for profile updates where possible.
 *
 * - GET: returns current user's profile
 * - PUT: updates allowed profile fields and returns updated profile
 */

import { NextRequest, NextResponse } from "next/server";
import { withUserProtection } from "@/shared/middleware/api-route-protection";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import {
  createBadRequestResponse,
  createInternalErrorResponse,
  createSuccessResponse,
} from "@/shared/utils/api/response-helpers";
import { getUserProfile, updateUserProfile } from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";

async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    const profile = await getUserProfile(authResult.user.id);
    return createSuccessResponse({
      profile,
    });
  } catch (error) {
    debugLog.error(
      "Failed to fetch customer profile",
      { service: "customer-profile-api", operation: "GET" },
      error
    );
    return createInternalErrorResponse("Failed to fetch profile", error);
  }
}

async function putHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    const body = (await request.json()) as Partial<{
      name: string;
      phone: string | null;
      address: string | null;
      timezone: string | null;
    }>;

    if (!body || typeof body !== "object") {
      return createBadRequestResponse("Invalid request body");
    }

    // Whitelist fields that are safe for a customer to update
    const data: Record<string, unknown> = {};
    if (typeof body.name === "string") data.name = body.name;
    if (body.phone === null || typeof body.phone === "string")
      data.phone = body.phone;
    if (body.address === null || typeof body.address === "string")
      data.address = body.address;
    if (body.timezone === null || typeof body.timezone === "string")
      data.timezone = body.timezone;

    const updated = await updateUserProfile(authResult.user.id, data);
    const profile = await getUserProfile(updated.id);

    return createSuccessResponse({
      message: "Profile updated successfully",
      profile,
    });
  } catch (error) {
    debugLog.error(
      "Failed to update customer profile",
      { service: "customer-profile-api", operation: "PUT" },
      error
    );
    return createInternalErrorResponse("Failed to update profile", error);
  }
}

export const GET = withUserProtection(getHandler, { rateLimitType: "customer" });
export const PUT = withUserProtection(putHandler, { rateLimitType: "customer" });


