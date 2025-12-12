/**
 * Server Actions for Account Page
 *
 * Provides server-side mutations for account operations.
 * Uses revalidatePath to update cached data after mutations.
 */

"use server";

import { revalidatePath } from "next/cache";
import { requireServerAuth } from "@/shared/services/auth/server-auth";
import { updateUserProfile } from "@/shared/services/db/services";
import { adminAuth } from "@/shared/services/firebase/admin";
import { debugLog } from "@/shared/utils/debug";
import {
  updateProfileSchema,
  validateInput,
} from "@/shared/utils/validation/api-validation";
import { withUserActionProtection } from "@/shared/middleware/server-action-protection";

export interface UpdateProfileInput {
  name?: string;
  email?: string;
  phone?: string | null;
  address?: string | null;
  timezone?: string;
}

export interface UpdateProfileResult {
  success: boolean;
  error?: string;
  profile?: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    address: string | null;
    timezone: string | null;
    createdAt: Date;
    updatedAt: Date;
  };
}

/**
 * Update user profile
 *
 * Handles both database and Firebase Auth updates.
 * Revalidates the account page cache after successful update.
 */
async function _updateProfileAction(
  data: UpdateProfileInput
): Promise<UpdateProfileResult> {
  try {
    // Require authentication
    const authResult = await requireServerAuth();

    // Validate input data
    const validationResult = validateInput(
      updateProfileSchema,
      data,
      "server-action-profile-update"
    );

    if (!validationResult.success) {
      debugLog.warn(
        "Invalid profile update request in Server Action",
        {
          service: "server-actions",
          operation: "updateProfile",
        },
        {
          userId: authResult.user.id,
          error: validationResult.error,
          details: validationResult.details,
        }
      );

      return {
        success: false,
        error: "Invalid profile data",
      };
    }

    const { name, email, phone, address, timezone } = validationResult.data;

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
            "Attempted email change for OAuth user in Server Action",
            {
              service: "server-actions",
              operation: "updateProfile",
            },
            { userId: authResult.user.id, newEmail: email }
          );

          return {
            success: false,
            error:
              "Cannot change email for OAuth accounts. Please update through your OAuth provider.",
          };
        }

        // Check if the new email is already in use
        try {
          await adminAuth.getUserByEmail(email);
          // If we get here, email is already in use
          return {
            success: false,
            error: "This email is already in use by another account",
          };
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
          "Firebase email updated successfully in Server Action",
          {
            service: "server-actions",
            operation: "updateProfile",
          },
          { userId: authResult.user.id }
        );
      } catch (firebaseError: unknown) {
        debugLog.error(
          "Failed to update Firebase email in Server Action",
          {
            service: "server-actions",
            operation: "updateProfile",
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
          return {
            success: false,
            error: "This email is already in use by another account",
          };
        }

        if (firebaseErrorCode === "auth/invalid-email") {
          return {
            success: false,
            error: "Invalid email format",
          };
        }

        return {
          success: false,
          error: "Failed to update email in authentication system",
        };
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
      return {
        success: false,
        error: "No fields to update",
      };
    }

    // Update user profile in database using service
    const updatedUser = await updateUserProfile(authResult.user.id, updateData);

    debugLog.info(
      "Profile updated successfully via Server Action",
      {
        service: "server-actions",
        operation: "updateProfile",
      },
      {
        userId: authResult.user.id,
        updatedFields: Object.keys(updateData),
      }
    );

    // Revalidate the account page to refresh Server Component data
    revalidatePath("/account");

    return {
      success: true,
      profile: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        address: updatedUser.address,
        timezone: updatedUser.timezone,
        createdAt: updatedUser.createdAt,
        updatedAt: updatedUser.updatedAt,
      },
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to update user profile in Server Action",
      {
        service: "server-actions",
        operation: "updateProfile",
      },
      error
    );

    // Handle Prisma-specific errors
    const errorCode =
      error && typeof error === "object" && "code" in error ? error.code : null;
    if (errorCode === "P2002") {
      return {
        success: false,
        error: "Email already exists",
      };
    }

    return {
      success: false,
      error: "Failed to update profile",
    };
  }
}

export const updateProfileAction = withUserActionProtection(
  _updateProfileAction,
  {
    actionName: "updateProfile",
    rateLimitType: "customer",
  }
);
