import { NextRequest, NextResponse } from "next/server";
import prisma from "@/shared/services/db/prisma";
import debugLog from "@/shared/utils/debug";
import { withUserProtection } from "@/shared/middleware/api-route-protection";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import {
  createSuccessResponse,
  createBadRequestResponse,
  createNotFoundResponse,
  createInternalErrorResponse,
} from "@/shared/utils/api/response-helpers";

// GET specific customer order (PROTECTED - only authenticated customers can view their orders)
async function getHandler(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    // Get authenticated user
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const { orderId } = params;

    if (!orderId) {
      return createBadRequestResponse("Order ID is required");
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
      return createNotFoundResponse("Order not found");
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
        phone: customer.phone,
        address: customer.address,
        avatar: "/placeholder-user.jpg",
        initials,
      },
      products: [], // Product feature removed
      status: order.status,
      totalAmount: order.totalAmount.toString(),
      createdAt: order.createdAt,
      stripeSessionId: order.stripeSessionId,
      appointments: [], // Appointments feature removed
    };

    return createSuccessResponse({ order: formattedOrder });
  } catch (error) {
    debugLog.error(
      "Failed to fetch customer order",
      { service: "customer-orders", operation: "GET", orderId: params.orderId },
      error
    );
    return createInternalErrorResponse("Failed to fetch order", error);
  }
}

// API Route Protection
export const GET = withUserProtection(getHandler, {
  rateLimitType: "payment",
});
