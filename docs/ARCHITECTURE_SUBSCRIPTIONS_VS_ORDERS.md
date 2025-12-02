# Architecture: Subscriptions vs Orders - Clean Separation

## Overview

This document explains the clean separation between **Subscriptions** and **Orders** in the CalcPro application. This architecture prevents duplication, eliminates sync issues, and maintains clear responsibilities.

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    SYSTEM SEPARATION                          │
└─────────────────────────────────────────────────────────────┘

SUBSCRIPTIONS (Firestore):
  └─ Managed by Firebase Stripe Extension
  └─ Automatic sync from Stripe
  └─ Custom claims for access control
  └─ NO Prisma Orders created

ORDERS (Prisma):
  └─ Manual creation via API
  └─ One-time purchases only
  └─ NO Firestore subscriptions created
```

## Sequence Diagrams

### 1. Subscription Checkout Flow (Complete)

This diagram shows the complete flow when a user subscribes to a plan:

```mermaid
sequenceDiagram
    participant User
    participant Frontend as Frontend<br/>(Checkout Page)
    participant API as Next.js API<br/>(/api/subscriptions/checkout)
    participant Firebase as Firebase Admin SDK
    participant Firestore as Firestore<br/>(checkout_sessions)
    participant Extension as Firebase<br/>Stripe Extension
    participant Stripe as Stripe API
    participant Auth as Firebase Auth<br/>(Custom Claims)

    User->>Frontend: Clicks "Subscribe" (tier: pro)
    Frontend->>StripeCheckout: createSubscriptionCheckout (client-side Firestore + onSnapshot)

    Note over API: requireAuth() validates user (Deprecated)
    API->>API: Validate tier & get priceId (Deprecated)

    API->>Firebase: getFirestore() (Deprecated)
    API->>Firestore: Create document:<br/>customers/{uid}/checkout_sessions/{sessionId} (Deprecated)
    Note over Firestore: Document contains:<br/>- price: priceId<br/>- mode: "subscription"<br/>- metadata: { tier, userId }

    StripeCheckout->>Firestore: Create checkout_session doc
    StripeCheckout->>Firestore: Listen for URL with onSnapshot (real-time)

    Extension->>Firestore: Detects new checkout_session doc
    Extension->>Stripe: Create Checkout Session<br/>(subscription mode)
    Stripe-->>Extension: Returns checkout URL
    Extension->>Firestore: Update doc with URL

    Firestore-->>StripeCheckout: URL is ready
    StripeCheckout->>Frontend: Redirect to Stripe Checkout

    User->>Stripe: Completes payment
    Stripe->>Extension: Webhook: checkout.session.completed

    Extension->>Stripe: Create/Update Subscription
    Stripe-->>Extension: Subscription created

    Extension->>Firestore: Create subscription doc:<br/>customers/{uid}/subscriptions/{subId}
    Note over Firestore: Subscription contains:<br/>- status: "active"<br/>- price: priceId<br/>- metadata: { tier }

    Extension->>Auth: Set custom claim:<br/>stripeRole = "pro"

    Stripe->>User: Redirect to success URL:<br/>/payment/success?type=subscription&session_id=...

    User->>Frontend: Views success page
    Note over Frontend: NO Order created<br/>Subscription in Firestore only

    rect rgb(200, 255, 200)
        Note over Firestore,Auth: ✅ Subscription created in Firestore<br/>✅ Custom claims set<br/>❌ NO Order in Prisma
    end
```

### 2. Subscription Portal Access Flow

This diagram shows how users access the Stripe Customer Portal to manage subscriptions:

```mermaid
sequenceDiagram
    participant User
    participant Frontend as Frontend<br/>(Account Page)
    participant API as Next.js API<br/>(/api/subscriptions/portal-link)
    participant Firebase as Firebase Admin SDK
    participant Extension as Firebase<br/>Stripe Extension<br/>(Callable Function)
    participant Stripe as Stripe API

    User->>Frontend: Clicks "Manage Subscription"
    Frontend->>API: POST /api/subscriptions/portal-link

    Note over API: requireAuth() validates user
    API->>Firebase: Get ID token from request
    API->>Extension: HTTP POST to callable function:<br/>createPortalLink<br/>Authorization: Bearer {idToken}

    Extension->>Firebase: Verify ID token
    Extension->>Stripe: Create portal session<br/>(customer_id from Firestore)
    Stripe-->>Extension: Returns portal URL

    Extension-->>API: { url: "https://billing.stripe.com/..." }
    API-->>Frontend: { url: "https://billing.stripe.com/..." }

    Frontend->>User: Redirect to Stripe Portal

    User->>Stripe: Manages subscription<br/>(cancel, update payment, etc.)

    Stripe->>Extension: Webhook: subscription.updated
    Extension->>Firestore: Update subscription doc
    Extension->>Firebase: Update custom claims if needed

    Note over Extension,Firestore: Changes sync automatically<br/>via Firebase Extension
```

### 3. One-Time Order Creation Flow

This diagram shows the complete flow when a user makes a one-time purchase:

```mermaid
sequenceDiagram
    participant User
    participant Frontend as Frontend<br/>(Product Page)
    participant Stripe as Stripe Checkout<br/>(One-time mode)
    participant SuccessPage as Payment Success Page<br/>(with OrderCreator)
    participant API as Next.js API<br/>(/api/customer/orders/create)
    participant Prisma as Prisma<br/>(PostgreSQL)
    participant Email as Email Service<br/>(Resend)

    User->>Frontend: Clicks "Buy Now" (one-time product)
    Frontend->>Stripe: Create Checkout Session<br/>(mode: "payment")

    Stripe->>User: Redirect to Stripe Checkout
    User->>Stripe: Completes payment

    Stripe->>User: Redirect to:<br/>/payment/success?session_id=...

    User->>SuccessPage: Views success page
    SuccessPage->>SuccessPage: OrderCreator component mounts

    SuccessPage->>API: POST /api/customer/orders/create<br/>{ stripeSessionId, status: "completed" }

    Note over API: requireAuth() validates user
    API->>API: Validate & sanitize data

    API->>Prisma: Check for existing order<br/>(by stripeSessionId)
    Prisma-->>API: No existing order found

    API->>Prisma: Create Order:<br/>{ userId, totalAmount, stripeSessionId, orderType: "one_time" }
    Prisma-->>API: Order created

    API->>Email: Send order confirmation email<br/>(async, non-blocking)
    Email-->>User: Order confirmation email

    API-->>SuccessPage: { order: { id, ... } }
    SuccessPage->>User: Display success message

    rect rgb(200, 255, 200)
        Note over Prisma: ✅ Order created in Prisma<br/>❌ NO subscription in Firestore
    end
```

### 4. Admin Viewing Subscriptions Flow

This diagram shows how admins view subscriptions from Firestore:

```mermaid
sequenceDiagram
    participant Admin
    participant Frontend as Admin Panel<br/>(/admin/subscriptions)
    participant API as Next.js API<br/>(/api/admin/subscriptions)
    participant Firebase as Firebase Admin SDK
    participant Firestore as Firestore
    participant Prisma as Prisma<br/>(for user lookup)

    Admin->>Frontend: Navigates to /admin/subscriptions
    Frontend->>API: GET /api/admin/subscriptions<br/>?status=active&tier=pro

    Note over API: requireAdmin() validates admin
    API->>Firebase: getFirestore()

    API->>Firestore: Query: customers collection
    Firestore-->>API: All customer documents

    loop For each customer
        API->>Firestore: Query: customers/{uid}/subscriptions
        Firestore-->>API: Subscription documents
    end

    API->>Prisma: Lookup user details<br/>(name, email) by firebaseUid
    Prisma-->>API: User data

    API->>API: Filter & paginate subscriptions<br/>(by status, tier, search)
    API->>API: Format response with user data

    API-->>Frontend: { subscriptions: [...], pagination: {...} }
    Frontend->>Admin: Display subscription list

    rect rgb(200, 255, 200)
        Note over Firestore: ✅ Queries Firestore only<br/>❌ Does NOT query Prisma Orders
    end
```

### 5. Admin Viewing Orders Flow

This diagram shows how admins view one-time orders from Prisma:

```mermaid
sequenceDiagram
    participant Admin
    participant Frontend as Admin Panel<br/>(/admin/orders)
    participant API as Next.js API<br/>(/api/admin/orders)
    participant Prisma as Prisma<br/>(PostgreSQL)
    participant Firestore as Firestore

    Admin->>Frontend: Navigates to /admin/orders
    Frontend->>API: GET /api/admin/orders<br/>?page=1&limit=50&status=completed

    Note over API: requireAdmin() validates admin
    API->>Prisma: Build where clause<br/>(filters, search)

    API->>Prisma: Count total orders<br/>(for pagination)
    Prisma-->>API: Total count

    API->>Prisma: Query orders with pagination:<br/>findMany({ where, skip, take, include: { user } })
    Prisma-->>API: Orders with user data

    API->>API: Format response

    API-->>Frontend: { orders: [...], pagination: {...} }
    Frontend->>Admin: Display order list

    rect rgb(200, 255, 200)
        Note over Prisma: ✅ Queries Prisma only<br/>❌ Does NOT query Firestore subscriptions
    end
```

### 6. Subscription Lifecycle Events (Webhooks)

This diagram shows how Firebase Extension handles Stripe webhooks:

```mermaid
sequenceDiagram
    participant Stripe as Stripe
    participant Extension as Firebase<br/>Stripe Extension
    participant Firestore as Firestore
    participant Auth as Firebase Auth

    Stripe->>Extension: Webhook: subscription.created
    Extension->>Firestore: Create subscription doc
    Extension->>Auth: Set custom claim: stripeRole

    Stripe->>Extension: Webhook: subscription.updated
    Extension->>Firestore: Update subscription doc
    Extension->>Auth: Update custom claim if tier changed

    Stripe->>Extension: Webhook: subscription.deleted
    Extension->>Firestore: Update status: "canceled"
    Extension->>Auth: Remove custom claim: stripeRole

    Stripe->>Extension: Webhook: invoice.payment_succeeded
    Extension->>Firestore: Update subscription metadata

    Stripe->>Extension: Webhook: invoice.payment_failed
    Extension->>Firestore: Update status: "past_due"

    Note over Extension,Firestore: All events sync automatically<br/>No manual intervention needed
```

### 7. Client-Side Subscription Status Check

This diagram shows how the frontend checks subscription status:

```mermaid
sequenceDiagram
    participant Component as React Component
    participant Hook as useSubscription Hook
    participant Auth as Firebase Auth<br/>(Custom Claims)
    participant Firestore as Firestore<br/>(Real-time listener)

    Component->>Hook: useSubscription()
    Hook->>Auth: Get current user token
    Auth-->>Hook: Token with custom claims:<br/>{ stripeRole: "pro" }

    Hook->>Hook: Extract stripeRole from claims

    opt Real-time subscription status
        Hook->>Firestore: Listen to:<br/>customers/{uid}/subscriptions
        Firestore-->>Hook: Real-time updates
        Hook->>Hook: Update subscription state
    end

    Hook-->>Component: { role, hasProAccess, isLoading }

    Component->>Component: Render based on access level

    Note over Hook,Auth: Uses custom claims for instant access<br/>Firestore listener for real-time updates
```

## Subscriptions (Firestore)

### Purpose

- Track **recurring billing** and subscription lifecycle
- Manage subscription status (active, trialing, canceled, etc.)
- Control feature access via Firebase Auth custom claims
- Handle subscription upgrades/downgrades

### Storage

- **Database**: Firestore (managed by Firebase Stripe Extension)
- **Location**: `customers/{uid}/subscriptions/{subscriptionId}`
- **Sync**: Automatic via Firebase Stripe Extension webhooks

### When Created

- Automatically by Firebase Stripe Extension when subscription checkout completes
- No manual creation needed

### Admin View

- **Route**: `/admin/subscriptions`
- **API**: `/api/admin/subscriptions`
- **Queries**: Firestore directly

### Key Files

- `app/api/subscriptions/checkout/route.ts` - Creates checkout session
- `app/api/subscriptions/portal-link/route.ts` - Customer portal access
- `app/api/admin/subscriptions/route.ts` - Admin subscription list
- `app/api/admin/subscriptions/analytics/route.ts` - Subscription analytics
- `features/subscriptions/hooks/use-subscription.ts` - Client-side hook

## Orders (Prisma/PostgreSQL)

### Purpose

- Track **one-time purchases** only
- Record payment transactions for non-recurring products/services
- Provide order history for one-time purchases
- Support order management and reporting

### Storage

- **Database**: PostgreSQL via Prisma
- **Model**: `Order` in `schema.prisma`
- **Sync**: Manual creation via API routes

### When Created

- When a one-time payment succeeds
- Via `/api/customer/orders/create` endpoint
- Using `OrderCreator` component on payment success page

### Admin View

- **Route**: `/admin/orders`
- **API**: `/api/admin/orders`
- **Queries**: Prisma database

### Key Files

- `app/api/customer/orders/create/route.ts` - Creates one-time orders
- `app/api/customer/orders/route.ts` - Customer order list
- `app/api/admin/orders/route.ts` - Admin order management
- `app/(customer)/(main)/payment/success/_components/order-creator.tsx` - Order creation component

## Separation Rules

### ✅ DO

**For Subscriptions:**

- Use `createSubscriptionCheckout` (client-side Firestore + onSnapshot) for subscription checkout
- `/api/subscriptions/checkout` is deprecated and only for fallback/legacy support
- Query Firestore for subscription data
- Use `useSubscription` hook for client-side subscription status
- View subscriptions at `/admin/subscriptions`

**For One-Time Orders:**

- Use `/api/customer/orders/create` to create orders
- Query Prisma for order data
- Use `OrderCreator` component for one-time purchase success pages
- View orders at `/admin/orders`

### ❌ DON'T

**For Subscriptions:**

- ❌ Do NOT create Orders in Prisma for subscriptions
- ❌ Do NOT query Prisma for subscription data
- ❌ Do NOT use OrderCreator component for subscription payments

**For One-Time Orders:**

- ❌ Do NOT create subscriptions in Firestore for one-time purchases
- ❌ Do NOT query Firestore for order data
- ❌ Do NOT use subscription checkout for one-time payments

## Database Schema

### Order Model (Prisma)

```prisma
model Order {
  // ... fields ...
  orderType String @default("one_time") // "one_time" only
  // Subscriptions are NOT stored here - they're in Firestore
}
```

**Note**: The `orderType` field exists but should only be `"one_time"`. Subscriptions are never stored as Orders.

### Subscription Data (Firestore)

```
customers/{uid}/subscriptions/{subscriptionId}
  - id: string
  - status: "active" | "trialing" | "canceled" | etc.
  - price: string (Stripe Price ID)
  - metadata: { tier: "basic" | "pro" | "enterprise" }
  - ... (managed by Firebase Extension)
```

## Code Examples

### Creating a Subscription (Correct)

```typescript
// ✅ CORRECT: Client-side Firestore + onSnapshot
import { createSubscriptionCheckout } from "@/features/payments/services/stripe-checkout";

const result = await createSubscriptionCheckout(user.uid, priceId);
if (result.url) {
  window.location.href = result.url;
} else {
  // handle error
}
// Firebase Extension handles subscription creation
// NO Order created in Prisma
```

### Creating a One-Time Order (Correct)

```typescript
// ✅ CORRECT: Creates Order in Prisma
const response = await fetch("/api/customer/orders/create", {
  method: "POST",
  body: JSON.stringify({
    totalAmount: 99.99,
    stripeSessionId: sessionId,
    status: "completed",
  }),
});
// Order created in Prisma
// NO subscription created
```

### ❌ Wrong: Creating Order for Subscription

```typescript
// ❌ WRONG: Don't do this for subscriptions
// Subscriptions are handled by Firebase Extension
// No Order needed in Prisma
```

## Benefits of This Architecture

1. **No Duplication**: Each payment type has a single source of truth
2. **No Sync Issues**: No need to sync between Firestore and Prisma
3. **Clear Responsibilities**: Each system has a well-defined purpose
4. **Easier Maintenance**: Changes to one system don't affect the other
5. **Scalability**: Each system can scale independently

## Migration Notes

If you previously had `orderType: "subscription"` Orders:

- Those Orders can remain in the database for historical records
- Going forward, subscriptions are ONLY in Firestore
- Consider archiving old subscription Orders if needed

## System Comparison Table

| Aspect                | Subscriptions (Firestore)                  | Orders (Prisma)                        |
| --------------------- | ------------------------------------------ | -------------------------------------- |
| **Purpose**           | Recurring billing, access control          | One-time purchases, order history      |
| **Database**          | Firestore (NoSQL)                          | PostgreSQL (via Prisma)                |
| **Creation**          | Automatic (Firebase Extension)             | Manual (API route)                     |
| **Storage Path**      | `customers/{uid}/subscriptions/{subId}`    | `order` table                          |
| **Checkout Route**    | `/api/subscriptions/checkout`              | Direct Stripe Checkout (one-time mode) |
| **Success Handler**   | Payment success page (no OrderCreator)     | OrderCreator component                 |
| **Admin View**        | `/admin/subscriptions`                     | `/admin/orders`                        |
| **Admin API**         | `/api/admin/subscriptions`                 | `/api/admin/orders`                    |
| **Sync Method**       | Automatic (Firebase Extension webhooks)    | Manual (API calls)                     |
| **Access Control**    | Firebase Auth custom claims (`stripeRole`) | N/A (one-time purchase)                |
| **Real-time Updates** | Yes (Firestore listeners)                  | No (polling required)                  |
| **Webhook Handling**  | Firebase Extension handles all             | Manual handling if needed              |
| **Customer Portal**   | `/api/subscriptions/portal-link`           | N/A                                    |
| **Lifecycle Events**  | Automatic sync from Stripe                 | Manual tracking                        |
| **Use Case**          | SaaS subscriptions, recurring billing      | One-time products, services            |

## Key Architectural Decisions

### Why Separate Systems?

1. **Different Data Models**

   - Subscriptions: Recurring, lifecycle events, webhooks
   - Orders: One-time, simple transaction records

2. **Different Access Patterns**

   - Subscriptions: Real-time status checks, custom claims
   - Orders: Historical records, reporting

3. **Different Sync Requirements**

   - Subscriptions: Automatic via Firebase Extension
   - Orders: Manual creation, no sync needed

4. **Different Admin Needs**
   - Subscriptions: MRR, churn, tier distribution
   - Orders: Revenue, order history, customer purchases

## Data Flow Summary

### Subscription Flow

```
User → Checkout API → Firestore (checkout_session)
  → Firebase Extension → Stripe → Webhook
  → Firestore (subscription) → Custom Claims
```

### Order Flow

```
User → Stripe Checkout → Success Page → OrderCreator
  → Order API → Prisma → Email Confirmation
```

## Questions?

- **Where are subscriptions?** → Firestore (`/admin/subscriptions`)
- **Where are orders?** → Prisma (`/admin/orders`)
- **How do I create a subscription?** → `/api/subscriptions/checkout`
- **How do I create an order?** → `/api/customer/orders/create`
- **Can I see both in one place?** → No, they're separate by design (different purposes)
- **Do subscriptions create orders?** → No, subscriptions are only in Firestore
- **Do orders create subscriptions?** → No, orders are only in Prisma
- **How do I check subscription status?** → Use `useSubscription` hook (reads custom claims)
- **How do I check order history?** → Query `/api/customer/orders` (reads Prisma)
