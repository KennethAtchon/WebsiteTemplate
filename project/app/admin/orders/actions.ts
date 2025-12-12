/**
 * Server Actions for Admin Orders
 *
 * Provides server-side mutations for admin order operations.
 */

"use server";

import { revalidatePath } from "next/cache";
import { requireServerAdmin } from "@/shared/services/auth/server-auth";
import {
  createOrder,
  updateOrder,
  deleteOrder,
  getOrderById,
} from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import type { Prisma } from "@/infrastructure/database/lib/generated/prisma";
import { withAdminActionProtection } from "@/shared/middleware/server-action-protection";

export interface CreateOrderInput {
  userId: string;
  totalAmount: number;
  status?: string;
}

export interface UpdateOrderInput {
  id: string;
  userId?: string;
  totalAmount?: number;
  status?: string;
}

export interface DeleteOrderInput {
  id: string;
  deletedBy?: string;
}

export interface OrderActionResult {
  success: boolean;
  error?: string;
  order?: {
    id: string;
    userId: string;
    totalAmount: string;
    status: string | null;
    createdAt: Date;
  };
}

/**
 * Create a new order (Admin only)
 */
async function _createOrderAction(
  data: CreateOrderInput
): Promise<OrderActionResult> {
  try {
    await requireServerAdmin();

    if (!data.userId || data.totalAmount === undefined) {
      return {
        success: false,
        error: "userId and totalAmount are required",
      };
    }

    const order = await createOrder({
      user: { connect: { id: data.userId } },
      totalAmount: data.totalAmount,
      status: data.status || "pending",
    });

    revalidatePath("/admin/orders");

    return {
      success: true,
      order: {
        id: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount.toString(),
        status: order.status,
        createdAt: order.createdAt,
      },
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to create order in Server Action",
      { service: "server-actions", operation: "createOrder" },
      error
    );
    return {
      success: false,
      error: "Failed to create order",
    };
  }
}

export const createOrderAction = withAdminActionProtection(_createOrderAction, {
  actionName: "createOrder",
});

/**
 * Update an existing order (Admin only)
 */
async function _updateOrderAction(
  data: UpdateOrderInput
): Promise<OrderActionResult> {
  try {
    await requireServerAdmin();

    if (!data.id) {
      return {
        success: false,
        error: "Order id is required",
      };
    }

    const updateData: Prisma.OrderUpdateInput = {};
    if (data.userId) {
      updateData.user = { connect: { id: data.userId } };
    }
    if (data.totalAmount !== undefined)
      updateData.totalAmount = data.totalAmount;
    if (data.status !== undefined) updateData.status = data.status;

    const order = await updateOrder(data.id, updateData);

    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${data.id}`);

    return {
      success: true,
      order: {
        id: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount.toString(),
        status: order.status,
        createdAt: order.createdAt,
      },
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to update order in Server Action",
      { service: "server-actions", operation: "updateOrder" },
      error
    );
    return {
      success: false,
      error: "Failed to update order",
    };
  }
}

export const updateOrderAction = withAdminActionProtection(_updateOrderAction, {
  actionName: "updateOrder",
});

/**
 * Delete an order (Admin only)
 */
async function _deleteOrderAction(
  data: DeleteOrderInput
): Promise<OrderActionResult> {
  try {
    await requireServerAdmin();

    if (!data.id) {
      return {
        success: false,
        error: "Order id is required",
      };
    }

    // Check if order exists
    const existingOrder = await getOrderById(data.id);
    if (!existingOrder) {
      return {
        success: false,
        error: "Order not found",
      };
    }

    const order = await deleteOrder(data.id, data.deletedBy);

    revalidatePath("/admin/orders");

    return {
      success: true,
      order: {
        id: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount.toString(),
        status: order.status,
        createdAt: order.createdAt,
      },
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to delete order in Server Action",
      { service: "server-actions", operation: "deleteOrder" },
      error
    );
    return {
      success: false,
      error: "Failed to delete order",
    };
  }
}

export const deleteOrderAction = withAdminActionProtection(_deleteOrderAction, {
  actionName: "deleteOrder",
});

export interface GetOrderByIdResult {
  success: boolean;
  error?: string;
  order?: {
    id: string;
    totalAmount: number;
    customer: {
      id: string;
      name: string;
      email: string;
    };
    status: string;
    createdAt: Date;
  };
}

/**
 * Get order by ID (Admin only)
 */
async function _getOrderByIdAction(
  orderId: string
): Promise<GetOrderByIdResult> {
  try {
    await requireServerAdmin();

    if (!orderId) {
      return {
        success: false,
        error: "Order ID is required",
      };
    }

    debugLog.info(
      "Fetching order details",
      {
        service: "server-actions",
        operation: "getOrderById",
      },
      { orderId }
    );

    const order = await getOrderById(orderId);

    if (!order || order.isDeleted) {
      debugLog.warn(
        "Order not found or deleted",
        {
          service: "server-actions",
          operation: "getOrderById",
        },
        { orderId }
      );
      return {
        success: false,
        error: "Order not found",
      };
    }

    // Fetch user data
    const { getUserById } = await import("@/shared/services/db/services");
    const user = await getUserById(order.userId);

    if (!user) {
      return {
        success: false,
        error: "Customer not found",
      };
    }

    const formattedOrder = {
      id: order.id,
      totalAmount:
        typeof order.totalAmount === "object" && "toNumber" in order.totalAmount
          ? order.totalAmount.toNumber()
          : Number(order.totalAmount),
      customer: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      status: order.status || "PENDING",
      createdAt: order.createdAt,
    };

    debugLog.info(
      "Successfully fetched order details",
      {
        service: "server-actions",
        operation: "getOrderById",
      },
      { orderId }
    );

    return {
      success: true,
      order: formattedOrder,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to fetch order details in Server Action",
      {
        service: "server-actions",
        operation: "getOrderById",
      },
      error
    );
    return {
      success: false,
      error: "Failed to fetch order",
    };
  }
}

export const getOrderByIdAction = withAdminActionProtection(
  _getOrderByIdAction,
  {
    actionName: "getOrderById",
  }
);
