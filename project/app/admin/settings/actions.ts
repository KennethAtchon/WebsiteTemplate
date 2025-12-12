/**
 * Server Actions for Admin Settings
 *
 * Provides server-side operations for admin profile and password updates.
 */

"use server";

import { revalidatePath } from "next/cache";
import { requireServerAdmin } from "@/shared/services/auth/server-auth";
import { updateUserProfile } from "@/shared/services/db/services";
import { adminAuth } from "@/shared/services/firebase/admin";
import { debugLog } from "@/shared/utils/debug";
import {
  updateProfileSchema,
  validateInput,
} from "@/shared/utils/validation/api-validation";
import { withAdminActionProtection } from "@/shared/middleware/server-action-protection";

export interface UpdateAdminProfileInput {
  name?: string;
  phone?: string | null;
  address?: string | null;
  timezone?: string;
}

export interface UpdateAdminProfileResult {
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

export interface UpdateAdminPasswordInput {
  currentPassword?: string;
  newPassword: string;
}

export interface UpdateAdminPasswordResult {
  success: boolean;
  error?: string;
}

/**
 * Update admin profile
 */
async function _updateAdminProfileAction(
  data: UpdateAdminProfileInput
): Promise<UpdateAdminProfileResult> {
  try {
    const authResult = await requireServerAdmin();

    // Validate input data
    const validationResult = validateInput(
      updateProfileSchema,
      data,
      "server-action-admin-profile-update"
    );

    if (!validationResult.success) {
      debugLog.warn(
        "Invalid admin profile update request in Server Action",
        {
          service: "server-actions",
          operation: "updateAdminProfile",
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

    const { name, phone, address, timezone } = validationResult.data;

    // Build update data object with only defined fields
    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name;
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

    // Update user profile in database
    const updatedUser = await updateUserProfile(authResult.user.id, updateData);

    // Sync name to Firebase if changed
    if (name !== undefined && authResult.firebaseUser.uid) {
      try {
        await adminAuth.updateUser(authResult.firebaseUser.uid, {
          displayName: name,
        });
      } catch (firebaseError) {
        debugLog.warn(
          "Failed to sync name to Firebase in Server Action",
          {
            service: "server-actions",
            operation: "updateAdminProfile",
          },
          {
            userId: authResult.user.id,
            error: firebaseError,
          }
        );
        // Continue - database is source of truth
      }
    }

    debugLog.info(
      "Admin profile updated successfully via Server Action",
      {
        service: "server-actions",
        operation: "updateAdminProfile",
      },
      {
        userId: authResult.user.id,
        updatedFields: Object.keys(updateData),
      }
    );

    // Revalidate the settings page
    revalidatePath("/admin/settings");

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
      "Failed to update admin profile in Server Action",
      {
        service: "server-actions",
        operation: "updateAdminProfile",
      },
      error
    );

    return {
      success: false,
      error: "Failed to update profile",
    };
  }
}

export const updateAdminProfileAction = withAdminActionProtection(
  _updateAdminProfileAction,
  {
    actionName: "updateAdminProfile",
  }
);

/**
 * Update admin password
 *
 * Note: Firebase Admin SDK cannot verify current passwords.
 * Since the admin is already authenticated, we allow password update
 * without current password verification for admin self-service.
 * For additional security, consider implementing client-side verification
 * before calling this action.
 */
async function _updateAdminPasswordAction(
  data: UpdateAdminPasswordInput
): Promise<UpdateAdminPasswordResult> {
  try {
    const authResult = await requireServerAdmin();

    const { newPassword } = data;

    // Validate new password
    if (!newPassword || newPassword.length < 6) {
      return {
        success: false,
        error: "Password must be at least 6 characters long",
      };
    }

    if (!authResult.firebaseUser.uid) {
      return {
        success: false,
        error: "Firebase user ID not found",
      };
    }

    // Get Firebase user to check provider
    const firebaseUser = await adminAuth.getUser(authResult.firebaseUser.uid);

    // Check if user uses email/password authentication (not OAuth)
    const hasEmailProvider = firebaseUser.providerData.some(
      (provider) => provider.providerId === "password"
    );

    if (!hasEmailProvider) {
      return {
        success: false,
        error:
          "Cannot change password for OAuth accounts. Please update through your OAuth provider.",
      };
    }

    // Update password in Firebase
    await adminAuth.updateUser(authResult.firebaseUser.uid, {
      password: newPassword,
    });

    debugLog.info(
      "Admin password updated successfully via Server Action",
      {
        service: "server-actions",
        operation: "updateAdminPassword",
      },
      {
        userId: authResult.user.id,
      }
    );

    // Revalidate the settings page
    revalidatePath("/admin/settings");

    return {
      success: true,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to update admin password in Server Action",
      {
        service: "server-actions",
        operation: "updateAdminPassword",
      },
      error
    );

    // Handle Firebase-specific errors
    const errorCode =
      error && typeof error === "object" && "code" in error ? error.code : null;
    if (errorCode === "auth/weak-password") {
      return {
        success: false,
        error: "Password is too weak. Please choose a stronger password.",
      };
    }

    return {
      success: false,
      error: "Failed to update password",
    };
  }
}

export const updateAdminPasswordAction = withAdminActionProtection(
  _updateAdminPasswordAction,
  {
    actionName: "updateAdminPassword",
  }
);
