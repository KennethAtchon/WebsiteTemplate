/**
 * Server Actions for Customer Orders
 *
 * Provides server-side mutations for order operations.
 */

"use server";

import { revalidatePath } from "next/cache";
import {
  requireServerAuth,
  getServerUser,
} from "@/shared/services/auth/server-auth";
import { createOrder } from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import { withUserActionProtection } from "@/shared/middleware/server-action-protection";
import { prisma } from "@/shared/services/db/prisma";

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

export interface GetOrderByIdResult {
  success: boolean;
  error?: string;
  order?: {
    id: string;
    customer: {
      name: string;
      email: string;
      phone?: string;
      address?: string;
      avatar: string;
      initials: string;
    };
    therapies: Array<{
      id: string;
      name: string;
      description?: string;
      price: string;
      duration?: number;
      quantity: number;
    }>;
    status: string;
    totalAmount: string;
    createdAt: string;
    stripeSessionId?: string;
    appointments: Array<{
      id: string;
      appointmentTime: string;
      endTime?: string;
      status: string;
      notes?: string;
      serviceName?: string;
      staffId?: string;
    }>;
  };
}

/**
 * Get order by ID
 */
async function _getOrderByIdAction(
  orderId: string
): Promise<GetOrderByIdResult> {
  try {
    const authResult = await getServerUser();
    if (!authResult) {
      return {
        success: false,
        error: "Authentication required",
      };
    }

    if (!orderId) {
      return {
        success: false,
        error: "Order ID is required",
      };
    }

    // Fetch the specific order
    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
        userId: authResult.user.id, // Ensure customer can only access their own orders
        isDeleted: false, // Only show active orders to customers
      },
      include: {
        user: true,
      },
    });

    if (!order) {
      return {
        success: false,
        error: "Order not found",
      };
    }

    // Format order for the response
    const customer = order.user;
    const initials = customer.name
      ? customer.name
          .split(" ")
          .map((n: string) => n[0])
          .join("")
          .toUpperCase()
      : "";

    const formattedOrder = {
      id: order.id,
      customer: {
        name: customer.name,
        email: customer.email,
        phone: customer.phone || undefined,
        address: customer.address || undefined,
        avatar: "/placeholder-user.jpg",
        initials,
      },
      therapies: [], // Therapies feature removed
      status: order.status || "pending",
      totalAmount: order.totalAmount.toString(),
      createdAt: order.createdAt.toISOString(),
      stripeSessionId: order.stripeSessionId || undefined,
      appointments: [], // Appointments feature removed
    };

    return {
      success: true,
      order: formattedOrder,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to fetch customer order in Server Action",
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

export const getOrderByIdAction = withUserActionProtection(
  _getOrderByIdAction,
  {
    actionName: "getOrderById",
    rateLimitType: "payment",
  }
);

export interface GetOrderBySessionResult {
  success: boolean;
  error?: string;
  order?: {
    id: string;
    customer: {
      name: string;
      email: string;
      avatar: string;
      initials: string;
    };
    orderProducts: never[];
    status: string | null;
    totalAmount: number;
    createdAt: Date;
    stripeSessionId: string | null;
  };
}

/**
 * Get order by Stripe session ID
 */
async function _getOrderBySessionAction(
  sessionId: string
): Promise<GetOrderBySessionResult> {
  try {
    const authResult = await getServerUser();
    if (!authResult) {
      return {
        success: false,
        error: "Authentication required",
      };
    }

    if (!sessionId) {
      return {
        success: false,
        error: "Session ID is required",
      };
    }

    // Find order by Stripe session ID and user ID
    const order = await prisma.order.findFirst({
      where: {
        stripeSessionId: sessionId,
        userId: authResult.user.id,
        isDeleted: false, // Only show active orders to customers
      },
      include: {
        user: true,
      },
    });

    if (!order) {
      return {
        success: false,
        error: "Order not found",
      };
    }

    // Format order for the response
    const customer = order.user;
    const initials = customer.name
      ? customer.name
          .split(" ")
          .map((n: string) => n[0])
          .join("")
          .toUpperCase()
      : "";

    const formattedOrder = {
      id: order.id,
      customer: {
        name: customer.name,
        email: customer.email,
        avatar: "/placeholder-user.jpg",
        initials,
      },
      orderProducts: [], // Product feature removed
      status: order.status,
      totalAmount:
        typeof order.totalAmount === "object" && "toNumber" in order.totalAmount
          ? order.totalAmount.toNumber()
          : Number(order.totalAmount),
      createdAt: order.createdAt,
      stripeSessionId: order.stripeSessionId,
    };

    return {
      success: true,
      order: formattedOrder,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to fetch order by session in Server Action",
      {
        service: "server-actions",
        operation: "getOrderBySession",
      },
      error
    );
    return {
      success: false,
      error: "Failed to fetch order",
    };
  }
}

export const getOrderBySessionAction = withUserActionProtection(
  _getOrderBySessionAction,
  {
    actionName: "getOrderBySession",
    rateLimitType: "payment",
  }
);
