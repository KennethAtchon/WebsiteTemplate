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
      return NextResponse.json({ error: "Order ID is required" }, { status: 400 });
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
        phone: customer.phone,
        address: customer.address,
        medicalInfo: customer.medicalInfo,
        avatar: "/placeholder-user.jpg",
        initials,
      },
      therapies:
        order.orderTherapies.length > 0
          ? order.orderTherapies.map((ot: OrderTherapyWithTherapy) => ({
              id: ot.therapy.id,
              name: ot.therapy.name,
              description: ot.therapy.description,
              price: ot.therapy.price.toString(),
              duration: ot.therapy.duration,
              quantity: ot.quantity,
            }))
          : [],
      status: order.status,
      totalAmount: order.totalAmount.toString(),
      createdAt: order.createdAt,
      stripeSessionId: order.stripeSessionId,
      appointments: order.Appointments.map((a: Appointment) => ({
        id: a.id,
        appointmentTime: a.startTime,
        endTime: a.endTime,
        status: a.status,
        notes: a.notes,
        serviceName: a.serviceName,
        staffId: a.staffId,
      })),
    };

    return NextResponse.json({ order: formattedOrder });

  } catch (error) {
    debugLog.error('Failed to fetch customer order', { service: 'customer-orders', operation: 'GET', orderId: params.orderId }, error);
    return NextResponse.json(
      { error: "Failed to fetch order" },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withUserProtection(getHandler, {
  rateLimitType: 'payment'
});
