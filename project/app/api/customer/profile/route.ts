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
import {
  getUserProfile,
  updateUserProfile,
} from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import { updateProfileSchema } from "@/shared/utils/validation/api-validation";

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
    const body = await request.json();

    if (!body || typeof body !== "object") {
      return createBadRequestResponse("Invalid request body");
    }

    // Validate input using Zod schema for consistency and security
    const validationResult = updateProfileSchema.safeParse(body);
    if (!validationResult.success) {
      debugLog.warn(
        "Invalid profile update request",
        {
          service: "customer-profile-api",
          operation: "PUT",
        },
        {
          userId: authResult.user.id,
          errors: validationResult.error.issues,
        }
      );
      return createBadRequestResponse(
        "Validation failed",
        validationResult.error.issues
      );
    }

    // Extract validated data (schema handles optional fields and transformations)
    const data = validationResult.data;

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

export const GET = withUserProtection(getHandler, {
  rateLimitType: "customer",
});
export const PUT = withUserProtection(putHandler, {
  rateLimitType: "customer",
});
