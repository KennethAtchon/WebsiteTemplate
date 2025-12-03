# Order System - Domain Architecture

## Overview

CalcPro's order system handles **one-time purchases only** (not subscriptions). Orders are stored in Prisma/PostgreSQL and are completely separate from subscriptions (which live in Firestore). This clean separation prevents data duplication and ensures each system can scale independently.

**Key Features:**
- **One-Time Purchases:** No recurring billing
- **Stripe Integration:** Stripe Checkout for payment processing
- **Automatic Creation:** OrderCreator component creates orders post-payment
- **Email Confirmation:** Automated order confirmation emails
- **Admin Management:** Full CRUD operations for admins

---

## Table of Contents

1. [Architecture Decision](#architecture-decision)
2. [Order Data Model](#order-data-model)
3. [Order Creation Flow](#order-creation-flow)
4. [OrderCreator Component](#ordercreator-component)
5. [Order APIs](#order-apis)
6. [Admin Order Management](#admin-order-management)
7. [Best Practices](#best-practices)

---

## Architecture Decision

### Critical Separation: Orders vs Subscriptions

```
┌─────────────────────────────┐         ┌──────────────────────────────┐
│   ONE-TIME PURCHASES        │         │   RECURRING SUBSCRIPTIONS    │
│   (Orders)                  │         │   (Subscriptions)            │
├─────────────────────────────┤         ├──────────────────────────────┤
│ Storage: Prisma/PostgreSQL  │         │ Storage: Firestore           │
│ API: /api/customer/orders   │         │ API: /api/subscriptions      │
│ Admin: /admin/orders        │         │ Admin: /admin/subscriptions  │
│ Created by: OrderCreator    │         │ Created by: Firebase Ext     │
│ Example: One-time product   │         │ Example: Pro plan ($25/mo)   │
└─────────────────────────────┘         └──────────────────────────────┘
```

### Why Separate?

1. **No Duplication:** Subscriptions managed by Firebase Extension, orders by our code
2. **Clear Responsibility:** Firestore for recurring, Prisma for one-time
3. **Scalability:** Each system can scale independently
4. **Simplicity:** No complex sync logic between systems

---

## Order Data Model

### Prisma Schema

**Location:** `project/infrastructure/database/prisma/schema.prisma`

```prisma
model Order {
  id              String    @id @default(uuid())
  userId          String    @map("user_id")
  user            User      @relation(fields: [userId], references: [id])
  totalAmount     Decimal   @db.Decimal(10, 2) @map("total_amount")
  status          String?   // 'pending', 'confirmed', 'processing', 'completed', 'cancelled'
  stripeSessionId String?   @unique @map("stripe_session_id") // Prevents replay attacks
  skipPayment     Boolean   @default(false) @map("skip_payment") // For manual orders
  
  // IMPORTANT: This field is ONLY for one-time purchases
  // Subscriptions are NOT tracked here - they're in Firestore
  orderType       String    @default("one_time") @map("order_type") // Always "one_time"

  // Soft delete fields
  isDeleted       Boolean   @default(false) @map("is_deleted")
  deletedAt       DateTime? @map("deleted_at")
  deletedBy       String?   @map("deleted_by") // Admin who deleted it

  createdAt       DateTime  @default(now()) @map("created_at")

  @@index([userId, createdAt])
  @@index([isDeleted, status, createdAt])
  @@map("order")
}
```

### TypeScript Types

**Location:** `project/features/orders/types/order.types.ts`

```typescript
export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface Order {
  id: string;
  customerId: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  total: number;
}
```

---

## Order Creation Flow

### Complete Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant Checkout Page
    participant Stripe
    participant Success Page
    participant OrderCreator
    participant API
    participant Prisma DB
    participant Email Service

    User->>Checkout Page: Select product + quantity
    Checkout Page->>Stripe: Create checkout session
    Stripe-->>Checkout Page: Session URL
    Checkout Page->>User: Redirect to Stripe
    
    User->>Stripe: Complete payment
    Stripe->>Stripe: Process payment
    Stripe-->>User: Redirect to success page
    
    User->>Success Page: Arrive at /payment/success?session_id=xxx
    Success Page->>Success Page: Check if order_id in URL
    alt No order_id (needs creation)
        Success Page->>OrderCreator: Render OrderCreator
        OrderCreator->>API: POST /api/customer/orders/create
        API->>API: Validate totalAmount
        API->>Prisma DB: Check for duplicate (stripeSessionId)
        
        alt Duplicate found
            Prisma DB-->>API: Existing order
            API-->>OrderCreator: Return existing order
        else New order
            Prisma DB-->>API: No duplicate
            API->>Prisma DB: Create order
            Prisma DB-->>API: New order created
            API->>Email Service: Send confirmation email (async)
            Email Service-->>User: Order confirmation email
            API-->>OrderCreator: Order created (with orderId)
        end
        
        OrderCreator->>Success Page: Redirect with order_id
    end
    
    Success Page->>Success Page: Render OrderSuccess component
    Success Page-->>User: Show success message + order details
```

---

## OrderCreator Component

### Purpose

The `OrderCreator` component is responsible for creating an Order record in Prisma after a successful Stripe checkout. It runs on the success page **only** when:
- Payment type is `order` (one-time purchase)
- `session_id` is present in URL
- `order_id` is **not** present in URL

**Location:** `project/features/payments/components/success/order-creator.tsx`

### Key Features

```typescript
/**
 * OrderCreator Component - Creates Orders for ONE-TIME PURCHASES only
 * 
 * DO NOT use this component for subscriptions:
 *   - Subscriptions are handled by Firebase Stripe Extension → stored in Firestore
 *   - Subscription checkout: /api/subscriptions/checkout
 *   - Subscription success page: Uses SubscriptionSuccess component (NOT OrderCreator)
 */

"use client";

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/components/firebase-provider';
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';

interface OrderCreatorProps {
  sessionId: string;
}

export function OrderCreator({ sessionId }: OrderCreatorProps) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(true);
  const orderCreationAttempted = useRef(false);
  const { authenticatedFetch } = useAuthenticatedFetch();

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/sign-in');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    // Don't start order creation until auth is ready and we have a user
    if (!user) return;
    
    // Prevent multiple order creation attempts
    if (orderCreationAttempted.current) return;
    orderCreationAttempted.current = true;

    const createOrder = async () => {
      try {
        // Create order
        const orderRes = await authenticatedFetch("/api/customer/orders/create", {
          method: "POST",
          body: JSON.stringify({
            status: "completed",
            stripeSessionId: sessionId,
          }),
        });

        if (!orderRes.ok) {
          throw new Error(`Order creation failed with status ${orderRes.status}`);
        }

        const orderResult = await orderRes.json();
        const orderId = orderResult.order?.id;

        if (!orderId) {
          throw new Error("No order ID returned from API");
        }

        // Redirect to the same page but with order_id parameter
        router.replace(`/payment/success?session_id=${sessionId}&order_id=${orderId}`);

      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to create order");
        setIsCreating(false);
      }
    };

    createOrder();
  }, [sessionId, user, router, authenticatedFetch]);

  // Render loading state
  return (
    <Card>
      <CardContent className="p-12 text-center">
        {isCreating ? (
          <>
            <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4" />
            <p>Creating your order...</p>
          </>
        ) : error ? (
          <>
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <p className="text-destructive">{error}</p>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
```

### Usage on Success Page

**Location:** `project/app/(customer)/(main)/payment/success/page.tsx`

```typescript
export default function PaymentSuccessPage({ searchParams }: { searchParams: any }) {
  const sessionId = searchParams.session_id;
  const orderId = searchParams.order_id;
  const paymentType = searchParams.type || 'order'; // 'subscription' or 'order'

  // Show OrderCreator for one-time orders if we don't have an order_id yet
  const needsOrderCreation = paymentType === 'order' && sessionId && !orderId;

  return (
    <div>
      {/* Order Creator for one-time purchases */}
      {needsOrderCreation && <OrderCreator sessionId={sessionId} />}

      {/* Render appropriate success component only when not creating order */}
      {!needsOrderCreation && (
        <>
          {paymentType === 'subscription' ? (
            <SubscriptionSuccess sessionId={sessionId} />
          ) : (
            <OrderSuccess sessionId={sessionId} orderId={orderId} />
          )}
        </>
      )}
    </div>
  );
}
```

---

## Order APIs

### POST /api/customer/orders/create

**Location:** `project/app/api/customer/orders/create/route.ts`

**Purpose:** Creates a new order for one-time purchases

```typescript
/**
 * POST /api/customer/orders/create
 * Creates a new order for ONE-TIME PURCHASES only.
 *
 * DO NOT use this for subscriptions:
 *   - Subscriptions use: /api/subscriptions/checkout
 *   - Subscriptions are stored in Firestore (not Prisma)
 */
async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await request.json();
    const { totalAmount, status, stripeSessionId, skipPayment } = body;

    // Validate currency amount
    validateCurrencyAmount(totalAmount, 'Order total amount');

    // Sanitize financial data
    const sanitizedData = sanitizeFinancialData({ totalAmount });
    const finalTotalAmount = sanitizedData.totalAmount;

    // Check for duplicate order if stripeSessionId is provided
    if (stripeSessionId) {
      const existingOrder = await prisma.order.findFirst({
        where: {
          stripeSessionId: stripeSessionId,
          userId: authResult.user.id,
          isDeleted: false,
        },
      });

      if (existingOrder) {
        // Return existing order (idempotency)
        return NextResponse.json({ order: existingOrder });
      }
    }

    // Create order
    const order = await prisma.order.create({
      data: {
        userId: authResult.user.id,
        totalAmount: finalTotalAmount,
        status,
        stripeSessionId,
        skipPayment: skipPayment ?? false,
        // orderType defaults to "one_time" in schema
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Send order confirmation email (async, non-blocking)
    if (!order.skipPayment) {
      sendOrderConfirmationEmailAsync(order, authResult.user.id);
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    );
  }
}
```

### GET /api/customer/orders/:orderId

**Purpose:** Get order details for authenticated user

```typescript
async function getHandler(request: NextRequest, { params }: { params: { orderId: string } }) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const order = await prisma.order.findFirst({
    where: {
      id: params.orderId,
      userId: authResult.user.id,
      isDeleted: false,
    },
    include: {
      user: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  return NextResponse.json({ order });
}
```

---

## Admin Order Management

### Admin Orders List

**Location:** `project/features/admin/components/orders/orders-list.tsx`

Admins can:
- View all orders (not deleted)
- Search by customer name, email, or order ID
- Filter by status
- Sort by date, amount, or status
- View order details
- Soft delete orders

### Admin Order APIs

```typescript
// GET /api/admin/orders - List all orders
// PUT /api/admin/orders/:orderId - Update order
// DELETE /api/admin/orders/:orderId - Soft delete order
```

---

## Best Practices

### 1. Never Use Orders for Subscriptions

```typescript
// ✅ CORRECT: Subscriptions in Firestore
const subscription = await db.collection('customers')
  .doc(userId)
  .collection('subscriptions')
  .doc(subscriptionId)
  .get();

// ❌ WRONG: Don't create orders for subscriptions
await prisma.order.create({
  data: {
    userId,
    orderType: 'subscription', // NO! Subscriptions go in Firestore
  },
});
```

### 2. Always Check for Duplicates

```typescript
// ✅ CORRECT: Check stripeSessionId before creating
const existing = await prisma.order.findFirst({
  where: {
    stripeSessionId: sessionId,
    userId: userId,
    isDeleted: false,
  },
});

if (existing) {
  return existing; // Idempotency
}

// Create new order...
```

### 3. Validate Financial Data

```typescript
// ✅ CORRECT: Validate and sanitize
validateCurrencyAmount(totalAmount, 'Order total');
const sanitized = sanitizeFinancialData({ totalAmount });

// ❌ WRONG: Trust client data directly
await prisma.order.create({
  data: {
    totalAmount: req.body.totalAmount, // Could be manipulated
  },
});
```

### 4. Use Soft Deletes

```typescript
// ✅ CORRECT: Soft delete for audit trail
await prisma.order.update({
  where: { id: orderId },
  data: {
    isDeleted: true,
    deletedAt: new Date(),
    deletedBy: adminId,
  },
});

// ❌ WRONG: Hard delete loses data
await prisma.order.delete({
  where: { id: orderId },
});
```

### 5. Send Emails Asynchronously

```typescript
// ✅ CORRECT: Non-blocking email send
sendOrderConfirmationEmailAsync(order, userId);
return NextResponse.json({ order });

// ❌ WRONG: Block response for email
await sendOrderConfirmationEmail(order, userId);
return NextResponse.json({ order }); // User waits for email
```

---

## Related Documentation

- [Payment Flows](./payment-flows.md)
- [Subscription Architecture](./subscription-architecture.md)
- [Admin Dashboard](./admin-dashboard.md)
- [Data Models](./data-models.md)

---

*Last Updated: December 2025*

