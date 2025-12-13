# Payment Flows - Domain Architecture

## Overview

CalcPro implements two distinct payment flows: **Subscription Checkout** (recurring billing via Firebase Stripe Extension) and **Order Checkout** (one-time purchases via direct Stripe integration). Both flows use Stripe Checkout but store data in different systems to maintain clean separation of concerns.

**Key Distinction:**
- **Subscriptions → Firestore** (Firebase Stripe Extension handles everything)
- **Orders → Prisma/PostgreSQL** (Manual order creation after payment)

---

## Table of Contents

1. [Payment Flow Overview](#payment-flow-overview)
2. [Subscription Checkout Flow](#subscription-checkout-flow)
3. [Order Checkout Flow](#order-checkout-flow)
4. [Success Page Logic](#success-page-logic)
5. [Checkout Page Implementation](#checkout-page-implementation)
6. [Best Practices](#best-practices)

---

## Payment Flow Overview

### Two Distinct Flows

```
┌────────────────────────────────┐     ┌──────────────────────────────┐
│   SUBSCRIPTION FLOW            │     │   ORDER FLOW                 │
├────────────────────────────────┤     ├──────────────────────────────┤
│ 1. Select tier (Basic/Pro/Ent) │     │ 1. Select product + quantity │
│ 2. Client-side Firestore write │     │ 2. Direct Stripe API call    │
│ 3. Firebase Extension → Stripe │     │ 3. Stripe checkout session   │
│ 4. User completes payment      │     │ 4. User completes payment    │
│ 5. Extension creates sub in FS │     │ 5. OrderCreator creates DB   │
│ 6. Extension sets custom claims│     │ 6. Email confirmation sent   │
│ 7. Success page (no DB write)  │     │ 7. Success page with order   │
└────────────────────────────────┘     └──────────────────────────────┘
```

###Key Files

**Subscription Flow:**
- Checkout: `features/payments/components/checkout/subscription-checkout.tsx`
- Success: `features/payments/components/success/subscription-success.tsx`
- Service: `features/payments/services/stripe-checkout.ts`

**Order Flow:**
- Checkout: `features/payments/components/checkout/order-checkout.tsx`
- Creator: `features/payments/components/success/order-creator.tsx`
- Success: `features/payments/components/success/order-success.tsx`
- API: `app/api/customer/orders/create/route.ts`

---

## Subscription Checkout Flow

### Complete Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant Pricing Page
    participant Checkout Page
    participant Firestore
    participant Firebase Extension
    participant Stripe
    participant Success Page
    participant Firebase Auth

    User->>Pricing Page: Select Pro plan (Monthly)
    Pricing Page->>Checkout Page: Navigate to /checkout?tier=pro&billing=monthly
    
    Checkout Page->>Checkout Page: Verify user authenticated
    Checkout Page->>User: Show subscription summary
    
    User->>Checkout Page: Click "Subscribe"
    Checkout Page->>Firestore: Create document in customers/{uid}/checkout_sessions
    Note right of Firestore: { mode: 'subscription', price: 'price_xxx', success_url, cancel_url }
    
    Firebase Extension->>Firestore: Listen for new checkout_sessions
    Firebase Extension->>Stripe: Create Checkout Session
    Stripe-->>Firebase Extension: Session URL
    Firebase Extension->>Firestore: Write URL to document
    
    Firestore-->>Checkout Page: onSnapshot() receives URL
    Checkout Page->>User: Redirect to Stripe Checkout
    
    User->>Stripe: Enter payment details
    User->>Stripe: Complete payment
    
    Stripe->>Firebase Extension: Webhook: checkout.session.completed
    Firebase Extension->>Firestore: Create subscription doc
    Firebase Extension->>Firebase Auth: Set custom claim: stripeRole='pro'
    
    Stripe-->>User: Redirect to success_url
    User->>Success Page: Arrive at /payment/success?type=subscription&session_id=xxx
    
    Success Page->>Firebase Auth: Force token refresh
    Firebase Auth-->>Success Page: New token with stripeRole='pro'
    Success Page-->>User: Show SubscriptionSuccess component
```

### Client-Side Implementation

**Location:** `features/payments/services/stripe-checkout.ts`

```typescript
import { collection, addDoc, onSnapshot } from "firebase/firestore";
import { db } from "@/shared/services/firebase/config";

/**
 * Creates a subscription checkout session using Firebase Extension
 */
export async function createSubscriptionCheckout(
  userId: string,
  priceId: string,
  options: Partial<CheckoutSessionData> = {}
): Promise<CheckoutResult> {
  // Firebase Extension expects 'price' field, not 'price_id'
  const sessionData: any = {
    mode: "subscription",
    price: priceId, // Firebase Extension expects 'price', not 'price_id'
    success_url: `${window.location.origin}/payment/success?type=subscription&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${window.location.origin}/payment/cancel`,
    automatic_tax: false,
    allow_promotion_codes: true,
    ...options,
  };

  return createCheckoutSession(userId, sessionData);
}

function createCheckoutSession(
  userId: string,
  sessionData: CheckoutSessionData,
  timeoutMs: number = 30000
): Promise<CheckoutResult> {
  return new Promise((resolve) => {
    let resolved = false;

    const resolveOnce = (result: CheckoutResult) => {
      if (!resolved) {
        resolved = true;
        resolve(result);
      }
    };

    // Create checkout session document in Firestore
    addDoc(
      collection(db, 'customers', userId, 'checkout_sessions'),
      sessionData
    )
      .then((docRef) => {
        // Listen for Extension to populate the checkout URL
        const unsubscribe = onSnapshot(docRef, (snap) => {
          const data = snap.data();

          if (data?.error) {
            unsubscribe();
            resolveOnce({ error: new Error(data.error.message) });
            return;
          }

          if (data?.url) {
            unsubscribe();
            resolveOnce({ url: data.url });
          }
        });

        // Timeout handling
        setTimeout(() => {
          unsubscribe();
          resolveOnce({
            error: new Error('Payment setup is taking too long. Please try again.'),
          });
        }, timeoutMs);
      })
      .catch((error) => {
        resolveOnce({ error });
      });
  });
}
```

### What Happens After Payment?

1. **Stripe sends webhook** to Firebase Extension
2. **Extension creates subscription** in Firestore: `customers/{uid}/subscriptions/{subscriptionId}`
3. **Extension sets custom claim** on Firebase Auth: `stripeRole: 'pro'`
4. **User redirected** to success page
5. **Success page forces token refresh** to get new `stripeRole`
6. **User immediately** has access to Pro features

**No manual database writes needed!** Firebase Extension handles everything automatically.

---

## Order Checkout Flow

### Complete Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant Checkout Page
    participant Stripe API
    participant Stripe Hosted
    participant Success Page
    participant OrderCreator
    participant API
    participant Prisma
    participant Email Service

    User->>Checkout Page: Navigate to /checkout?product=abc&quantity=2
    Checkout Page->>Checkout Page: Verify user authenticated
    Checkout Page->>User: Show order summary ($50 × 2 = $100)
    
    User->>Checkout Page: Click "Checkout"
    Checkout Page->>Stripe API: POST /api/checkout-sessions (line_items, mode: 'payment')
    Stripe API-->>Checkout Page: Session URL
    Checkout Page->>User: Redirect to Stripe Checkout
    
    User->>Stripe Hosted: Enter payment details
    User->>Stripe Hosted: Complete payment ($100 paid)
    
    Stripe Hosted-->>User: Redirect to success_url?session_id=xxx
    User->>Success Page: Arrive at /payment/success?session_id=xxx
    
    Success Page->>Success Page: Check if order_id in URL
    Success Page->>Success Page: No order_id → needsOrderCreation = true
    Success Page->>OrderCreator: Render OrderCreator component
    
    OrderCreator->>API: POST /api/customer/orders/create
    Note right of API: { totalAmount: 100, stripeSessionId: 'xxx', status: 'completed' }
    
    API->>API: Validate totalAmount
    API->>Prisma: Check for duplicate (stripeSessionId)
    
    alt Duplicate found
        Prisma-->>API: Existing order
        API-->>OrderCreator: Return existing (idempotency)
    else New order
        Prisma-->>API: No duplicate
        API->>Prisma: INSERT order
        Prisma-->>API: order.id = 'order_123'
        API->>Email Service: Send confirmation (async)
        API-->>OrderCreator: { order: { id: 'order_123', ... } }
    end
    
    OrderCreator->>Success Page: Redirect to /payment/success?session_id=xxx&order_id=order_123
    Success Page->>Success Page: order_id present → Render OrderSuccess
    Success Page-->>User: Show success message
```

### Order Checkout Component

**Location:** `features/payments/components/checkout/order-checkout.tsx`

```typescript
"use client";

import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { loadStripe } from '@stripe/stripe-js';

interface OrderItem {
  name: string;
  description: string;
  price: number; // in dollars
  quantity: number;
}

export function OrderCheckout({ items }: { items: OrderItem[] }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);

    try {
      // Calculate total
      const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

      // Create Stripe checkout session
      const stripe = await loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);
      
      const response = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'payment',
          line_items: items.map(item => ({
            price_data: {
              currency: 'usd',
              product_data: {
                name: item.name,
                description: item.description,
              },
              unit_amount: Math.round(item.price * 100), // Convert to cents
            },
            quantity: item.quantity,
          })),
          success_url: `${window.location.origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${window.location.origin}/payment/cancel`,
        }),
      });

      const session = await response.json();

      if (session.error) {
        throw new Error(session.error);
      }

      // Redirect to Stripe Checkout
      const result = await stripe!.redirectToCheckout({
        sessionId: session.id,
      });

      if (result.error) {
        throw new Error(result.error.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
      setLoading(false);
    }
  };

  return (
    <div>
      {error && <Alert variant="destructive">{error}</Alert>}
      
      <Button onClick={handleCheckout} disabled={loading} size="lg">
        {loading ? 'Processing...' : 'Proceed to Payment'}
      </Button>
    </div>
  );
}
```

### Why Two-Step Order Creation?

**Q: Why not create the order before redirecting to Stripe?**

**A:** If we create the order before payment:
- User might abandon checkout → orphaned orders in database
- Stripe checkout might fail → order exists but no payment
- Race conditions between order creation and payment

**Q: Why not use Stripe webhooks like subscriptions?**

**A:** Firebase Extension handles subscription webhooks automatically. For one-time orders, we'd need to:
- Set up webhook endpoint
- Handle webhook authentication
- Deal with webhook delivery issues
- Handle retries and idempotency

Using `OrderCreator` on the success page is simpler and more reliable for one-time purchases.

---

## Success Page Logic

### Unified Success Page

**Location:** `app/(customer)/(main)/payment/success/page.tsx`

```typescript
"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { OrderCreator } from '@/features/payments/components/success/order-creator';
import { SubscriptionSuccess } from '@/features/payments/components/success/subscription-success';
import { OrderSuccess } from '@/features/payments/components/success/order-success';

export default function PaymentSuccessPage() {
  const searchParams = useSearchParams();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [paymentType, setPaymentType] = useState<'subscription' | 'order' | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    const id = searchParams.get('session_id');
    const type = searchParams.get('type');
    const oid = searchParams.get('order_id');
    
    setSessionId(id);
    setPaymentType(type === 'subscription' ? 'subscription' : 'order');
    setOrderId(oid);
  }, [searchParams]);

  // Show OrderCreator for one-time orders if we don't have an order_id yet
  const needsOrderCreation = paymentType === 'order' && sessionId && !orderId;

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="mx-auto max-w-2xl">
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
    </div>
  );
}
```

### Decision Logic

```typescript
// URL Parameters:
// - session_id: Stripe checkout session ID (always present)
// - type: 'subscription' or absent (defaults to 'order')
// - order_id: Present after OrderCreator completes

// Scenarios:

// 1. Subscription success (no order creation needed)
//    URL: /payment/success?type=subscription&session_id=xxx
//    Render: SubscriptionSuccess component

// 2. Order success (order needs creation)
//    URL: /payment/success?session_id=xxx
//    Render: OrderCreator → creates order → redirects with order_id

// 3. Order success (order already created)
//    URL: /payment/success?session_id=xxx&order_id=yyy
//    Render: OrderSuccess component
```

---

## Checkout Page Implementation

### Unified Checkout Page

**Location:** `app/(customer)/(main)/checkout/page.tsx`

```typescript
export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [checkoutType, setCheckoutType] = useState<'subscription' | 'order' | null>(null);

  useEffect(() => {
    if (!user) {
      router.push("/sign-in?redirect=/checkout");
      return;
    }

    // Determine checkout type from URL parameters
    const productIdParam = searchParams.get("product");
    const orderTypeParam = searchParams.get("type");
    const itemParam = searchParams.get("item");
    const priceParam = searchParams.get("price");
    const tierParam = searchParams.get("tier");

    if (productIdParam || orderTypeParam === 'order' || (itemParam && priceParam)) {
      // This is an order checkout
      setCheckoutType('order');
      // ... set order items
    } else if (tierParam) {
      // This is a subscription checkout
      setCheckoutType('subscription');
      // ... set tier and billing cycle
    } else {
      router.push("/pricing");
    }
  }, [searchParams, user, router]);

  return (
    <div>
      {checkoutType === 'subscription' ? (
        <SubscriptionCheckout tier={tier} billingCycle={billingCycle} />
      ) : checkoutType === 'order' ? (
        <OrderCheckout items={orderItems} />
      ) : (
        <Loader2 className="animate-spin" />
      )}
    </div>
  );
}
```

---

## Troubleshooting

### Invalid Stripe Customer ID Error

**Error:** `No such customer: 'cus_xxx'`

**Cause:** The Firebase Stripe Extension is trying to use a Stripe customer ID that doesn't exist in Stripe. This can happen when:
- A customer was deleted from Stripe but the ID remains in Firestore
- The Stripe account was changed/switched
- The customer ID is from a different Stripe account (test vs production)

**Solution:** The application automatically handles this error:

1. **Automatic Fix:** When the error is detected during checkout, the app calls `/api/customer/fix-stripe-customer` to clear the invalid customer ID
2. **Manual Fix:** If automatic fix fails, you can manually call the API endpoint:
   ```typescript
   POST /api/customer/fix-stripe-customer
   ```
   This clears the `stripeId` field in Firestore, allowing the Extension to create a new customer automatically on the next checkout attempt.

**Implementation Details:**

**Location:** `app/api/customer/fix-stripe-customer/route.ts`

```typescript
// Clears invalid stripeId from Firestore
await customerRef.update({
  stripeId: FieldValue.delete(),
});
```

**Error Handling:** `app/(customer)/(main)/checkout/components/subscription-checkout.tsx`

```typescript
// Check if it's an invalid customer ID error
if (
  errorMessage.includes("Payment account error") ||
  errorMessage.includes("No such customer")
) {
  // Try to fix the customer ID automatically
  try {
    await authenticatedFetchJson<{ success: boolean }>(
      "/api/customer/fix-stripe-customer",
      { method: "POST" }
    );
    // If the call didn't throw, treat it as success and retry
    setError(t("checkout_error_fixed_account"));
    setIsProcessing(false);
    // Optionally auto-retry after a short delay
    setTimeout(() => {
      handleCheckout();
    }, 2000);
    return;
  } catch (fixError) {
    // If fix fails, show the original error
    console.error("Failed to fix customer ID:", fixError);
  }
}
```

**Prevention:** The Firebase Stripe Extension should automatically create new customers when needed. Invalid customer IDs typically occur due to:
- Manual Stripe customer deletion
- Stripe account migration
- Test/production environment mismatches

---

## Best Practices

### 1. Never Mix Subscription and Order Logic

```typescript
// ✅ CORRECT: Separate flows
if (type === 'subscription') {
  createSubscriptionCheckout(userId, priceId);
} else {
  createOrderCheckout(items);
}

// ❌ WRONG: Unified flow that creates both
createCheckout({ type, items, priceId });
```

### 2. Always Include Type in Success URL

```typescript
// ✅ CORRECT: Explicit type for subscriptions
success_url: `${origin}/payment/success?type=subscription&session_id={CHECKOUT_SESSION_ID}`

// ✅ CORRECT: No type for orders (defaults to 'order')
success_url: `${origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`

// ❌ WRONG: Ambiguous
success_url: `${origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`
// (for subscriptions - won't trigger OrderCreator but also won't show subscription UI)
```

### 3. Handle Idempotency for Orders

```typescript
// ✅ CORRECT: Check for duplicate before creating
const existing = await prisma.order.findFirst({
  where: { stripeSessionId: sessionId, userId: userId },
});

if (existing) {
  return existing; // Return existing order (idempotency)
}

// Create new order...
```

### 4. Use onSnapshot for Subscription Checkout

```typescript
// ✅ CORRECT: Real-time listener for Firebase Extension
const unsubscribe = onSnapshot(docRef, (snap) => {
  const data = snap.data();
  if (data?.url) {
    window.location.href = data.url;
  }
});

// ❌ WRONG: Polling
setInterval(async () => {
  const doc = await getDoc(docRef);
  if (doc.data()?.url) {
    window.location.href = doc.data().url;
  }
}, 1000);
```

### 5. Validate URL Parameters

```typescript
// ✅ CORRECT: Validate quantity parameter
const parsedQuantity = quantityParam ? parseInt(quantityParam, 10) : NaN;
const quantity = !isNaN(parsedQuantity) && parsedQuantity > 0 ? parsedQuantity : 1;

// ❌ WRONG: Trust parameter directly
const quantity = parseInt(quantityParam) || 1; // Could be NaN if quantityParam is 'abc'
```

---

## Related Documentation

- [Firebase Integration](./firebase-integration.md)
- [Order System](./order-system.md)
- [Subscription Architecture](./subscription-architecture.md)
- [Stripe Integration](./stripe-integration.md)

---

*Last Updated: December 2025*

