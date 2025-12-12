/**
 * Server Actions for Admin Customers
 *
 * Provides server-side operations for fetching customers with pagination and filtering.
 */

"use server";

import { requireServerAdmin } from "@/shared/services/auth/server-auth";
import { prisma } from "@/shared/services/db/prisma";
import { debugLog } from "@/shared/utils/debug";
import { withAdminActionProtection } from "@/shared/middleware/server-action-protection";
import type { PaginatedUsers } from "@/shared/services/db/services/user-service";
import { createSearchConditions } from "@/shared/utils/helpers/pagination";
import type { Prisma } from "@/infrastructure/database/lib/generated/prisma";

export interface FetchCustomersInput {
  page?: number;
  limit?: number;
  search?: string;
  status?: "all" | "active" | "inactive";
}

export interface FetchCustomersResult {
  success: boolean;
  error?: string;
  data?: PaginatedUsers;
}

/**
 * Fetch customers with pagination and filtering
 */
async function _fetchCustomersAction(
  input: FetchCustomersInput
): Promise<FetchCustomersResult> {
  try {
    await requireServerAdmin();

    const { page = 1, limit = 50, search, status = "all" } = input;
    const skip = (page - 1) * limit;

    // Build search conditions
    const searchConditions = search
      ? createSearchConditions(search, ["name", "email"])
      : undefined;

    // Build where conditions with status filter
    const where: Prisma.UserWhereInput = {
      ...searchConditions,
      isDeleted: false, // Don't include deleted
      role: "user", // Only customers (not admins)
      ...(status === "active"
        ? { isActive: true }
        : status === "inactive"
          ? { isActive: false }
          : {}), // "all" doesn't filter by status
    };

    // Fetch data and count in parallel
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
      success: true,
      data: {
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
      },
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to fetch customers in Server Action",
      {
        service: "server-actions",
        operation: "fetchCustomers",
      },
      error
    );
    return {
      success: false,
      error: "Failed to fetch customers",
    };
  }
}

export const fetchCustomersAction = withAdminActionProtection(
  _fetchCustomersAction,
  {
    actionName: "fetchCustomers",
  }
);
