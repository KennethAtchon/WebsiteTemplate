import { NextRequest } from "next/server";
import {
  getOrders,
  createOrder,
  updateOrder,
  deleteOrder,
  getOrderById,
} from "@/shared/services/db/services";
import { Prisma } from "@/infrastructure/database/lib/generated/prisma";
import { debugLog } from "@/shared/utils/debug";
import {
  orderSearchSchema,
  validateSearchInput,
} from "@/shared/utils/validation/search-validation";
import { withAdminProtection } from "@/shared/middleware/api-route-protection";
import {
  createSuccessResponse,
  createBadRequestResponse,
  createNotFoundResponse,
  createInternalErrorResponse,
} from "@/shared/utils/api/response-helpers";

// Constants
const DEFAULT_AVATAR = "/placeholder-user.jpg";

// Error messages
const ERROR_MESSAGES = {
  INVALID_INPUT: "userId and totalAmount are required",
  ORDER_ID_REQUIRED_UPDATE: "id is required for update",
  ORDER_ID_REQUIRED_DELETE: "id is required for delete",
  ORDER_NOT_FOUND: "Order not found",
  FETCH_FAILED: "Failed to fetch orders",
  CREATE_FAILED: "Failed to create order",
  UPDATE_FAILED: "Failed to update order",
  DELETE_FAILED: "Failed to delete order",
} as const;

// Types
type OrderWithInclude = Prisma.OrderGetPayload<{
  include: {
    user: true;
  };
}>;

interface FormattedOrder {
  id: string;
  customer: {
    name: string;
    email: string;
    avatar: string;
    initials: string;
  };
  status: string;
  totalAmount: string;
  createdAt: Date;
  appointments: Array<{
    id: string;
    appointmentTime: Date;
    status: string;
  }>;
}

/**
 * GET /api/admin/orders
 * Retrieves paginated ONE-TIME ORDERS (Admin only).
 *
 * ARCHITECTURE NOTE:
 * ==================
 * This route queries Prisma Orders, which track ONE-TIME purchases only.
 *
 * For subscriptions:
 *   - Use: /api/admin/subscriptions (queries Firestore)
 *   - Subscriptions are managed by Firebase Stripe Extension in Firestore
 *   - Subscriptions are NOT stored in Prisma Orders
 *
 * Separation:
 *   - One-time Orders → Prisma (this route)
 *   - Subscriptions → Firestore (/api/admin/subscriptions)
 */
async function getHandler(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const validationResult = validateSearchInput(
      orderSearchSchema,
      {
        page: searchParams.get("page"),
        limit: searchParams.get("limit"),
        search: searchParams.get("search"),
        customerId: searchParams.get("customerId"),
      },
      "admin-orders-search"
    );

    if (!validationResult.success) {
      debugLog.warn(
        "Invalid search parameters",
        {
          service: "admin-orders",
          operation: "GET",
        },
        { error: validationResult.error }
      );

      return createBadRequestResponse(
        `Invalid search parameters: ${validationResult.error}`
      );
    }

    const validatedData = validationResult.data;
    const { page, limit, search, customerId } = validatedData;

    // Use order service to fetch orders
    const result = await getOrders({
      page,
      limit,
      search,
      customerId,
    });

    // Format orders for API response
    const formattedOrders = result.orders.map((order) => {
      const orderWithUser = order as unknown as OrderWithInclude;
      return formatOrderResponse(orderWithUser);
    });

    return createSuccessResponse({
      orders: formattedOrders,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
        hasMore: result.hasMore,
        hasPrevious: result.hasPrevious,
        showing: result.showing,
        from: result.from,
        to: result.to,
      },
    });
  } catch (error) {
    debugLog.error(
      "Failed to fetch orders",
      { service: "admin-orders", operation: "GET" },
      error
    );
    return createInternalErrorResponse(ERROR_MESSAGES.FETCH_FAILED, error);
  }
}

/**
 * POST /api/admin/orders
 * Creates a new order (Admin only).
 */
async function postHandler(request: NextRequest) {
  try {
    const body: {
      userId: string;
      totalAmount: number;
      status?: string;
    } = await request.json();
    const { userId, totalAmount, status } = body;

    if (!userId || totalAmount === undefined) {
      return createBadRequestResponse(ERROR_MESSAGES.INVALID_INPUT);
    }

    const order = await createOrder({
      user: { connect: { id: userId } },
      totalAmount,
      status: status || "pending",
    });

    const formattedOrder = formatOrderResponse(
      order as unknown as OrderWithInclude
    );

    return createSuccessResponse({ order: formattedOrder });
  } catch (error) {
    debugLog.error(
      "Failed to create order",
      { service: "admin-orders", operation: "POST" },
      error
    );
    return createInternalErrorResponse(ERROR_MESSAGES.CREATE_FAILED, error);
  }
}

/**
 * PUT /api/admin/orders
 * Updates an existing order (Admin only).
 */
async function putHandler(request: NextRequest) {
  try {
    const body: {
      id: string;
      userId?: string;
      totalAmount?: number;
      status?: string;
    } = await request.json();
    const { id, userId, totalAmount, status } = body;

    if (!id) {
      return createBadRequestResponse(ERROR_MESSAGES.ORDER_ID_REQUIRED_UPDATE);
    }

    const updateData: Prisma.OrderUpdateInput = {};
    if (userId) {
      updateData.user = { connect: { id: userId } };
    }
    if (totalAmount !== undefined) updateData.totalAmount = totalAmount;
    if (status !== undefined) updateData.status = status;

    const order = await updateOrder(id, updateData);

    const formattedOrder = formatOrderResponse(
      order as unknown as OrderWithInclude
    );

    return createSuccessResponse({ order: formattedOrder });
  } catch (error) {
    debugLog.error(
      "Failed to update order",
      { service: "admin-orders", operation: "PUT" },
      error
    );
    return createInternalErrorResponse(ERROR_MESSAGES.UPDATE_FAILED, error);
  }
}

/**
 * DELETE /api/admin/orders
 * Soft deletes an existing order (Admin only).
 */
async function deleteHandler(request: NextRequest) {
  try {
    const body: { id: string; deletedBy?: string } = await request.json();
    const { id, deletedBy } = body;

    if (!id) {
      return createBadRequestResponse(ERROR_MESSAGES.ORDER_ID_REQUIRED_DELETE);
    }

    const existingOrder = await getOrderById(id);

    if (!existingOrder) {
      return createNotFoundResponse(ERROR_MESSAGES.ORDER_NOT_FOUND);
    }

    const order = await deleteOrder(id, deletedBy);

    const formattedOrder = formatOrderResponse(
      order as unknown as OrderWithInclude
    );

    return createSuccessResponse({ order: formattedOrder, deleted: true });
  } catch (error) {
    debugLog.error(
      "Failed to soft delete order",
      { service: "admin-orders", operation: "DELETE" },
      error
    );
    return createInternalErrorResponse(ERROR_MESSAGES.DELETE_FAILED, error);
  }
}

/**
 * Formats order data for API response.
 */
function formatOrderResponse(order: OrderWithInclude): FormattedOrder {
  const customer = order.user;
  const initials = customer.name
    ? customer.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
    : "";

  return {
    id: order.id,
    customer: {
      name: customer.name,
      email: customer.email,
      avatar: DEFAULT_AVATAR,
      initials,
    },
    status: order.status || "PENDING",
    totalAmount: order.totalAmount.toString(),
    createdAt: order.createdAt,
    appointments: [], // Appointments feature removed - no relation in schema
  };
}

// API Route Protection
export const GET = withAdminProtection(getHandler, {
  rateLimitType: "admin",
});
export const POST = withAdminProtection(postHandler, {
  rateLimitType: "admin",
});
export const PUT = withAdminProtection(putHandler, {
  rateLimitType: "admin",
});
export const DELETE = withAdminProtection(deleteHandler, {
  rateLimitType: "admin",
});
