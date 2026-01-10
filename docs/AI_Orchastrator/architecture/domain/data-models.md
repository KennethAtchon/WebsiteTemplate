# Data Models - Domain Architecture

## Overview

CalcPro uses **two separate data storage systems** with distinct responsibilities:
- **Prisma/PostgreSQL:** User profiles, one-time orders, calculator usage
- **Firestore:** Subscriptions (managed by Firebase Stripe Extension)

This clean separation prevents data duplication and ensures each system handles what it does best.

---

## Table of Contents

1. [Data Storage Architecture](#data-storage-architecture)
2. [Prisma Models](#prisma-models)
3. [Firestore Collections](#firestore-collections)
4. [Model Relationships](#model-relationships)
5. [Data Flow Patterns](#data-flow-patterns)

---

## Data Storage Architecture

### Storage Separation

```
┌─────────────────────────────────┐     ┌──────────────────────────────┐
│   PRISMA / POSTGRESQL           │     │   FIRESTORE                  │
├─────────────────────────────────┤     ├──────────────────────────────┤
│ ✓ User (profiles)               │     │ ✓ Subscriptions              │
│ ✓ Order (one-time purchases)    │     │ ✓ Checkout Sessions          │
│ ✓ CalculatorUsage               │     │ ✓ Payment Methods            │
│ ✓ ContactMessage                │     │ ✓ Invoices                   │
│                                 │     │                              │
│ ❌ NO Subscriptions             │     │ ❌ NO Orders                 │
│ ❌ NO Recurring Billing         │     │ ❌ NO User Profiles          │
└─────────────────────────────────┘     └──────────────────────────────┘
```

### Why This Separation?

- **Subscriptions in Firestore:** Firebase Stripe Extension automatically syncs with Stripe, sets custom claims, handles webhooks
- **Orders in Prisma:** One-time purchases need relational queries, complex filtering, admin management
- **No Duplication:** Each piece of data lives in exactly one place
- **Clear Responsibility:** No confusion about where to query what

---

## Prisma Models

### User Model

**Purpose:** Store user profiles and authentication references

```prisma
model User {
  id          String   @id @default(uuid())
  firebaseUid String?  @unique @map("firebase_uid")
  name        String
  email       String   @unique
  phone       String?
  address     String?
  notes       String?  // Generic notes field
  timezone    String?  @default("UTC")
  role        String   @default("user") // "user" or "admin"
  isActive    Boolean  @default(true)
  isDeleted   Boolean  @default(false) @map("is_deleted")
  deletedAt   DateTime? @map("deleted_at")
  lastLogin   DateTime?
  
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt
  
  // Relationships
  Orders          Order[]
  CalculatorUsages CalculatorUsage[]

  @@index([firebaseUid])
  @@index([email])
  @@index([role, isActive, isDeleted])
  @@map("user")
}
```

**TypeScript Interface:**

```typescript
interface User {
  id: string;
  firebaseUid: string | null;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  timezone: string | null;
  role: 'user' | 'admin';
  isActive: boolean;
  isDeleted: boolean;
  deletedAt: Date | null;
  lastLogin: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
```

---

### Order Model

**Purpose:** Track one-time purchases ONLY (subscriptions in Firestore)

```prisma
model Order {
  id              String    @id @default(uuid())
  userId          String    @map("user_id")
  user            User      @relation(fields: [userId], references: [id])
  totalAmount     Decimal   @db.Decimal(10, 2) @map("total_amount")
  status          String?   // 'pending', 'confirmed', 'processing', 'completed', 'cancelled'
  stripeSessionId String?   @unique @map("stripe_session_id") // Prevents replay attacks
  skipPayment     Boolean   @default(false) @map("skip_payment") // For manual orders
  
  // IMPORTANT: orderType is ALWAYS "one_time"
  // Subscriptions are NOT tracked here - they're in Firestore
  orderType       String    @default("one_time") @map("order_type")

  // Soft delete
  isDeleted       Boolean   @default(false) @map("is_deleted")
  deletedAt       DateTime? @map("deleted_at")
  deletedBy       String?   @map("deleted_by") // Admin who deleted it

  createdAt       DateTime  @default(now()) @map("created_at")

  @@index([userId, createdAt])
  @@index([isDeleted, status, createdAt])
  @@map("order")
}
```

**TypeScript Interface:**

```typescript
type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'completed' | 'cancelled';

interface Order {
  id: string;
  userId: string;
  totalAmount: number;
  status: OrderStatus | null;
  stripeSessionId: string | null;
  skipPayment: boolean;
  orderType: 'one_time';
  isDeleted: boolean;
  deletedAt: Date | null;
  deletedBy: string | null;
  createdAt: Date;
  
  // Relations
  user?: User;
}
```

---

### CalculatorUsage Model

**Purpose:** Track calculator usage for monthly limits

```prisma
model CalculatorUsage {
  id                String    @id @default(uuid())
  userId            String    @map("user_id")
  user              User      @relation(fields: [userId], references: [id])
  
  calculationType   String    @map("calculation_type") // 'mortgage', 'loan', 'investment', 'retirement'
  inputData         Json      @map("input_data")       // Store calculation inputs
  resultData        Json      @map("result_data")      // Store calculation results
  calculationTime   Int       @map("calculation_time") // milliseconds
  
  createdAt         DateTime  @default(now()) @map("created_at")
  
  @@index([userId, createdAt])
  @@index([userId, calculationType, createdAt])
  @@map("calculator_usage")
}
```

**TypeScript Interface:**

```typescript
type CalculationType = 'mortgage' | 'loan' | 'investment' | 'retirement';

interface CalculatorUsage {
  id: string;
  userId: string;
  calculationType: CalculationType;
  inputData: Record<string, any>;
  resultData: Record<string, any>;
  calculationTime: number; // milliseconds
  createdAt: Date;
  
  // Relations
  user?: User;
}
```

---

### ContactMessage Model

**Purpose:** Store contact form submissions

```prisma
model ContactMessage {
  id        String   @id @default(uuid())
  name      String
  email     String
  phone     String?
  subject   String
  message   String
  createdAt DateTime @default(now()) @map("created_at")
  
  @@map("contact_message")
}
```

**TypeScript Interface:**

```typescript
interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  createdAt: Date;
}
```

---

## Firestore Collections

### Subscriptions Collection Structure

**Path:** `customers/{userId}/subscriptions/{subscriptionId}`

```typescript
interface FirestoreSubscription {
  // Subscription Status
  status: 'active' | 'canceled' | 'past_due' | 'unpaid' | 'trialing';
  role: 'basic' | 'pro' | 'enterprise'; // Used for access control
  
  // Billing Period
  current_period_start: Timestamp;
  current_period_end: Timestamp;
  cancel_at_period_end: boolean;
  canceled_at: Timestamp | null;
  
  // Stripe Details
  stripeLink: string; // Link to Stripe dashboard
  items: Array<{
    price: {
      id: string;
      product: string;
      unit_amount: number; // in cents
      currency: 'usd';
      interval: 'month' | 'year';
      interval_count: number;
    };
    quantity: number;
  }>;
  
  // Metadata
  metadata: {
    userId: string;
    tier: string;
    billingCycle: string;
  };
  
  // Timestamps
  created: Timestamp;
  ended_at: Timestamp | null;
}
```

**Example Document:**

```json
{
  "status": "active",
  "role": "pro",
  "current_period_start": "2025-12-01T00:00:00Z",
  "current_period_end": "2026-01-01T00:00:00Z",
  "cancel_at_period_end": false,
  "canceled_at": null,
  "stripeLink": "https://dashboard.stripe.com/subscriptions/sub_xxx",
  "items": [
    {
      "price": {
        "id": "price_xxx",
        "product": "prod_xxx",
        "unit_amount": 2500,
        "currency": "usd",
        "interval": "month",
        "interval_count": 1
      },
      "quantity": 1
    }
  ],
  "metadata": {
    "userId": "user_123",
    "tier": "pro",
    "billingCycle": "monthly"
  },
  "created": "2025-12-01T00:00:00Z",
  "ended_at": null
}
```

---

### Checkout Sessions Collection

**Path:** `customers/{userId}/checkout_sessions/{sessionId}`

```typescript
interface FirestoreCheckoutSession {
  // Session Config
  mode: 'subscription' | 'payment';
  price: string; // Stripe Price ID
  success_url: string;
  cancel_url: string;
  allow_promotion_codes: boolean;
  
  // Response from Extension (populated after creation)
  url: string; // Stripe Checkout URL
  sessionId: string; // Stripe Session ID
  
  // Error (if creation failed)
  error?: {
    message: string;
  };
  
  // Metadata
  metadata: {
    userId: string;
    tier: string;
    billingCycle: string;
  };
  
  // Timestamps
  created: Timestamp;
}
```

---

## Model Relationships

### Entity Relationship Diagram

```
User (Prisma)
  │
  ├─── 1:N ───> Order (Prisma)
  │
  ├─── 1:N ───> CalculatorUsage (Prisma)
  │
  └─── 1:1 ───> Firebase Auth (via firebaseUid)
                    │
                    └─── 1:N ───> Subscription (Firestore)
```

### Querying Related Data

**Get User with Orders:**

```typescript
const user = await prisma.user.findUnique({
  where: { id: userId },
  include: {
    Orders: {
      where: { isDeleted: false },
      orderBy: { createdAt: 'desc' },
    },
    CalculatorUsages: {
      take: 10,
      orderBy: { createdAt: 'desc' },
    },
  },
});
```

**Get User's Subscription (Firestore):**

```typescript
const db = getFirestore();
const subscriptionsSnapshot = await db
  .collection('customers')
  .doc(userId)
  .collection('subscriptions')
  .where('status', 'in', ['active', 'trialing'])
  .get();

const activeSubscription = subscriptionsSnapshot.docs[0]?.data();
```

**Combined Query (User + Orders + Subscription):**

```typescript
async function getUserWithAllData(userId: string) {
  // Query Prisma
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      Orders: {
        where: { isDeleted: false },
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
  });

  // Query Firestore
  const db = getFirestore();
  const subscriptionsSnapshot = await db
    .collection('customers')
    .doc(userId)
    .collection('subscriptions')
    .where('status', 'in', ['active', 'trialing'])
    .limit(1)
    .get();

  const subscription = subscriptionsSnapshot.docs[0]?.data();

  return {
    user,
    subscription,
  };
}
```

---

## Data Flow Patterns

### User Creation Flow

```mermaid
sequenceDiagram
    participant Client
    participant Firebase Auth
    participant API
    participant Prisma

    Client->>Firebase Auth: signUp(email, password)
    Firebase Auth-->>Client: User created (firebaseUid)
    
    Client->>API: First API call with ID token
    API->>Firebase Auth: verifyIdToken()
    Firebase Auth-->>API: Valid (firebaseUid, email)
    
    API->>Prisma: Check if user exists (firebaseUid)
    Prisma-->>API: Not found
    
    API->>Prisma: CREATE user { firebaseUid, email, name }
    Prisma-->>API: User created
    API-->>Client: Response with user data
```

### Order Creation Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Prisma
    participant Email

    Client->>API: POST /api/customer/orders/create
    API->>API: Verify authentication
    API->>API: Validate totalAmount
    
    API->>Prisma: Check duplicate (stripeSessionId)
    Prisma-->>API: No duplicate
    
    API->>Prisma: CREATE order
    Prisma-->>API: Order created
    
    API->>Email: Send confirmation (async)
    API-->>Client: { order: {...} }
```

### Subscription Sync Flow

```mermaid
sequenceDiagram
    participant Stripe
    participant Firebase Extension
    participant Firestore
    participant Firebase Auth

    Stripe->>Firebase Extension: Webhook: subscription.created
    Firebase Extension->>Firestore: Write subscription doc
    Firebase Extension->>Firebase Auth: Set custom claim: stripeRole='pro'
    Firebase Extension-->>Stripe: Webhook acknowledged
    
    Note over Firestore,Firebase Auth: Subscription now queryable<br/>User has immediate access
```

---

## Best Practices

### 1. Never Store Subscriptions in Prisma

```typescript
// ✅ CORRECT: Query Firestore for subscriptions
const db = getFirestore();
const subscription = await db
  .collection('customers')
  .doc(userId)
  .collection('subscriptions')
  .doc(subscriptionId)
  .get();

// ❌ WRONG: Don't create Prisma model for subscriptions
// model Subscription { ... } // NO!
```

### 2. Never Store Orders in Firestore

```typescript
// ✅ CORRECT: Query Prisma for orders
const orders = await prisma.order.findMany({
  where: { userId },
});

// ❌ WRONG: Don't write orders to Firestore
// await db.collection('orders').doc(orderId).set({ ... }); // NO!
```

### 3. Use Soft Deletes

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

// ❌ WRONG: Hard delete
await prisma.order.delete({ where: { id: orderId } });
```

### 4. Index Frequently Queried Fields

```prisma
// ✅ CORRECT: Compound index for common query
model CalculatorUsage {
  // ...
  @@index([userId, createdAt]) // For user's usage history
  @@index([userId, calculationType, createdAt]) // For filtered usage
}

// ❌ WRONG: No indexes on frequently queried fields
model CalculatorUsage {
  // ... no indexes
}
```

### 5. Store JSON for Flexible Data

```typescript
// ✅ CORRECT: Use JSON for variable structure
await prisma.calculatorUsage.create({
  data: {
    calculationType: 'mortgage',
    inputData: {
      loanAmount: 300000,
      interestRate: 3.5,
      loanTerm: 30,
    },
    resultData: {
      monthlyPayment: 1347.13,
      totalInterest: 245000.75,
    },
  },
});

// ❌ WRONG: Create separate columns for each field
// model CalculatorUsage {
//   loanAmount Decimal?
//   interestRate Decimal?
//   // ... 20+ more optional fields
// }
```

---

## Related Documentation

- [Order System](./order-system.md)
- [Subscription Architecture](./subscription-architecture.md)
- [Usage Tracking](./usage-tracking.md)
- [Firebase Integration](./firebase-integration.md)
- [Database Patterns](../core/database-patterns.md)

---

*Last Updated: December 2025*

