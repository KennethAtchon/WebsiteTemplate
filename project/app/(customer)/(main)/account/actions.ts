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
import { BASE_URL, FIREBASE_PROJECT_ID } from "@/shared/utils/config/envUtil";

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

export interface DeleteAccountResult {
  success: boolean;
  error?: string;
  message?: string;
}

/**
 * Delete user account
 *
 * Soft deletes the user account with GDPR-compliant anonymization.
 * Also deletes the user from Firebase Auth.
 */
async function _deleteAccountAction(): Promise<DeleteAccountResult> {
  try {
    const authResult = await requireServerAuth();

    debugLog.info(
      "Starting account deletion process",
      {
        service: "server-actions",
        operation: "deleteAccount",
      },
      {
        userId: authResult.user.id,
        firebaseUid: authResult.firebaseUser.uid,
      }
    );

    // Soft delete with anonymization
    const { prisma } = await import("@/shared/services/db/prisma");
    const updatedUser = await prisma.user.update({
      where: { id: authResult.user.id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        // Anonymize personal data for GDPR compliance
        name: "Deleted User",
        email: `deleted-${authResult.user.id}@example.com`,
        phone: null,
        address: null,
        firebaseUid: null, // Unlink Firebase account
        isActive: false,
      },
    });

    debugLog.info(
      "Database soft delete completed",
      {
        service: "server-actions",
        operation: "deleteAccount",
      },
      {
        userId: authResult.user.id,
        isDeleted: updatedUser.isDeleted,
        deletedAt: updatedUser.deletedAt?.toISOString(),
        isActive: updatedUser.isActive,
        anonymizedEmail: updatedUser.email,
      }
    );

    // Delete from Firebase Auth
    try {
      await adminAuth.deleteUser(authResult.firebaseUser.uid);
      debugLog.info(
        "Firebase user deleted successfully",
        {
          service: "server-actions",
          operation: "deleteAccount",
        },
        {
          firebaseUid: authResult.firebaseUser.uid,
        }
      );
    } catch (firebaseError) {
      debugLog.error(
        "Failed to delete Firebase user",
        {
          service: "server-actions",
          operation: "deleteAccount",
          step: "firebase_deletion",
        },
        firebaseError
      );
      // Continue - database deletion succeeded
    }

    return {
      success: true,
      message: "Account deleted successfully",
    };
  } catch (error: unknown) {
    debugLog.error(
      "Error deleting account in Server Action",
      {
        service: "server-actions",
        operation: "deleteAccount",
      },
      error
    );

    return {
      success: false,
      error: "Failed to delete account",
    };
  }
}

export const deleteAccountAction = withUserActionProtection(
  _deleteAccountAction,
  {
    actionName: "deleteAccount",
    rateLimitType: "auth",
  }
);

export interface CreatePortalLinkResult {
  success: boolean;
  error?: string;
  url?: string;
}

/**
 * Create Stripe Customer Portal link
 *
 * Creates a portal link using Firebase Extension's createPortalLink function.
 * Requires the user's Firebase ID token to authenticate with the Extension.
 */
async function _createPortalLinkAction(
  firebaseIdToken: string
): Promise<CreatePortalLinkResult> {
  try {
    const authResult = await requireServerAuth();

    // Verify the token belongs to the authenticated user
    try {
      const decodedToken = await adminAuth.verifyIdToken(firebaseIdToken);
      if (decodedToken.uid !== authResult.firebaseUser.uid) {
        return {
          success: false,
          error: "Token does not match authenticated user",
        };
      }
    } catch {
      return {
        success: false,
        error: "Invalid Firebase ID token",
      };
    }

    const baseUrl =
      BASE_URL !== "[BASE_URL]" ? BASE_URL : "http://localhost:3000";
    const projectId = FIREBASE_PROJECT_ID || "gamma-didiservices";
    const region = "us-central1"; // Default region for Firebase Extension

    // Firebase Extension callable function URL
    const functionUrl = `https://${region}-${projectId}.cloudfunctions.net/ext-firestore-stripe-payments-createPortalLink`;

    // Firebase callable functions expect data in a specific format
    const callableData = {
      data: {
        returnUrl: `${baseUrl}/account/subscription`,
        locale: "auto",
      },
    };

    // Call Firebase Extension function via HTTP
    const response = await fetch(functionUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${firebaseIdToken}`,
      },
      body: JSON.stringify(callableData),
    });

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ error: "Unknown error" }));
      debugLog.error("Firebase Extension returned error", {
        service: "server-actions",
        operation: "createPortalLink",
        status: response.status,
        errorData,
      });
      return {
        success: false,
        error:
          errorData.error?.message ||
          errorData.error ||
          `HTTP ${response.status}`,
      };
    }

    const result = await response.json();

    // Log the full response structure for debugging
    debugLog.info("Firebase Extension response received", {
      service: "server-actions",
      operation: "createPortalLink",
      userId: authResult.user.id,
      responseKeys: Object.keys(result),
      hasData: !!result.data,
      hasUrl: !!result.url,
      hasResult: !!result.result,
      dataKeys: result.data ? Object.keys(result.data) : [],
    });

    // Firebase callable functions can return data in different formats
    if (result.error) {
      debugLog.error("Firebase Extension returned error in response", {
        service: "server-actions",
        operation: "createPortalLink",
        error: result.error,
      });
      return {
        success: false,
        error:
          result.error.message || result.error || "Firebase Extension error",
      };
    }

    const portalUrl =
      result.data?.url ||
      result.url ||
      result.result?.url ||
      result.result?.data?.url ||
      (typeof result.data === "string" ? result.data : null) ||
      (typeof result === "string" ? result : null);

    if (!portalUrl) {
      debugLog.error("No portal URL found in response", {
        service: "server-actions",
        operation: "createPortalLink",
        responseStructure: JSON.stringify(result, null, 2),
      });
      return {
        success: false,
        error: `No portal URL in response. Response structure: ${JSON.stringify(result).substring(0, 200)}`,
      };
    }

    debugLog.info("Portal link created successfully", {
      service: "server-actions",
      operation: "createPortalLink",
      userId: authResult.user.id,
    });

    return {
      success: true,
      url: portalUrl,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Error creating portal link in Server Action",
      {
        service: "server-actions",
        operation: "createPortalLink",
      },
      error
    );

    return {
      success: false,
      error: "Failed to create portal link",
    };
  }
}

export const createPortalLinkAction = withUserActionProtection(
  _createPortalLinkAction,
  {
    actionName: "createPortalLink",
    rateLimitType: "customer",
  }
);
