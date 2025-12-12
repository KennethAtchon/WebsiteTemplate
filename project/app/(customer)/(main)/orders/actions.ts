/**
 * Server Actions for Customer Orders
 *
 * Provides server-side mutations for order operations.
 */

"use server";

import { revalidatePath } from "next/cache";
import { requireServerAuth } from "@/shared/services/auth/server-auth";
import { createOrder } from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import { withUserActionProtection } from "@/shared/middleware/server-action-protection";

export interface CreateOrderInput {
  userId: string;
  totalAmount: number;
  status?: string;
  stripeSessionId?: string;
}

export interface CreateOrderResult {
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
 * Create a new order
 *
 * Revalidates the orders page cache after successful creation.
 */
async function _createOrderAction(
  data: CreateOrderInput
): Promise<CreateOrderResult> {
  try {
    // Require authentication
    const authResult = await requireServerAuth();

    // Verify user can only create orders for themselves (unless admin)
    if (
      data.userId !== authResult.user.id &&
      authResult.user.role !== "admin"
    ) {
      return {
        success: false,
        error: "Unauthorized: You can only create orders for yourself",
      };
    }

    // Validate required fields
    if (
      !data.userId ||
      data.totalAmount === undefined ||
      data.totalAmount === null
    ) {
      return {
        success: false,
        error: "userId and totalAmount are required",
      };
    }

    // Create order using service
    const order = await createOrder({
      user: { connect: { id: data.userId } },
      totalAmount: data.totalAmount,
      status: data.status || "pending",
      stripeSessionId: data.stripeSessionId,
    });

    debugLog.info(
      "Order created successfully via Server Action",
      {
        service: "server-actions",
        operation: "createOrder",
      },
      {
        orderId: order.id,
        userId: data.userId,
      }
    );

    // Revalidate orders pages
    revalidatePath("/account");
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
      {
        service: "server-actions",
        operation: "createOrder",
      },
      error
    );

    return {
      success: false,
      error: "Failed to create order",
    };
  }
}

export const createOrderAction = withUserActionProtection(_createOrderAction, {
  actionName: "createOrder",
  rateLimitType: "payment",
});
