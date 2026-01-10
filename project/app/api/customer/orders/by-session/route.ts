import { NextRequest, NextResponse } from "next/server";
import prisma from "@/shared/services/db/prisma";
import debugLog from "@/shared/utils/debug";
import { withUserProtection } from "@/shared/middleware/api-route-protection";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import { orderBySessionQuerySchema } from "@/shared/utils/validation/api-validation";
import {
  createSuccessResponse,
  createBadRequestResponse,
  createNotFoundResponse,
  createInternalErrorResponse,
} from "@/shared/utils/api/response-helpers";

async function getHandler(request: NextRequest) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const url = new URL(request.url);
    const sessionId = url.searchParams.get("session_id");

    if (!sessionId) {
      return createBadRequestResponse("Session ID is required");
    }

    const order = await prisma.order.findFirst({
      where: {
        stripeSessionId: sessionId,
        userId: authResult.user.id,
        isDeleted: false,
      },
      include: {
        user: true,
      },
    });

    if (!order) {
      return createNotFoundResponse("Order not found");
    }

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
      totalAmount: order.totalAmount,
      createdAt: order.createdAt,
      stripeSessionId: order.stripeSessionId,
    };

    return createSuccessResponse({ order: formattedOrder });
  } catch (error) {
    debugLog.error(
      "Failed to fetch order by session",
      { service: "customer-orders-by-session", operation: "GET" },
      error
    );
    return createInternalErrorResponse("Failed to fetch order", error);
  }
}

export const GET = withUserProtection(getHandler, {
  querySchema: orderBySessionQuerySchema,
  rateLimitType: "payment",
});
