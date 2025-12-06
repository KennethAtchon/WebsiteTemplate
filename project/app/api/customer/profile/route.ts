import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/shared/services/db/prisma";
import { adminAuth } from "@/shared/services/firebase/admin";
import { safeLogError } from "@/shared/utils/security/pii-sanitization";
import {
  updateProfileSchema,
  validateInput,
} from "@/shared/utils/validation/api-validation";
import { debugLog } from "@/shared/utils/debug";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import { withUserProtection } from "@/shared/middleware/api-route-protection";

async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Error response
  }

  try {
    const user = await prisma.user.findUnique({
      where: {
        id: authResult.user.id,
        isDeleted: false, // Only allow active users to access profile
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        timezone: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get Firebase user to check authentication provider
    let isOAuthUser = false;
    try {
      if (authResult.firebaseUser?.uid) {
        const firebaseUser = await adminAuth.getUser(
          authResult.firebaseUser.uid
        );
        isOAuthUser = !firebaseUser.providerData.some(
          (provider) => provider.providerId === "password"
        );
      }
    } catch (error) {
      safeLogError("Failed to check Firebase provider", error, {
        service: "profile",
        operation: "GET",
      });
      // Continue without provider info if Firebase check fails
    }

    return NextResponse.json({
      profile: user,
      isOAuthUser,
    });
  } catch (error) {
    debugLog.error(
      "Failed to fetch customer profile",
      { service: "profile", operation: "GET" },
      error
    );
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/customer/profile
 * Updates authenticated customer's profile with comprehensive validation.
 *
 * @param {UpdateProfileInput} body - Profile update data
 * @returns {Object} Updated profile information
 */
async function putHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Error response
  }

  try {
    const body = await request.json();

    // Validate input data with comprehensive schema
    const validationResult = validateInput(
      updateProfileSchema,
      body,
      "customer-profile-update"
    );

    if (!validationResult.success) {
      debugLog.warn(
        "Invalid profile update request",
        {
          service: "customer-profile",
          operation: "PUT",
        },
        {
          customerId: authResult.user.id,
          error: validationResult.error,
          details: validationResult.details,
        }
      );

      return NextResponse.json(
        {
          error: "Invalid profile data",
          details: validationResult.details,
        },
        { status: 400 }
      );
    }

    const { name, email, phone, address, timezone } = validationResult.data;

    debugLog.info(
      "Processing profile update",
      {
        service: "customer-profile",
        operation: "PUT",
      },
      {
        customerId: authResult.user.id,
        fieldsToUpdate: Object.keys(validationResult.data).filter(
          (key) =>
            validationResult.data[key as keyof typeof validationResult.data] !==
            undefined
        ),
      }
    );

    // Check if email is being changed and handle Firebase auth update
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
            "Attempted email change for OAuth user",
            {
              service: "customer-profile",
              operation: "PUT",
            },
            { customerId: authResult.user.id, newEmail: email }
          );

          return NextResponse.json(
            {
              error:
                "Cannot change email for OAuth accounts. Please update through your OAuth provider.",
              code: "OAUTH_EMAIL_CHANGE_NOT_ALLOWED",
            },
            { status: 400 }
          );
        }

        // Check if the new email is already in use
        try {
          await adminAuth.getUserByEmail(email);
          // If we get here, email is already in use
          return NextResponse.json(
            {
              error: "This email is already in use by another account",
              code: "EMAIL_ALREADY_EXISTS",
            },
            { status: 400 }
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
          "Firebase email updated successfully",
          {
            service: "customer-profile",
            operation: "PUT",
          },
          { customerId: authResult.user.id }
        );
      } catch (firebaseError: unknown) {
        debugLog.error(
          "Failed to update Firebase email",
          {
            service: "customer-profile",
            operation: "PUT",
          },
          {
            customerId: authResult.user.id,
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
          return NextResponse.json(
            {
              error: "This email is already in use by another account",
              code: "EMAIL_ALREADY_EXISTS",
            },
            { status: 400 }
          );
        }

        if (firebaseErrorCode === "auth/invalid-email") {
          return NextResponse.json(
            {
              error: "Invalid email format",
              code: "INVALID_EMAIL",
            },
            { status: 400 }
          );
        }

        return NextResponse.json(
          {
            error: "Failed to update email in authentication system",
            code: "AUTH_UPDATE_FAILED",
          },
          { status: 500 }
        );
      }
    }

    // Build update data object with only defined fields
    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone || null;
    if (address !== undefined) updateData.address = address || null;
    if (timezone !== undefined) updateData.timezone = timezone;

    // Only update if there are fields to update
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        {
          error: "No fields to update",
          code: "NO_FIELDS_PROVIDED",
        },
        { status: 400 }
      );
    }

    // Update user profile in database
    const updatedUser = await prisma.user.update({
      where: { id: authResult.user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        timezone: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    debugLog.info(
      "Profile updated successfully",
      {
        service: "customer-profile",
        operation: "PUT",
      },
      {
        customerId: authResult.user.id,
        updatedFields: Object.keys(updateData),
      }
    );

    return NextResponse.json({
      message: "Profile updated successfully",
      profile: updatedUser,
    });
  } catch (error: unknown) {
    debugLog.error(
      "Failed to update user profile",
      {
        service: "customer-profile",
        operation: "PUT",
      },
      {
        customerId: authResult.user.id,
        error,
      }
    );

    // Handle Prisma-specific errors
    const errorCode =
      error && typeof error === "object" && "code" in error ? error.code : null;
    if (errorCode === "P2002") {
      return NextResponse.json(
        {
          error: "Email already exists",
          code: "EMAIL_ALREADY_EXISTS",
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to update profile",
        code: "UPDATE_FAILED",
      },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withUserProtection(getHandler, {
  rateLimitType: "customer",
});
export const PUT = withUserProtection(putHandler, {
  rateLimitType: "customer",
});
