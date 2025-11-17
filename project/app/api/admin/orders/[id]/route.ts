import { NextRequest, NextResponse } from "next/server";
import { prisma } from '@/shared/services/db/prisma';
import { Prisma } from "@/infrastructure/database/lib/generated/prisma";
import { debugLog } from '@/shared/utils/debug';
import { withAdminProtection } from '@/shared/middleware/api-route-protection';

// Constants
const HTTP_STATUS = {
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500
} as const;

const ERROR_MESSAGES = {
  ORDER_ID_REQUIRED: 'Order ID is required',
  ORDER_NOT_FOUND: 'Order not found',
  FETCH_FAILED: 'Failed to fetch order'
} as const;

// Types
type OrderWithInclude = Prisma.OrderGetPayload<{
  include: {
    user: true;
    orderTherapies: { include: { therapy: true } };
    Appointments: true;
  };
}>;

type OrderTherapyWithTherapy = Prisma.OrderTherapyGetPayload<{
  include: { therapy: true };
}>;

interface DetailedOrder {
  id: string;
  totalAmount: number;
  customer: {
    id: string;
    name: string;
    email: string;
  };
  therapies: Array<{
    id: string;
    name: string;
    price: number;
    duration: number | null;
    quantity: number;
  }>;
  status: string | null;
  createdAt: Date;
  appointments: Array<{
    id: string;
    appointmentTime: Date;
    status: string | null;
  }>;
}

/**
 * GET /api/admin/orders/[id]
 * Retrieves detailed information for a specific order (Admin only).
 * 
 * @param {string} id - Order ID from route parameters
 * @returns {DetailedOrder} Detailed order information including customer, therapies, and appointments
 */
async function getHandler(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Await params for Next.js 15 compatibility
  const { id } = await params;

  try {
    if (!id) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.ORDER_ID_REQUIRED },
        { status: HTTP_STATUS.BAD_REQUEST }
      );
    }

    debugLog.info('Fetching order details', {
      service: 'admin-orders',
      operation: 'GET_BY_ID'
    }, { orderId: id });

    const order = await prisma.order.findUnique({
      where: {
        id,
        isDeleted: false // Only return non-deleted orders
      },
      include: {
        user: true,
        orderTherapies: { include: { therapy: true } },
        Appointments: true,
      },
    });

    if (!order) {
      debugLog.warn('Order not found or deleted', {
        service: 'admin-orders',
        operation: 'GET_BY_ID'
      }, { orderId: id });
      return NextResponse.json(
        { error: ERROR_MESSAGES.ORDER_NOT_FOUND },
        { status: HTTP_STATUS.NOT_FOUND }
      );
    }

    const formattedOrder = formatDetailedOrder(order);

    debugLog.info('Successfully fetched order details', {
      service: 'admin-orders',
      operation: 'GET_BY_ID'
    }, { orderId: id, therapyCount: formattedOrder.therapies.length });

    return NextResponse.json({ order: formattedOrder });
  } catch (error) {
    debugLog.error('Failed to fetch order details',
      { service: 'admin-orders', operation: 'GET_BY_ID' },
      error
    );
    return NextResponse.json(
      { error: ERROR_MESSAGES.FETCH_FAILED },
      { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }
    );
  }
}

/**
 * Formats order data with detailed therapy and appointment information.
 * 
 * @param order - Raw order data from database
 * @returns Formatted detailed order object
 */
function formatDetailedOrder(order: OrderWithInclude): DetailedOrder {
  const customer = order.user;
  
  const therapies = order.orderTherapies.map((ot: OrderTherapyWithTherapy) => ({
    id: ot.therapy.id,
    name: ot.therapy.name,
    price: Number(ot.therapy.price),
    duration: ot.therapy.duration || 0,
    quantity: ot.quantity,
  }));

  return {
    id: order.id,
    totalAmount: Number(order.totalAmount),
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
    },
    therapies,
    status: order.status || 'PENDING',
    createdAt: order.createdAt,
    appointments: order.Appointments.map((appointment: any) => ({
      id: appointment.id,
      appointmentTime: appointment.startTime,
      status: appointment.status,
    })),
  };
}

// API Route Protection
export const GET = withAdminProtection(getHandler, {
  rateLimitType: 'admin'
});
