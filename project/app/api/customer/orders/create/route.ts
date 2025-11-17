import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/shared/services/db/prisma'
import debugLog from '@/shared/utils/debug'
import { createOrderSchema, validateInput, validateCurrencyAmount, sanitizeFinancialData } from '@/shared/utils/api-validation'
import { withUserProtection } from '@/shared/middleware/api-route-protection';
import { requireAuth } from '@/features/auth/services/firebase-middleware';
import { sendOrderConfirmationEmail } from '@/shared/services/email/resend';

/**
 * Creates an order directly without transactions
 */
async function createOrder(data: {
  userId: string;
  totalAmount: number;
  status: string | undefined;
  stripeSessionId?: string;
  skipPayment?: boolean;
  therapies: Array<{therapyId: string, quantity: number}>;
}) {
  // Create order with nested orderTherapies in a single operation
  // Prisma handles the referential integrity automatically
  return await prisma.order.create({
    data: {
      userId: data.userId,
      totalAmount: data.totalAmount,
      status: data.status,
      stripeSessionId: data.stripeSessionId,
      skipPayment: data.skipPayment ?? true,
      orderTherapies: {
        create: data.therapies.map(therapy => ({
          therapyId: therapy.therapyId,
          quantity: therapy.quantity
        }))
      }
    },
    include: {
      orderTherapies: {
        include: {
          therapy: {
            select: {
              id: true,
              name: true,
              description: true,
              price: true,
              duration: true
            }
          }
        }
      },
      user: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  });
}


/**
 * Finds existing order
 */
async function findExistingOrder(stripeSessionId: string, userId: string) {
  return await prisma.order.findFirst({
    where: {
      stripeSessionId: stripeSessionId,
      userId: userId,
      isDeleted: false, // Only find active orders
    },
    include: {
      orderTherapies: {
        include: { therapy: true }
      }
    }
  });
}

/**
 * Finds therapies by IDs
 */
async function findTherapies(therapyIds: string[]) {
  return await prisma.therapy.findMany({
    where: {
      id: { in: therapyIds },
      isDeleted: false // Only allow ordering of active therapies
    },
    select: { id: true, price: true, name: true }
  });
}

/**
 * Send order confirmation email asynchronously without blocking the response
 */
async function sendOrderConfirmationEmailAsync(order: any, userId: string) {
  try {
    // Get customer profile information for the email
    const customer = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        phone: true,
        address: true,
        medicalInfo: true
      }
    });

    if (!customer) {
      debugLog.warn('Customer not found for email sending', {
        service: 'customer-orders-create',
        operation: 'sendOrderConfirmationEmailAsync'
      }, { orderId: order.id, userId });
      return;
    }

    // Extract notes
    const notes = customer.notes || null;

    // Prepare email data
    const emailData = {
      customerName: customer.name || 'Valued Customer',
      customerEmail: customer.email,
      orderId: order.id,
      therapies: order.orderTherapies.map((ot: any) => ({
        name: ot.therapy.name,
        quantity: ot.quantity,
        price: ot.therapy.price.toString()
      })),
      totalAmount: order.totalAmount.toString(),
      address: customer.address || 'Address not provided',
      phone: customer.phone || undefined,
      notes: notes || undefined
    };

    debugLog.info('Sending order confirmation email', {
      service: 'customer-orders-create',
      operation: 'sendOrderConfirmationEmailAsync'
    }, {
      orderId: order.id,
      customerEmail: customer.email
    });

    const emailResult = await sendOrderConfirmationEmail(emailData);

    if (emailResult.success) {
      debugLog.info('Order confirmation email sent successfully', {
        service: 'customer-orders-create',
        operation: 'sendOrderConfirmationEmailAsync'
      }, {
        orderId: order.id,
        emailId: emailResult.id
      });
    } else {
      debugLog.error('Failed to send order confirmation email', {
        service: 'customer-orders-create',
        operation: 'sendOrderConfirmationEmailAsync'
      }, {
        orderId: order.id,
        error: emailResult.error
      });
    }
  } catch (error) {
    debugLog.error('Error in sendOrderConfirmationEmailAsync', {
      service: 'customer-orders-create',
      operation: 'sendOrderConfirmationEmailAsync'
    }, {
      orderId: order.id,
      error
    });
  }
}

/**
 * POST /api/customer/orders/create
 * Creates a new order for an authenticated customer with comprehensive validation.
 *
 * @param {CreateOrderInput} body - Order creation data with therapies and optional payment info
 * @returns {Object} Created order with therapy details
 */
async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult // Error response
  }

  try {
    const body = await request.json()

    // Validate input data with comprehensive schema
    const validationResult = validateInput(
      createOrderSchema,
      body,
      'customer-orders-create'
    );

    if (!validationResult.success) {
      debugLog.warn('Invalid order creation request', {
        service: 'customer-orders-create',
        operation: 'POST'
      }, {
        customerId: authResult.user.id,
        error: validationResult.error,
        details: validationResult.details
      });

      return NextResponse.json(
        {
          error: 'Invalid order data',
          details: validationResult.details
        },
        { status: 400 }
      );
    }

    const { therapies, status, stripeSessionId, skipPayment, notes } = validationResult.data;

    debugLog.info('Processing order creation', {
      service: 'customer-orders-create',
      operation: 'POST'
    }, {
      customerId: authResult.user.id,
      therapyCount: therapies.length,
      totalQuantity: therapies.reduce((sum, t) => sum + t.quantity, 0)
    });

    // Check for duplicate order if stripeSessionId is provided
    if (stripeSessionId) {
      const existingOrder = await findExistingOrder(stripeSessionId, authResult.user.id);

      if (existingOrder) {
        debugLog.info('Returning existing order for Stripe session', {
          service: 'customer-orders-create',
          operation: 'POST'
        }, { orderId: existingOrder.id, stripeSessionId });

        return NextResponse.json({ order: existingOrder })
      }
    }

    // Get therapy data and validate existence
    const therapyIds = therapies.map(t => t.therapyId)
    const therapyData = await findTherapies(therapyIds);

    if (therapyData.length !== therapies.length) {
      const foundIds = therapyData.map(t => t.id);
      const missingIds = therapyIds.filter(id => !foundIds.includes(id));

      debugLog.warn('Some therapies not found or inactive', {
        service: 'customer-orders-create',
        operation: 'POST'
      }, { missingIds });

      return NextResponse.json(
        {
          error: 'Some therapies are not available',
          details: { missingTherapies: missingIds }
        },
        { status: 400 }
      )
    }

    // Calculate total amount with currency validation
    let totalAmount = 0
    const calculationDetails: Array<{therapyId: string, name: string, price: number, quantity: number, subtotal: number}> = [];

    for (const therapy of therapies) {
      const therapyInfo = therapyData.find(t => t.id === therapy.therapyId)
      if (therapyInfo) {
        const price = Number(therapyInfo.price);
        const subtotal = price * therapy.quantity;

        // Validate individual therapy pricing
        validateCurrencyAmount(price, `Therapy ${therapyInfo.name} price`);
        validateCurrencyAmount(subtotal, `Therapy ${therapyInfo.name} subtotal`);

        totalAmount += subtotal;
        calculationDetails.push({
          therapyId: therapy.therapyId,
          name: therapyInfo.name,
          price,
          quantity: therapy.quantity,
          subtotal
        });
      }
    }

    // Validate final total amount
    validateCurrencyAmount(totalAmount, 'Order total amount');

    // Sanitize financial data
    const sanitizedData = sanitizeFinancialData({ totalAmount });
    totalAmount = sanitizedData.totalAmount;

    debugLog.info('Order calculation completed', {
      service: 'customer-orders-create',
      operation: 'POST'
    }, {
      customerId: authResult.user.id,
      totalAmount,
      calculationDetails
    });

    // Create order with order therapies
    const order = await createOrder({
      userId: authResult.user.id,
      totalAmount,
      status,
      stripeSessionId,
      skipPayment,
      therapies
    });

    debugLog.info('Order created successfully', {
      service: 'customer-orders-create',
      operation: 'POST'
    }, {
      orderId: order.id,
      customerId: authResult.user.id,
      totalAmount: order.totalAmount,
      skipPayment: order.skipPayment
    });

    // Only send order confirmation email for paid orders (not skip payment)
    // Skip payment orders will get appointment confirmation email after booking
    if (!order.skipPayment) {
      sendOrderConfirmationEmailAsync(order, authResult.user.id);
    } else {
      debugLog.info('Skipping order confirmation email for skip payment order', {
        service: 'customer-orders-create',
        operation: 'POST'
      }, { orderId: order.id });
    }

    return NextResponse.json({ order }, { status: 201 })
  } catch (error: any) {
    // Handle specific validation errors
    if (error.message && error.message.includes('Amount')) {
      debugLog.warn('Currency validation failed', {
        service: 'customer-orders-create',
        operation: 'POST'
      }, { customerId: authResult.user.id, error: error.message });

      return NextResponse.json(
        { error: 'Invalid financial data', details: error.message },
        { status: 400 }
      );
    }

    debugLog.error('Failed to create order', {
      service: 'customer-orders-create',
      operation: 'POST'
    }, {
      customerId: authResult.user.id,
      error
    });

    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    )
  }
}

// API Route Protection
export const POST = withUserProtection(postHandler, {
  rateLimitType: 'payment'
});
