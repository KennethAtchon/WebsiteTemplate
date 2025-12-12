/**
 * Order Service - Data Access Layer
 *
 * Provides reusable database operations for order management.
 * Used by both Server Components and API routes.
 *
 * ARCHITECTURE NOTE:
 * ==================
 * This service handles ONE-TIME ORDERS only (stored in Prisma).
 * Subscriptions are stored in Firestore and managed by Firebase Stripe Extension.
 *
 * @example
 * ```typescript
 * // In Server Component
 * const orders = await getOrders({ page: 1, limit: 50 });
 *
 * // In API Route
 * const result = await getOrders({ page, limit, customerId });
 * return NextResponse.json(result);
 * ```
 */

import { prisma } from "../prisma";
import type {
  Order,
  Prisma,
} from "@/infrastructure/database/lib/generated/prisma";
import { createDateRangeConditions } from "@/shared/utils/helpers/pagination";

export interface GetOrdersOptions {
  page?: number;
  limit?: number;
  search?: string;
  customerId?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  includeDeleted?: boolean;
}

export interface PaginatedOrders {
  orders: Order[];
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

export interface OrderWithUser extends Order {
  user: {
    id: string;
    name: string;
    email: string;
  };
}

/**
 * Get paginated list of orders (admin view)
 *
 * @param options - Pagination and filter options
 * @returns Paginated orders with metadata
 */
export async function getOrders(
  options: GetOrdersOptions = {}
): Promise<PaginatedOrders> {
  const {
    page = 1,
    limit = 50,
    search,
    customerId,
    status,
    dateFrom,
    dateTo,
    includeDeleted = false,
  } = options;
  const skip = (page - 1) * limit;

  // Build where clause
  const whereClause: Prisma.OrderWhereInput = {
    ...(includeDeleted ? {} : { isDeleted: false }),
  };

  if (customerId) {
    whereClause.userId = customerId;
  }

  if (status) {
    whereClause.status = status;
  }

  if (search && search.trim()) {
    whereClause.OR = [
      { id: { contains: search, mode: "insensitive" } },
      { user: { name: { contains: search, mode: "insensitive" } } },
      { user: { email: { contains: search, mode: "insensitive" } } },
    ];
  }

  // Add date range conditions
  const dateConditions = createDateRangeConditions(
    dateFrom,
    dateTo,
    "createdAt"
  );
  Object.assign(whereClause, dateConditions);

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
      skip,
    }),
    prisma.order.count({ where: whereClause }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    orders: orders as Order[],
    total,
    page,
    limit,
    totalPages,
    hasMore: page < totalPages,
    hasPrevious: page > 1,
    showing: orders.length,
    from: skip + 1,
    to: skip + orders.length,
  };
}

/**
 * Get orders for a specific customer
 *
 * @param userId - Customer user ID
 * @param options - Pagination and filter options
 * @returns Paginated orders for the customer
 */
export async function getCustomerOrders(
  userId: string,
  options: Omit<GetOrdersOptions, "customerId"> = {}
): Promise<PaginatedOrders> {
  return getOrders({
    ...options,
    customerId: userId,
  });
}

/**
 * Get order by ID
 *
 * @param orderId - Order ID to fetch
 * @param userId - Optional user ID to restrict access (for customer orders)
 * @returns Order with user data or null if not found
 */
export async function getOrderById(
  orderId: string,
  userId?: string
): Promise<OrderWithUser | null> {
  const where: Prisma.OrderWhereInput = {
    id: orderId,
    isDeleted: false,
  };

  if (userId) {
    where.userId = userId;
  }

  const order = await prisma.order.findFirst({
    where,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return order as OrderWithUser | null;
}

/**
 * Create a new order
 *
 * @param data - Order creation data
 * @returns Created order with user data
 */
export async function createOrder(
  data: Prisma.OrderCreateInput
): Promise<OrderWithUser> {
  const order = await prisma.order.create({
    data,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return order as OrderWithUser;
}

/**
 * Update an existing order
 *
 * @param orderId - Order ID to update
 * @param data - Order update data
 * @returns Updated order with user data
 */
export async function updateOrder(
  orderId: string,
  data: Prisma.OrderUpdateInput
): Promise<OrderWithUser> {
  const order = await prisma.order.update({
    where: { id: orderId },
    data,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return order as OrderWithUser;
}

/**
 * Soft delete an order
 *
 * @param orderId - Order ID to delete
 * @param deletedBy - ID of user/admin performing the deletion
 * @returns Updated order
 */
export async function deleteOrder(
  orderId: string,
  deletedBy?: string
): Promise<OrderWithUser> {
  const order = await prisma.order.update({
    where: { id: orderId },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      deletedBy: deletedBy || "admin",
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return order as OrderWithUser;
}

/**
 * Get total revenue from paid orders
 * Used for analytics and dashboard
 *
 * @param dateFrom - Optional start date filter
 * @param dateTo - Optional end date filter
 * @returns Total revenue as number
 */
export async function getTotalRevenue(
  dateFrom?: Date,
  dateTo?: Date
): Promise<number> {
  const where: Prisma.OrderWhereInput = {
    status: "paid",
    isDeleted: false,
  };

  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) {
      where.createdAt.gte = dateFrom;
    }
    if (dateTo) {
      where.createdAt.lte = dateTo;
    }
  }

  const result = await prisma.order.aggregate({
    where,
    _sum: {
      totalAmount: true,
    },
  });

  return result._sum.totalAmount ? Number(result._sum.totalAmount) : 0;
}
