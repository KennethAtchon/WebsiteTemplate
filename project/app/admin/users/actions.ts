/**
 * Server Actions for Admin User Management
 *
 * Provides server-side mutations for user operations.
 */

"use server";

import { revalidatePath } from "next/cache";
import { requireServerAdmin } from "@/shared/services/auth/server-auth";
import {
  createUser,
  updateUserProfile,
  getUserById,
  getUsers,
} from "@/shared/services/db/services";
import { FirebaseUserSync } from "@/shared/services/firebase/sync";
import { debugLog } from "@/shared/utils/debug";
import type { Prisma } from "@/infrastructure/database/lib/generated/prisma";
import { withAdminActionProtection } from "@/shared/middleware/server-action-protection";

export interface CreateUserInput {
  name: string;
  email: string;
  password?: string;
  createInFirebase?: boolean;
  timezone?: string;
  role?: string;
}

export interface UpdateUserInput {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  role?: string;
  isActive?: boolean;
  timezone?: string;
}

export interface DeleteUserInput {
  id: string;
  hardDelete?: boolean;
}

export interface UserActionResult {
  success: boolean;
  error?: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

/**
 * Create a new user (Admin only)
 */
async function _createUserAction(
  data: CreateUserInput
): Promise<UserActionResult> {
  try {
    await requireServerAdmin();

    let firebaseUid = null;

    // Optionally create user in Firebase
    if (data.createInFirebase && data.password) {
      const syncResult = await FirebaseUserSync.syncUserCreate({
        email: data.email,
        name: data.name,
        password: data.password,
        role: data.role || "user",
      });

      if (!syncResult.success) {
        return {
          success: false,
          error: `Failed to create Firebase user: ${syncResult.error}`,
        };
      }

      firebaseUid = syncResult.firebaseUid;
    }

    const newUser = await createUser({
      name: data.name,
      email: data.email,
      firebaseUid,
      role: data.role || "user",
      isActive: true,
      timezone: data.timezone || "UTC",
    });

    revalidatePath("/admin/customers");
    revalidatePath("/admin/users");

    return {
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to create user in Server Action",
      { service: "server-actions", operation: "createUser" },
      error
    );
    return {
      success: false,
      error: "Failed to create user",
    };
  }
}

export const createUserAction = withAdminActionProtection(_createUserAction, {
  actionName: "createUser",
});

/**
 * Update a user (Admin only)
 */
async function _updateUserAction(
  data: UpdateUserInput
): Promise<UserActionResult> {
  try {
    await requireServerAdmin();

    if (!data.id) {
      return {
        success: false,
        error: "User id is required",
      };
    }

    // Find the user first to get Firebase UID
    const existingUser = await getUserById(data.id);
    if (!existingUser) {
      return {
        success: false,
        error: "User not found",
      };
    }

    const updateData: Prisma.UserUpdateInput = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.timezone !== undefined) updateData.timezone = data.timezone;

    const updatedUser = await updateUserProfile(data.id, updateData);

    // Sync changes to Firebase if user has Firebase UID
    if (existingUser.firebaseUid) {
      const syncData: Record<string, unknown> = {};
      if (data.email !== undefined) syncData.email = data.email;
      if (data.name !== undefined) syncData.name = data.name;
      if (data.role !== undefined) syncData.role = data.role;
      if (data.isActive !== undefined) syncData.isActive = data.isActive;

      if (Object.keys(syncData).length > 0) {
        const syncResult = await FirebaseUserSync.syncUserUpdate(
          existingUser.firebaseUid,
          syncData
        );
        if (!syncResult.success) {
          debugLog.warn(
            `Failed to sync user update to Firebase: ${syncResult.error}`,
            { service: "server-actions", operation: "updateUser" }
          );
          // Continue with the response - database is the source of truth
        }
      }
    }

    revalidatePath("/admin/customers");
    revalidatePath("/admin/users");

    return {
      success: true,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
      },
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to update user in Server Action",
      { service: "server-actions", operation: "updateUser" },
      error
    );
    return {
      success: false,
      error: "Failed to update user",
    };
  }
}

export const updateUserAction = withAdminActionProtection(_updateUserAction, {
  actionName: "updateUser",
});

/**
 * Delete a user (Admin only)
 */
async function _deleteUserAction(
  data: DeleteUserInput
): Promise<UserActionResult> {
  try {
    await requireServerAdmin();

    if (!data.id) {
      return {
        success: false,
        error: "User id is required",
      };
    }

    // Find the user first to get Firebase UID
    const existingUser = await getUserById(data.id);
    if (!existingUser) {
      return {
        success: false,
        error: "User not found",
      };
    }

    if (data.hardDelete) {
      // Hard delete from database
      const { prisma } = await import("@/shared/services/db/prisma");
      await prisma.user.delete({
        where: { id: data.id },
      });
    } else {
      // Soft delete (deactivate)
      await updateUserProfile(data.id, { isActive: false });
    }

    // Sync deletion to Firebase if user has Firebase UID
    if (existingUser.firebaseUid) {
      const syncResult = await FirebaseUserSync.syncUserDelete(
        existingUser.firebaseUid,
        data.hardDelete || false
      );
      if (!syncResult.success) {
        debugLog.warn(
          `Failed to sync user deletion to Firebase: ${syncResult.error}`,
          { service: "server-actions", operation: "deleteUser" }
        );
        // Continue with the response - database is the source of truth
      }
    }

    revalidatePath("/admin/customers");
    revalidatePath("/admin/users");

    return {
      success: true,
      user: {
        id: existingUser.id,
        name: existingUser.name,
        email: existingUser.email,
        role: existingUser.role,
      },
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to delete user in Server Action",
      { service: "server-actions", operation: "deleteUser" },
      error
    );
    return {
      success: false,
      error: "Failed to delete user",
    };
  }
}

export const deleteUserAction = withAdminActionProtection(_deleteUserAction, {
  actionName: "deleteUser",
});

export interface SearchUsersInput {
  page?: number;
  limit?: number;
  search?: string;
}

export interface SearchUsersResult {
  success: boolean;
  error?: string;
  users?: Array<{
    id: string;
    name: string;
    email: string;
  }>;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
    hasPrevious: boolean;
  };
}

/**
 * Search users (Admin only)
 * Used for dynamic user search in forms like order creation
 */
async function _searchUsersAction(
  data: SearchUsersInput
): Promise<SearchUsersResult> {
  try {
    await requireServerAdmin();

    const result = await getUsers({
      page: data.page || 1,
      limit: data.limit || 50,
      search: data.search,
    });

    return {
      success: true,
      users: result.users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
      })),
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
        hasMore: result.hasMore,
        hasPrevious: result.hasPrevious,
      },
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to search users in Server Action",
      { service: "server-actions", operation: "searchUsers" },
      error
    );
    return {
      success: false,
      error: "Failed to search users",
    };
  }
}

export const searchUsersAction = withAdminActionProtection(_searchUsersAction, {
  actionName: "searchUsers",
});
