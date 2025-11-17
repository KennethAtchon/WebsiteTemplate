import { NextRequest, NextResponse } from "next/server";
import prisma from '@/shared/services/db/prisma';
import { Prisma } from "@/infrastructure/database/lib/generated/prisma";
import debugLog from '@/shared/utils/debug';
import { withUserProtection } from '@/shared/middleware/api-route-protection';
import { requireAuth } from '@/features/auth/services/firebase-middleware';

type OrderTherapyWithTherapy = Prisma.OrderTherapyGetPayload<{
  include: { therapy: true };
}>;

// GET order by Stripe session ID to prevent replay attacks
async function getHandler(request: NextRequest) {
  try {
    // Get authenticated user
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    // Get session ID from query parameters
    const url = new URL(request.url);
    const sessionId = url.searchParams.get('session_id');

    if (!sessionId) {
      return NextResponse.json({ error: "Session ID is required" }, { status: 400 });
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
      orderTherapies: order.orderTherapies.map((ot: OrderTherapyWithTherapy) => ({
        id: ot.id,
        quantity: ot.quantity,
        therapy: {
          id: ot.therapy.id,
          name: ot.therapy.name,
          price: ot.therapy.price,
          description: ot.therapy.description,
        }
      })),
      status: order.status,
      totalAmount: order.totalAmount,
      createdAt: order.createdAt,
      stripeSessionId: order.stripeSessionId,
    };

    return NextResponse.json({ order: formattedOrder });
  } catch (error) {
    debugLog.error('Failed to fetch order by session', { service: 'customer-orders-by-session', operation: 'GET' }, error);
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
