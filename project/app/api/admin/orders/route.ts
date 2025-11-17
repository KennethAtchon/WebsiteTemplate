import { NextRequest, NextResponse } from "next/server";
import { prisma } from '@/shared/services/db/prisma';
import { Prisma } from "@/infrastructure/database/lib/generated/prisma";
import { Appointment } from "@/shared/types";
import { debugLog } from '@/shared/utils/debug';
import { orderSearchSchema, validateSearchInput } from '@/shared/utils/search-validation';
import { withAdminProtection } from '@/shared/middleware/api-route-protection';

// Constants
const HTTP_STATUS = {
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500
} as const;

const DEFAULT_AVATAR = '/placeholder-user.jpg';

// Error messages
const ERROR_MESSAGES = {
  INVALID_THERAPY_INPUT: 'userId and therapies (array of {therapyId, quantity}) are required',
  ORDER_ID_REQUIRED_UPDATE: 'id is required for update',
  ORDER_ID_REQUIRED_DELETE: 'id is required for delete',
  ORDER_NOT_FOUND: 'Order not found',
  FETCH_FAILED: 'Failed to fetch orders',
  CREATE_FAILED: 'Failed to create order',
  UPDATE_FAILED: 'Failed to update order',
  DELETE_FAILED: 'Failed to delete order'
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

interface TherapyInput {
  therapyId: string;
  quantity: number;
}

interface TherapyWithPrice {
  id: string;
  price: unknown;
}

interface FormattedOrder {
  id: string;
  customer: {
    name: string;
    email: string;
    avatar: string;
    initials: string;
  };
  therapies: Array<{
    id: string;
    name: string;
    quantity: number;
  }>;
  status: string;
  totalAmount: string;
  createdAt: Date;
  appointments: Array<{
    id: string;
    appointmentTime: Date;
    status: string;
  }>;
}

/**
 * GET /api/admin/orders
 * Retrieves paginated orders with customer and therapy details (Admin only).
 * Query parameters:
 * - page: Page number (1-based, default: 1)
 * - limit: Records per page (1-50, default: 20)
 *
 * @returns {Object} Paginated orders with metadata
 */
async function getHandler(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Validate input parameters using security schema
    const validationResult = validateSearchInput(
      orderSearchSchema,
      {
        page: searchParams.get('page'),
        limit: searchParams.get('limit'),
        search: searchParams.get('search'),
        customerId: searchParams.get('customerId')
      },
      'admin-orders-search'
    );

    if (!validationResult.success) {
      debugLog.warn('Invalid search parameters for order search', {
        service: 'admin-orders',
        operation: 'GET'
      }, { error: validationResult.error });

      return NextResponse.json(
        { error: `Invalid search parameters: ${validationResult.error}` },
        { status: HTTP_STATUS.BAD_REQUEST }
      );
    }

    const validatedData = validationResult.data;
    const { page, limit, search, customerId } = validatedData;
    const skip = (page - 1) * limit;

    debugLog.info('Fetching paginated orders', {
      service: 'admin-orders',
      operation: 'GET'
    }, { page, limit, skip, search, customerId });

    // Build where clause for filtering
    const whereClause: Prisma.OrderWhereInput = {
      // Admin can see all orders including deleted ones for audit purposes
    };

    // Add customer filter if provided
    if (customerId) {
      whereClause.userId = customerId;
    }

    // Add search filter for order ID or customer name/email
    if (search && search.trim()) {
      whereClause.OR = [
        // Search by order ID (partial match, case insensitive)
        {
          id: {
            contains: search,
            mode: 'insensitive'
          }
        },
        // Search by customer name (partial match, case insensitive)
        {
          user: {
            name: {
              contains: search,
              mode: 'insensitive'
            }
          }
        },
        // Search by customer email (partial match, case insensitive)
        {
          user: {
            email: {
              contains: search,
              mode: 'insensitive'
            }
          }
        }
      ];
    }

    // Get total count for pagination metadata with filters
    const totalCount = await prisma.order.count({
      where: whereClause
    });

    // Fetch paginated orders with filters
    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        user: true,
        orderTherapies: { include: { therapy: true } },
        Appointments: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
      skip: skip,
    });

    const formattedOrders = orders.map(formatOrderResponse);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasMore = page < totalPages;
    const hasPrevious = page > 1;

    const paginationMeta = {
      total: totalCount,
      page,
      limit,
      totalPages,
      hasMore,
      hasPrevious,
      showing: orders.length,
      from: skip + 1,
      to: skip + orders.length
    };

    debugLog.info('Successfully fetched paginated orders', {
      service: 'admin-orders',
      operation: 'GET'
    }, { ...paginationMeta });

    return NextResponse.json({
      orders: formattedOrders,
      pagination: paginationMeta
    });
  } catch (error) {
    debugLog.error('Failed to fetch orders',
      { service: 'admin-orders', operation: 'GET' },
      error
    );
    return NextResponse.json(
      { error: ERROR_MESSAGES.FETCH_FAILED },
      { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }
    );
  }
}

/**
 * POST /api/admin/orders
 * Creates a new order with therapies (Admin only).
 * 
 * @param {Object} body - Order creation data
 * @param {string} body.userId - Customer user ID
 * @param {TherapyInput[]} body.therapies - Array of therapy items with quantities
 * @param {string} body.status - Order status
 * @returns {FormattedOrder} Created order record
 */
async function postHandler(request: NextRequest) {
  try {
    const body: {
      userId: string;
      therapies: TherapyInput[];
      status: string;
    } = await request.json();
    const { userId, therapies, status } = body;

    debugLog.info('Creating new order', {
      service: 'admin-orders',
      operation: 'POST'
    }, { userId, therapyCount: therapies?.length });

    // Validate input data
    if (!isValidOrderInput(userId, therapies)) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.INVALID_THERAPY_INPUT },
        { status: HTTP_STATUS.BAD_REQUEST }
      );
    }

    // Calculate total amount from therapy prices
    const totalAmount = await calculateOrderTotal(therapies);

    const order = await prisma.order.create({
      data: {
        userId,
        totalAmount,
        status,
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

    const formattedOrder = formatOrderResponse(order);

    debugLog.info('Successfully created order', {
      service: 'admin-orders',
      operation: 'POST'
    }, { orderId: order.id, totalAmount });

    return NextResponse.json({ order: formattedOrder });
  } catch (error) {
    debugLog.error('Failed to create order',
      { service: 'admin-orders', operation: 'POST' },
      error
    );
    return NextResponse.json(
      { error: ERROR_MESSAGES.CREATE_FAILED },
      { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }
    );
  }
}

/**
 * PUT /api/admin/orders
 * Updates an existing order (Admin only).
 * 
 * @param {Object} body - Order update data
 * @param {string} body.id - Order ID to update
 * @param {string} [body.userId] - Customer user ID
 * @param {TherapyInput[]} [body.therapies] - Updated therapy items
 * @param {string} [body.status] - Updated order status
 * @returns {FormattedOrder} Updated order record
 */
async function putHandler(request: NextRequest) {
  try {
    const body: {
      id: string;
      userId?: string;
      therapies?: TherapyInput[];
      status?: string;
    } = await request.json();
    const { id, userId, therapies, status } = body;

    if (!id) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.ORDER_ID_REQUIRED_UPDATE },
        { status: HTTP_STATUS.BAD_REQUEST }
      );
    }

    debugLog.info('Updating order', {
      service: 'admin-orders',
      operation: 'PUT'
    }, { orderId: id });

    const updateData: {
      userId?: string;
      status?: string;
      totalAmount?: number;
    } = {
      ...(userId && { userId }),
      ...(typeof status !== "undefined" && { status }),
    };

    let order;
    if (therapies && Array.isArray(therapies)) {
      // Recalculate total amount when therapies are updated
      const totalAmount = await calculateOrderTotal(therapies);
      updateData.totalAmount = totalAmount;

      // Update order and replace all therapy items
      order = await prisma.order.update({
        where: { id },
        data: {
          ...updateData,
          orderTherapies: {
            deleteMany: {}, // Remove all existing therapy items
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
    } else {
      // Update only order metadata without touching therapies
      order = await prisma.order.update({
        where: { id },
        data: updateData,
        include: {
          user: true,
          orderTherapies: { include: { therapy: true } },
          Appointments: true,
        },
      });
    }

    const formattedOrder = formatOrderResponse(order);

    debugLog.info('Successfully updated order', {
      service: 'admin-orders',
      operation: 'PUT'
    }, { orderId: id });

    return NextResponse.json({ order: formattedOrder });
  } catch (error) {
    debugLog.error('Failed to update order',
      { service: 'admin-orders', operation: 'PUT' },
      error
    );
    return NextResponse.json(
      { error: ERROR_MESSAGES.UPDATE_FAILED },
      { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }
    );
  }
}

/**
 * DELETE /api/admin/orders
 * Soft deletes an existing order (Admin only).
 *
 * @param {Object} body - Delete request data
 * @param {string} body.id - Order ID to soft delete
 * @param {string} [body.deletedBy] - Admin ID who is deleting the order
 * @returns {FormattedOrder} Soft deleted order record with deletion flag
 */
async function deleteHandler(request: NextRequest) {
  try {
    const body: { id: string; deletedBy?: string } = await request.json();
    const { id, deletedBy } = body;

    if (!id) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.ORDER_ID_REQUIRED_DELETE },
        { status: HTTP_STATUS.BAD_REQUEST }
      );
    }

    debugLog.info('Soft deleting order', {
      service: 'admin-orders',
      operation: 'DELETE'
    }, { orderId: id, deletedBy });

    // Check if order exists and is not already deleted
    const existingOrder = await prisma.order.findUnique({
      where: { id },
      include: {
        user: true,
        orderTherapies: { include: { therapy: true } },
        Appointments: true,
      },
    });

    if (!existingOrder) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.ORDER_NOT_FOUND },
        { status: HTTP_STATUS.NOT_FOUND }
      );
    }

    if (existingOrder.isDeleted) {
      return NextResponse.json(
        { error: 'Order is already deleted' },
        { status: HTTP_STATUS.BAD_REQUEST }
      );
    }

    // Perform soft delete
    const order = await prisma.order.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy: deletedBy || 'admin'
      },
      include: {
        user: true,
        orderTherapies: { include: { therapy: true } },
        Appointments: true,
      },
    });

    const formattedOrder = formatOrderResponse(order);

    debugLog.info('Successfully soft deleted order', {
      service: 'admin-orders',
      operation: 'DELETE'
    }, { orderId: id, deletedBy });

    return NextResponse.json({ order: formattedOrder, deleted: true });
  } catch (error) {
    debugLog.error('Failed to soft delete order',
      { service: 'admin-orders', operation: 'DELETE' },
      error
    );
    return NextResponse.json(
      { error: ERROR_MESSAGES.DELETE_FAILED },
      { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }
    );
  }
}

/**
 * Validates order input data for creation.
 * 
 * @param userId - Customer user ID
 * @param therapies - Array of therapy items
 * @returns True if input is valid, false otherwise
 */
function isValidOrderInput(
  userId: string,
  therapies: TherapyInput[]
): boolean {
  return !!(
    userId &&
    therapies &&
    Array.isArray(therapies) &&
    therapies.every(
      (t) =>
        t.therapyId &&
        typeof t.therapyId === "string" &&
        typeof t.quantity === "number" &&
        t.quantity > 0
    )
  );
}

/**
 * Calculates total order amount from therapy prices.
 * 
 * @param therapies - Array of therapy items with quantities
 * @returns Total order amount
 */
async function calculateOrderTotal(therapies: TherapyInput[]): Promise<number> {
  const therapyIds = therapies
    .map((t) => t.therapyId)
    .filter((id) => id !== undefined && id !== null);
    
  const dbTherapies = await prisma.therapy.findMany({
    where: {
      id: { in: therapyIds },
      isDeleted: false // Only allow pricing of active therapies
    },
    select: { id: true, price: true },
  });
  
  const priceMap: Record<string, number> = {};
  dbTherapies.forEach((t: TherapyWithPrice) => {
    priceMap[t.id] = Number(t.price);
  });
  
  return therapies.reduce(
    (sum, t) => sum + (priceMap[t.therapyId] || 0) * t.quantity,
    0
  );
}

/**
 * Formats order data for API response.
 * 
 * @param order - Raw order data from database
 * @returns Formatted order object
 */
function formatOrderResponse(order: OrderWithInclude): FormattedOrder {
  const customer = order.user;
  const initials = generateCustomerInitials(customer.name);

  return {
    id: order.id,
    customer: {
      name: customer.name,
      email: customer.email,
      avatar: DEFAULT_AVATAR,
      initials,
    },
    therapies:
      order.orderTherapies.length > 0
        ? order.orderTherapies.map((ot: OrderTherapyWithTherapy) => ({
            id: ot.therapy.id,
            name: ot.therapy.name,
            quantity: ot.quantity,
          }))
        : [],
    status: order.status || 'PENDING',
    totalAmount: order.totalAmount.toString(),
    createdAt: order.createdAt,
    appointments: order.Appointments.map((a: Appointment) => ({
      id: a.id,
      appointmentTime: a.startTime,
      status: a.status,
    })),
  };
}

/**
 * Generates customer initials from full name.
 * 
 * @param name - Customer's full name
 * @returns Uppercase initials or empty string
 */
function generateCustomerInitials(name: string): string {
  return name
    ? name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
    : "";
}


// API Route Protection
export const GET = withAdminProtection(getHandler, {
  rateLimitType: 'admin'
});
export const POST = withAdminProtection(postHandler, {
  rateLimitType: 'admin'
});
export const PUT = withAdminProtection(putHandler, {
  rateLimitType: 'admin'
});
export const DELETE = withAdminProtection(deleteHandler, {
  rateLimitType: 'admin'
});
