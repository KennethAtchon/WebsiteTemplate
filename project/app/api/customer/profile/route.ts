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
import { adminAuth } from "@/shared/services/firebase/admin";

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
    const { name, email, phone, address, timezone } = validationResult.data;

    // Check if email is being changed and handle Firebase auth update
    // This matches the safeguards implemented in the Server Action
    if (email !== undefined && email !== authResult.user.email) {
      try {
        // Get Firebase user to check provider
        const firebaseUser = await adminAuth.getUser(
          authResult.firebaseUser.uid
        );

        // Check if user uses email/password authentication (not OAuth)
        const hasEmailProvider = firebaseUser.providerData.some(
          (provider) => provider.providerId === "password"
        );

        if (!hasEmailProvider) {
          debugLog.warn(
            "Attempted email change for OAuth user in API route",
            {
              service: "customer-profile-api",
              operation: "PUT",
            },
            { userId: authResult.user.id, newEmail: email }
          );

          return createBadRequestResponse(
            "Cannot change email for OAuth accounts. Please update through your OAuth provider."
          );
        }

        // Check if the new email is already in use
        try {
          await adminAuth.getUserByEmail(email);
          // If we get here, email is already in use
          return createBadRequestResponse(
            "This email is already in use by another account"
          );
        } catch (error: unknown) {
          // If getUserByEmail throws, email is not in use (which is what we want)
          if (
            error &&
            typeof error === "object" &&
            "code" in error &&
            error.code !== "auth/user-not-found"
          ) {
            throw error; // Re-throw unexpected errors
          }
        }

        // Update Firebase email
        await adminAuth.updateUser(authResult.firebaseUser.uid, {
          email: email,
        });

        debugLog.info(
          "Firebase email updated successfully in API route",
          {
            service: "customer-profile-api",
            operation: "PUT",
          },
          { userId: authResult.user.id }
        );
      } catch (firebaseError: unknown) {
        debugLog.error(
          "Failed to update Firebase email in API route",
          {
            service: "customer-profile-api",
            operation: "PUT",
          },
          {
            userId: authResult.user.id,
            error: firebaseError,
          }
        );

        // Handle specific Firebase errors
        const firebaseErrorCode =
          firebaseError &&
          typeof firebaseError === "object" &&
          "code" in firebaseError
            ? firebaseError.code
            : null;
        if (firebaseErrorCode === "auth/email-already-exists") {
          return createBadRequestResponse(
            "This email is already in use by another account"
          );
        }

        if (firebaseErrorCode === "auth/invalid-email") {
          return createBadRequestResponse("Invalid email format");
        }

        return createInternalErrorResponse(
          "Failed to update email in authentication system",
          firebaseError
        );
      }
    }

    // Build update data object with only defined fields
    // Handle null values for phone and address (to clear these fields)
    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone || null;
    if (address !== undefined) updateData.address = address || null;
    if (timezone !== undefined) updateData.timezone = timezone;

    // Only update if there are fields to update
    if (Object.keys(updateData).length === 0) {
      return createBadRequestResponse("No fields to update");
    }

    const updated = await updateUserProfile(authResult.user.id, updateData);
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
