import { NextRequest, NextResponse } from "next/server";
import prisma from '@/shared/services/db/prisma';
import { Prisma } from "@/infrastructure/database/lib/generated/prisma";
import { Appointment } from "@/shared/types";
import debugLog from '@/shared/utils/debug';
import { withUserProtection } from '@/shared/middleware/api-route-protection';
import { requireAuth } from '@/features/auth/services/firebase-middleware';

type OrderTherapyWithTherapy = Prisma.OrderTherapyGetPayload<{
  include: { therapy: true };
}>;

interface TherapyInput {
  therapyId: string;
  quantity: number;
}

interface TherapyWithPrice {
  id: string;
  price: unknown;
}

// GET customer orders (PROTECTED - only authenticated customers can view their orders)
async function getHandler(request: NextRequest) {
  try {
    // Get authenticated user
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    // Check if requesting a specific order (via query parameter)
    const url = new URL(request.url);
    const orderId = url.searchParams.get('id');
    const includeDeleted = url.searchParams.get('includeDeleted') === 'true';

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
          orderTherapies: { 
            include: { 
              therapy: true 
            } 
          },
          Appointments: true,
        },
      });

      if (!order) {
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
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
        therapies:
          order.orderTherapies.length > 0
            ? order.orderTherapies.map((ot: OrderTherapyWithTherapy) => ({
                id: ot.therapy.id,
                name: ot.therapy.name,
                price: ot.therapy.price,
                quantity: ot.quantity,
              }))
            : [],
        status: order.status,
        totalAmount: order.totalAmount.toString(),
        createdAt: order.createdAt,
        appointments: order.Appointments.map((a: Appointment) => ({
          id: a.id,
          appointmentTime: a.startTime,
          status: a.status,
        })),
      };

      return NextResponse.json({ order: formattedOrder });
    } else {
      // Fetch paginated orders for the authenticated user
      const { searchParams } = new URL(request.url);

      // Import pagination utilities
      const {
        parsePaginationParams,
        createPaginatedResponse,
        createDateRangeConditions
      } = await import('@/shared/utils/pagination');

      const { page, limit, skip } = parsePaginationParams({
        page: searchParams.get('page'),
        limit: searchParams.get('limit'),
        search: null // No text search for customer orders
      }, {
        defaultLimit: 20,
        maxLimit: 50
      });

      const status = searchParams.get('status');
      const dateFrom = searchParams.get('dateFrom');
      const dateTo = searchParams.get('dateTo');

      // Build filter conditions
      const dateConditions = createDateRangeConditions(dateFrom, dateTo, 'createdAt');
      const whereConditions = {
        userId: authResult.user.id,
        // Only show active orders to customers unless includeDeleted is true
        ...(includeDeleted ? {} : { isDeleted: false }),
        ...dateConditions,
        ...(status && { status })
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
          orderTherapies: {
            include: {
              therapy: true
            },
            take: 10 // Limit order therapies per order
          },
          Appointments: {
            take: 5 // Limit appointments per order
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: limit,
        skip: skip,
      });

      // Format orders for the response
      const formattedOrders = orders.map(order => {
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
          therapies:
            order.orderTherapies.length > 0
              ? order.orderTherapies.map((ot: OrderTherapyWithTherapy) => ({
                  id: ot.therapy.id,
                  name: ot.therapy.name,
                  price: ot.therapy.price,
                  quantity: ot.quantity,
                }))
              : [],
          status: order.status,
          totalAmount: order.totalAmount.toString(),
          createdAt: order.createdAt,
          appointments: order.Appointments.map((a: Appointment) => ({
            id: a.id,
            appointmentTime: a.startTime,
            status: a.status,
          })),
        };
      });

      const response = createPaginatedResponse(formattedOrders, totalCount, page, limit);

      return NextResponse.json({
        orders: response.data,
        pagination: response.pagination
      });
    }
  } catch (error) {
    debugLog.error('Failed to fetch customer orders', { service: 'customer-orders', operation: 'GET' }, error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

// POST customer order (PUBLIC - customers can create orders)
async function postHandler(request: Request) {
  try {
    const body: {
      userId: string;
      therapies: TherapyInput[];
      status?: string;
      stripeSessionId?: string;
    } = await request.json();
    const { userId, therapies, status = "pending", stripeSessionId } = body;

    if (
      !userId ||
      !therapies ||
      !Array.isArray(therapies) ||
      therapies.some(
        (t) =>
          !t.therapyId ||
          typeof t.therapyId !== "string" ||
          typeof t.quantity !== "number"
      )
    ) {
      return NextResponse.json(
        {
          error:
            "userId and therapies (array of {therapyId, quantity}) are required",
        },
        { status: 400 }
      );
    }

    // Calculate totalAmount from therapies
    const therapyIds = therapies
      .map((t) => t.therapyId)
      .filter((id) => id !== undefined && id !== null);
    const dbTherapies = await prisma.therapy.findMany({
      where: {
        id: { in: therapyIds },
        isDeleted: false // Only allow ordering of active therapies
      },
      select: { id: true, price: true },
    });
    const priceMap: Record<string, number> = {};
    dbTherapies.forEach((t: TherapyWithPrice) => {
      priceMap[t.id] = Number(t.price);
    });
    const totalAmount = therapies.reduce(
      (sum, t) => sum + (priceMap[t.therapyId] || 0) * t.quantity,
      0
    );

    const order = await prisma.order.create({
      data: {
        userId,
        totalAmount,
        status,
        stripeSessionId,
        orderTherapies: {
          create: therapies.map((t) => ({
            therapy: { connect: { id: t.therapyId } },
            quantity: t.quantity,
          })),
        },
      },
      include: {
        user: true,
        orderTherapies: { include: { therapy: true } },
        Appointments: true,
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
      therapies:
        order.orderTherapies.length > 0
          ? order.orderTherapies.map((ot: OrderTherapyWithTherapy) => ({
              id: ot.therapy.id,
              name: ot.therapy.name,
              price: ot.therapy.price,
              quantity: ot.quantity,
            }))
          : [],
      status: order.status,
      totalAmount: order.totalAmount.toString(),
      createdAt: order.createdAt,
      appointments: order.Appointments.map((a: Appointment) => ({
        id: a.id,
        appointmentTime: a.startTime,
        status: a.status,
      })),
    };

    return NextResponse.json({ order: formattedOrder });
  } catch (error) {
    debugLog.error('Failed to create customer order', { service: 'customer-orders', operation: 'POST' }, error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}


// API Route Protection
export const GET = withUserProtection(getHandler, {
  rateLimitType: 'customer'
});
export const POST = withUserProtection(postHandler, {
  rateLimitType: 'customer'
});
