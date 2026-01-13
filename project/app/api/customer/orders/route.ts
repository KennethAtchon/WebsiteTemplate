/**
 * Customer Orders API Route - ONE-TIME PURCHASES only
 *
 * ARCHITECTURE NOTE:
 * ==================
 * This route handles ONE-TIME ORDERS only (stored in Prisma).
 *
 * For subscriptions:
 *   - Subscriptions are stored in Firestore (not Prisma)
 *   - View subscriptions: Use useSubscription hook or /account/subscription page
 *   - Subscriptions are managed by Firebase Stripe Extension
 *
 * Separation:
 *   - One-time Orders → Prisma (this route)
 *   - Subscriptions → Firestore (managed by Firebase Extension)
 */

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/shared/services/db/prisma";
import debugLog from "@/shared/utils/debug";
import { withUserProtection } from "@/shared/middleware/api-route-protection";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import {
  createSuccessResponse,
  createInternalErrorResponse,
  createNotFoundResponse,
} from "@/shared/utils/api/response-helpers";
import {
  createCustomerOrderSchema,
  ordersQuerySchema,
} from "@/shared/utils/validation/api-validation";

async function getHandler(request: NextRequest) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const url = new URL(request.url);
    const orderId = url.searchParams.get("id");
    const includeDeleted = url.searchParams.get("includeDeleted") === "true";

    if (orderId) {
      const order = await prisma.order.findUnique({
        where: {
          id: orderId,
          userId: authResult.user.id,
          ...(includeDeleted ? {} : { isDeleted: false }),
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
        products: [], // Product feature removed
        status: order.status,
        totalAmount: order.totalAmount.toString(),
        createdAt: order.createdAt,
        appointments: [], // Appointments feature removed
      };

      return createSuccessResponse({ order: formattedOrder });
    } else {
      const { searchParams } = new URL(request.url);

      const { parsePaginationParams, createDateRangeConditions } =
        await import("@/shared/utils/helpers/pagination");

      const { page, limit, skip } = parsePaginationParams(
        {
          page: searchParams.get("page"),
          limit: searchParams.get("limit"),
          search: null, // No text search for customer orders
        },
        {
          defaultLimit: 20,
          maxLimit: 50,
        }
      );

      const status = searchParams.get("status");
      const dateFrom = searchParams.get("dateFrom");
      const dateTo = searchParams.get("dateTo");

      const dateConditions = createDateRangeConditions(
        dateFrom,
        dateTo,
        "createdAt"
      );
      const whereConditions = {
        userId: authResult.user.id,
        ...(includeDeleted ? {} : { isDeleted: false }),
        ...dateConditions,
        ...(status && { status }),
      };

      const totalCount = await prisma.order.count({
        where: whereConditions,
      });

      const orders = await prisma.order.findMany({
        where: whereConditions,
        include: {
          user: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: limit,
        skip: skip,
      });

      const formattedOrders = orders.map((order) => {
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
            avatar: "/placeholder-user.jpg",
            initials,
          },
          products: [], // Product feature removed
          status: order.status,
          totalAmount: order.totalAmount.toString(),
          createdAt: order.createdAt,
          appointments: [], // Appointments feature removed
        };
      });

      return createSuccessResponse({
        orders: formattedOrders,
        pagination: {
          page,
          limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit),
          hasMore: skip + formattedOrders.length < totalCount,
        },
      });
    }
  } catch (error) {
    debugLog.error(
      "Failed to fetch customer orders",
      { service: "customer-orders", operation: "GET" },
      error
    );
    return createInternalErrorResponse("Failed to fetch orders", error);
  }
}

async function postHandler(request: NextRequest) {
  try {
    // SECURITY FIX (SEC-010): Get authenticated user ID, never trust userId from request body
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult; // Error response
    }

    const body = await request.json();
    const { totalAmount, status = "pending", stripeSessionId } = body;

    // Use authenticated user's ID, not userId from body (prevents privilege escalation)
    const order = await prisma.order.create({
      data: {
        userId: authResult.user.id, // Always use authenticated user's ID
        totalAmount,
        status,
        stripeSessionId,
      },
      include: {
        user: true,
      },
    });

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
      therapies: [], // OrderTherapy feature removed
      status: order.status,
      totalAmount: order.totalAmount.toString(),
      createdAt: order.createdAt,
      appointments: [], // Appointments feature removed
    };

    return createSuccessResponse({ order: formattedOrder });
  } catch (error) {
    debugLog.error(
      "Failed to create customer order",
      { service: "customer-orders", operation: "POST" },
      error
    );
    return createInternalErrorResponse("Failed to create order", error);
  }
}

export const GET = withUserProtection(getHandler, {
  querySchema: ordersQuerySchema,
  rateLimitType: "customer",
});
export const POST = withUserProtection(postHandler, {
  bodySchema: createCustomerOrderSchema,
  rateLimitType: "customer",
});
