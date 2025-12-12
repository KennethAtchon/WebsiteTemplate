/**
 * User Service - Data Access Layer
 *
 * Provides reusable database operations for user management.
 * Used by both Server Components and API routes.
 *
 * @example
 * ```typescript
 * // In Server Component
 * const users = await getUsers({ page: 1, limit: 50 });
 *
 * // In API Route
 * const result = await getUsers({ page, limit, search });
 * return NextResponse.json(result);
 * ```
 */

import { prisma } from "../prisma";
import type {
  User,
  Prisma,
} from "@/infrastructure/database/lib/generated/prisma";
import { createSearchConditions } from "@/shared/utils/helpers/pagination";

export interface GetUsersOptions {
  page?: number;
  limit?: number;
  search?: string;
  includeDeleted?: boolean;
}

export interface PaginatedUsers {
  users: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
  hasPrevious: boolean;
  showing: number;
  from: number;
  to: number;
}

/**
 * Get paginated list of users
 * Used by both Server Components and API routes
 *
 * @param options - Pagination and filter options
 * @returns Paginated users with metadata
 */
export async function getUsers(
  options: GetUsersOptions = {}
): Promise<PaginatedUsers> {
  const { page = 1, limit = 50, search, includeDeleted = false } = options;
  const skip = (page - 1) * limit;

  // Build search conditions
  const searchConditions = search
    ? createSearchConditions(search, ["name", "email"])
    : undefined;
  const where: Prisma.UserWhereInput = {
    ...searchConditions,
    ...(includeDeleted ? {} : { isDeleted: false }),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [
        { isActive: "desc" }, // Active users first
        { createdAt: "desc" },
      ],
      take: limit,
      skip,
    }),
    prisma.user.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    users,
    total,
    page,
    limit,
    totalPages,
    hasMore: page < totalPages,
    hasPrevious: page > 1,
    showing: users.length,
    from: skip + 1,
    to: skip + users.length,
  };
}

/**
 * Get user by ID
 *
 * @param userId - User ID to fetch
 * @returns User or null if not found
 */
export async function getUserById(userId: string): Promise<User | null> {
  return prisma.user.findUnique({
    where: { id: userId, isDeleted: false },
  });
}

/**
 * Get user by Firebase UID
 *
 * @param firebaseUid - Firebase UID to fetch
 * @returns User or null if not found
 */
export async function getUserByFirebaseUid(
  firebaseUid: string
): Promise<User | null> {
  return prisma.user.findUnique({
    where: { firebaseUid, isDeleted: false },
  });
}

/**
 * Get user profile (with selected fields)
 * Used for account pages and profile displays
 *
 * @param userId - User ID to fetch
 * @returns User profile or null if not found
 */
export async function getUserProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId, isDeleted: false },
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
}

/**
 * Update user profile
 *
 * @param userId - User ID to update
 * @param data - Profile update data
 * @returns Updated user
 */
export async function updateUserProfile(
  userId: string,
  data: Prisma.UserUpdateInput
): Promise<User> {
  return prisma.user.update({
    where: { id: userId },
    data,
  });
}

/**
 * Count customers (users with role 'user')
 *
 * @returns Total number of customers
 */
export async function getCustomersCount(): Promise<number> {
  return prisma.user.count({
    where: { role: "user", isDeleted: false },
  });
}

/**
 * Create a new user
 *
 * @param data - User creation data
 * @returns Created user
 */
export async function createUser(data: Prisma.UserCreateInput): Promise<User> {
  return prisma.user.create({
    data,
  });
}

/**
 * Soft delete a user
 *
 * @param userId - User ID to delete
 * @param deletedBy - ID of user/admin performing the deletion
 * @returns Updated user
 */
export async function deleteUser(
  userId: string,
  _deletedBy?: string
): Promise<User> {
  return prisma.user.update({
    where: { id: userId },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      // Note: deletedBy field doesn't exist in schema, but keeping for future use
    },
  });
}
