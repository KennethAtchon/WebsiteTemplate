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
  createBadRequestResponse,
} from "@/shared/utils/api/response-helpers";

// GET customer orders (PROTECTED - only authenticated customers can view their ONE-TIME orders)
async function getHandler(request: NextRequest) {
  try {
    // Get authenticated user
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    // Check if requesting a specific order (via query parameter)
    const url = new URL(request.url);
    const orderId = url.searchParams.get("id");
    const includeDeleted = url.searchParams.get("includeDeleted") === "true";

    if (orderId) {
      // Fetch the specific order
      const order = await prisma.order.findUnique({
        where: {
          id: orderId,
          userId: authResult.user.id,
          // Only show active orders to customers unless includeDeleted is true
          ...(includeDeleted ? {} : { isDeleted: false }),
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
      // Fetch paginated orders for the authenticated user
      const { searchParams } = new URL(request.url);

      // Import pagination utilities
      const {
        parsePaginationParams,
        createPaginatedResponse,
        createDateRangeConditions,
      } = await import("@/shared/utils/helpers/pagination");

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

      // Build filter conditions
      const dateConditions = createDateRangeConditions(
        dateFrom,
        dateTo,
        "createdAt"
      );
      const whereConditions = {
        userId: authResult.user.id,
        // Only show active orders to customers unless includeDeleted is true
        ...(includeDeleted ? {} : { isDeleted: false }),
        ...dateConditions,
        ...(status && { status }),
      };

      // Get total count for pagination metadata
      const totalCount = await prisma.order.count({
        where: whereConditions,
      });

      // Fetch paginated orders for the authenticated user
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

      // Format orders for the response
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

      const response = createPaginatedResponse(
        formattedOrders,
        totalCount,
        page,
        limit
      );

      // Return in old format for backward compatibility
      // TODO: Update components to use new { data, pagination } format
      return NextResponse.json({
        orders: response.data,
        pagination: response.pagination,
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

// POST customer order - Creates ONE-TIME ORDER only
// ARCHITECTURE: This creates Orders in Prisma for one-time purchases.
// DO NOT use for subscriptions (subscriptions are in Firestore via Firebase Extension)
async function postHandler(request: Request) {
  try {
    const body: {
      userId: string;
      totalAmount: number;
      status?: string;
      stripeSessionId?: string;
    } = await request.json();
    const { userId, totalAmount, status = "pending", stripeSessionId } = body;

    if (!userId || totalAmount === undefined || totalAmount === null) {
      return createBadRequestResponse("userId and totalAmount are required");
    }

    const order = await prisma.order.create({
      data: {
        userId,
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

// API Route Protection
export const GET = withUserProtection(getHandler, {
  rateLimitType: "customer",
});
export const POST = withUserProtection(postHandler, {
  rateLimitType: "customer",
});
