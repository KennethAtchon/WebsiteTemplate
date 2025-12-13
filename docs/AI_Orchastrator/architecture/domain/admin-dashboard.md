# Admin Dashboard - Domain Architecture

## Overview

The Admin Dashboard provides administrators with centralized access to manage customers, orders, subscriptions, and analytics. It features role-based access control, real-time metrics, and comprehensive CRUD operations for all entities.

**Key Functionality:**
- **Metrics Dashboard:** MRR, active subscriptions, ARPU, churn rate, conversion rate
- **Order Management:** View, search, filter, update, soft delete orders
- **Subscription Management:** View Firestore subscriptions, analytics, portal access
- **Customer Management:** View, search, edit customer profiles
- **Analytics:** Revenue trends, subscription metrics, customer growth

---

## Architecture Diagrams

### Admin Dashboard Load Sequence

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant AdminLayout as AdminLayout<br/>(Server Component)
    participant AuthGuard as AuthGuard<br/>(Client Component)
    participant DashboardPage as DashboardPage<br/>(Server Component)
    participant Suspense as Suspense Boundary
    participant DataLoader as DashboardDataLoader<br/>(Server Component)
    participant DB as PostgreSQL
    participant Firestore as Firestore
    participant DashboardView as DashboardView<br/>(Client Component)

    User->>Browser: Navigate to /admin/dashboard
    Browser->>AdminLayout: Request page
    AdminLayout->>AuthGuard: Render with authType="admin"
    AuthGuard->>AuthGuard: Check admin role
    alt Not admin
        AuthGuard->>Browser: Redirect to home
        Browser-->>User: Access denied
    else Is admin
        AuthGuard->>DashboardPage: Render dashboard
        DashboardPage->>Suspense: Render with fallback
        Suspense->>DataLoader: Load data
        
        DataLoader->>DataLoader: requireServerAdmin()
        
        par Parallel Data Fetching
            DataLoader->>DB: getAnalyticsData()
            DB-->>DataLoader: conversionRate
        and
            DataLoader->>DB: getCustomersCount()
            DB-->>DataLoader: {totalCustomers, percentChange}
        and
            DataLoader->>DB: getRevenueData()
            DB-->>DataLoader: {totalRevenue, revenueChange}
        and
            DataLoader->>Firestore: getSubscriptionAnalytics()
            Firestore-->>DataLoader: {mrr, activeSubscriptions, churnRate, arpu}
        end
        
        DataLoader-->>Suspense: {analytics, customersCount, revenue, subscriptions}
        Suspense->>DashboardView: Render with initial data
        DashboardView-->>Browser: Display dashboard
        Browser-->>User: Show admin dashboard
    end
```

### Admin Order Management Sequence

```mermaid
sequenceDiagram
    participant Admin
    participant OrdersPage as OrdersPage<br/>(Client Component)
    participant API as /api/admin/orders
    participant Middleware as requireAdmin<br/>(Middleware)
    participant DB as PostgreSQL
    participant OrdersView as OrdersView<br/>(Client Component)

    Admin->>OrdersPage: Navigate to /admin/orders
    OrdersPage->>API: GET /api/admin/orders?page=1&limit=10
    API->>Middleware: requireAdmin(request)
    Middleware->>Middleware: Verify auth token
    Middleware->>DB: Check user.role === 'admin'
    DB-->>Middleware: User role
    alt Not admin
        Middleware-->>API: 403 Forbidden
        API-->>OrdersPage: Error response
    else Is admin
        Middleware-->>API: Auth result
        API->>DB: Find orders with filters
        DB-->>API: Orders data
        API-->>OrdersPage: {orders, pagination}
        OrdersPage->>OrdersView: Display orders
        OrdersView-->>Admin: Show order list
    end
    
    alt Admin updates order
        Admin->>OrdersView: Click "Update Order"
        OrdersView->>API: PUT /api/admin/orders/:orderId
        API->>Middleware: requireAdmin(request)
        Middleware-->>API: Auth verified
        API->>DB: Update order
        DB-->>API: Updated order
        API->>API: Log admin action
        API-->>OrdersView: Success response
        OrdersView-->>Admin: Show success message
    end
    
    alt Admin deletes order
        Admin->>OrdersView: Click "Delete Order"
        OrdersView->>API: DELETE /api/admin/orders/:orderId
        API->>Middleware: requireAdmin(request)
        Middleware-->>API: Auth verified
        API->>DB: Soft delete (isDeleted=true)
        DB-->>API: Deleted order
        API->>API: Log admin action
        API-->>OrdersView: Success response
        OrdersView-->>Admin: Show success message
    end
```

### Admin Customer Management Sequence

```mermaid
sequenceDiagram
    participant Admin
    participant CustomersPage as CustomersPage<br/>(Client Component)
    participant API as /api/admin/customers
    participant Middleware as requireAdmin
    participant DB as PostgreSQL
    participant CustomersView as CustomersView<br/>(Client Component)

    Admin->>CustomersPage: Navigate to /admin/customers
    CustomersPage->>API: GET /api/admin/customers?search=&page=1
    API->>Middleware: requireAdmin(request)
    Middleware-->>API: Auth verified
    API->>DB: Find users (role='user', isDeleted=false)
    DB-->>API: Customers data
    API-->>CustomersPage: {customers, pagination}
    CustomersPage->>CustomersView: Display customers
    CustomersView-->>Admin: Show customer list
    
    alt Admin edits customer
        Admin->>CustomersView: Click "Edit Customer"
        CustomersView->>CustomersView: Open edit modal
        Admin->>CustomersView: Update customer data
        Admin->>CustomersView: Click "Save"
        CustomersView->>API: PUT /api/admin/customers/:customerId
        API->>Middleware: requireAdmin(request)
        Middleware-->>API: Auth verified
        API->>DB: Update user profile
        DB-->>API: Updated customer
        API->>API: Log admin action
        API-->>CustomersView: Success response
        CustomersView-->>Admin: Show success message
    end
```

### Admin Subscription Management Sequence

```mermaid
sequenceDiagram
    participant Admin
    participant SubscriptionsPage as SubscriptionsPage<br/>(Client Component)
    participant API as /api/admin/subscriptions
    participant Middleware as requireAdmin
    participant Firestore as Firestore
    participant SubscriptionsView as SubscriptionsView<br/>(Client Component)

    Admin->>SubscriptionsPage: Navigate to /admin/subscriptions
    SubscriptionsPage->>API: GET /api/admin/subscriptions?status=active
    API->>Middleware: requireAdmin(request)
    Middleware-->>API: Auth verified
    API->>Firestore: Query customers collection
    Firestore-->>API: Customers snapshot
    API->>Firestore: Query subscriptions subcollection
    Firestore-->>API: Subscriptions data
    API-->>SubscriptionsPage: {subscriptions}
    SubscriptionsPage->>SubscriptionsView: Display subscriptions
    SubscriptionsView-->>Admin: Show subscription list
    
    alt Admin views analytics
        Admin->>SubscriptionsView: Click "View Analytics"
        SubscriptionsView->>API: GET /api/admin/subscriptions/analytics
        API->>Middleware: requireAdmin(request)
        Middleware-->>API: Auth verified
        API->>Firestore: Aggregate subscription data
        Note over API,Firestore: Calculate MRR, ARPU, churn rate
        Firestore-->>API: Analytics data
        API-->>SubscriptionsView: {mrr, arpu, churnRate, activeSubscriptions}
        SubscriptionsView-->>Admin: Display analytics
    end
```

---

## Table of Contents

1. [Admin Authentication](#admin-authentication)
2. [Dashboard Metrics](#dashboard-metrics)
3. [Order Management](#order-management)
4. [Subscription Management](#subscription-management)
5. [Customer Management](#customer-management)
6. [Analytics APIs](#analytics-apis)

---

## Admin Authentication

### Server-Side Admin Authentication

**Location:** `shared/services/auth/server-auth.ts`

For Server Components and Server Actions:

```typescript
export async function requireServerAdmin(): Promise<AuthResult> {
  const authResult = await requireServerAuth();
  
  // Check if user has admin role in database
  if (authResult.user.role !== 'admin') {
    throw new Error('Admin access required');
  }
  
  return authResult; // { firebaseUser, user }
}
```

**Location:** `shared/middleware/auth-middleware.ts`

For API Routes:

```typescript
export async function requireAdmin(request: NextRequest) {
  // First verify authentication
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Unauthorized
  }

  // Check if user has admin role in database
  if (authResult.user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Admin access required' },
      { status: 403 }
    );
  }

  return authResult; // { firebaseUser, user }
}
```

### Client-Side Admin Guard

**Location:** `app/_components/auth/auth-guard.tsx`

The admin layout uses `AuthGuard` with `authType="admin"`:

```typescript
// In admin/layout.tsx
export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <AuthGuard authType="admin">
      <DashboardLayout>{children}</DashboardLayout>
    </AuthGuard>
  );
}
```

The `AuthGuard` component checks admin role via Firebase custom claims and API verification:

```typescript
export function AuthGuard({ authType, children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    if (!loading && authType === 'admin') {
      // Check custom claims first
      user?.getIdTokenResult().then((token) => {
        if (token.claims.role === 'admin') {
          setIsAuthorized(true);
        } else {
          // Fallback to API check
          fetch('/api/admin/verify')
            .then(res => res.json())
            .then(data => {
              if (!data.isAdmin) {
                router.push('/');
              } else {
                setIsAuthorized(true);
              }
            });
        }
      });
    }
  }, [user, loading, authType, router]);

  if (authType === 'admin' && !isAuthorized) {
    return <div>Checking permissions...</div>;
  }

  return <>{children}</>;
}
```

---

## Dashboard Metrics

### Metrics API Endpoints

#### GET /api/admin/subscriptions/analytics

**Functionality:** Retrieve subscription metrics from Firestore

```typescript
async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const db = getFirestore();
  
  // Get all active subscriptions from Firestore
  const customersSnapshot = await db.collection('customers').get();
  
  let activeSubscriptions = 0;
  let totalMRR = 0;
  let canceledLastMonth = 0;
  let totalActiveUsers = 0;

  for (const customerDoc of customersSnapshot.docs) {
    const subscriptionsSnapshot = await db
      .collection('customers')
      .doc(customerDoc.id)
      .collection('subscriptions')
      .where('status', 'in', ['active', 'trialing'])
      .get();

    for (const subDoc of subscriptionsSnapshot.docs) {
      const sub = subDoc.data();
      activeSubscriptions++;
      totalActiveUsers++;

      // Calculate MRR (Monthly Recurring Revenue)
      if (sub.items && sub.items[0]?.price) {
        const price = sub.items[0].price;
        const amount = price.unit_amount / 100; // Convert cents to dollars
        
        if (price.interval === 'year') {
          totalMRR += amount / 12; // Convert annual to monthly
        } else {
          totalMRR += amount;
        }
      }
    }
  }

  // Calculate churn rate (simplified)
  const churnRate = totalActiveUsers > 0 
    ? (canceledLastMonth / totalActiveUsers) * 100 
    : 0;

  // Calculate ARPU (Average Revenue Per User)
  const arpu = totalActiveUsers > 0 ? totalMRR / totalActiveUsers : 0;

  return NextResponse.json({
    activeSubscriptions,
    mrr: Math.round(totalMRR * 100) / 100,
    churnRate: Math.round(churnRate * 100) / 100,
    arpu: Math.round(arpu * 100) / 100,
  });
}
```

#### GET /api/users/customers-count

**Functionality:** Count total customers with month-over-month comparison

```typescript
async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  // Count customers created this month
  const totalCustomers = await prisma.user.count({
    where: {
      role: 'user',
      isDeleted: false,
    },
  });

  // Count customers created last month
  const lastMonthCustomers = await prisma.user.count({
    where: {
      role: 'user',
      isDeleted: false,
      createdAt: {
        gte: startOfLastMonth,
        lt: startOfMonth,
      },
    },
  });

  // Calculate percentage change
  const percentChange = lastMonthCustomers > 0
    ? ((totalCustomers - lastMonthCustomers) / lastMonthCustomers) * 100
    : null;

  return NextResponse.json({
    totalCustomers,
    percentChange: percentChange ? Math.round(percentChange * 10) / 10 : null,
  });
}
```

#### GET /api/customer/orders/total-revenue

**Functionality:** Calculate total revenue from one-time orders

```typescript
async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  // Aggregate total revenue
  const totalRevenue = await prisma.order.aggregate({
    where: {
      isDeleted: false,
      status: 'completed',
    },
    _sum: {
      totalAmount: true,
    },
  });

  // Aggregate last month revenue
  const lastMonthRevenue = await prisma.order.aggregate({
    where: {
      isDeleted: false,
      status: 'completed',
      createdAt: {
        gte: startOfLastMonth,
        lt: startOfMonth,
      },
    },
    _sum: {
      totalAmount: true,
    },
  });

  const total = Number(totalRevenue._sum.totalAmount || 0);
  const lastMonth = Number(lastMonthRevenue._sum.totalAmount || 0);
  const percentChange = lastMonth > 0 ? ((total - lastMonth) / lastMonth) * 100 : null;

  return NextResponse.json({
    totalRevenue: total,
    percentChange: percentChange ? Math.round(percentChange * 10) / 10 : null,
  });
}
```

#### GET /api/admin/analytics

**Functionality:** Calculate conversion rate metrics

```typescript
async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Count total users
  const totalUsers = await prisma.user.count({
    where: { role: 'user', isDeleted: false },
  });

  // Count users with completed orders
  const usersWithOrders = await prisma.order.groupBy({
    by: ['userId'],
    where: {
      status: 'completed',
      isDeleted: false,
      createdAt: { gte: startOfMonth },
    },
  });

  const conversionRate = totalUsers > 0
    ? (usersWithOrders.length / totalUsers) * 100
    : 0;

  return NextResponse.json({
    conversionRate: Math.round(conversionRate * 10) / 10,
    percentChange: null, // Could calculate if historical data is stored
  });
}
```

---

## Order Management

### Order APIs

#### GET /api/admin/orders

**Functionality:** List all orders with filtering and pagination

```typescript
async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status');

  const skip = (page - 1) * limit;

  const whereClause: any = {
    isDeleted: false,
  };

  // Filter by status
  if (status) {
    whereClause.status = status;
  }

  // Search by customer name/email or order ID
  if (search) {
    whereClause.OR = [
      { id: { contains: search, mode: 'insensitive' } },
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.order.count({ where: whereClause }),
  ]);

  return NextResponse.json({
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}
```

#### PUT /api/admin/orders/:orderId

**Functionality:** Update order status or details

```typescript
async function putHandler(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { status, notes } = await request.json();

  const order = await prisma.order.update({
    where: { id: params.orderId },
    data: {
      status,
      notes,
    },
    include: {
      user: true,
    },
  });

  debugLog.info('Order updated by admin', {
    service: 'admin-orders',
    operation: 'PUT',
  }, {
    orderId: order.id,
    adminId: adminResult.user.id,
  });

  return NextResponse.json({ order });
}
```

#### DELETE /api/admin/orders/:orderId

**Functionality:** Soft delete an order

```typescript
async function deleteHandler(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const order = await prisma.order.update({
    where: { id: params.orderId },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      deletedBy: adminResult.user.id,
    },
  });

  debugLog.info('Order soft deleted by admin', {
    service: 'admin-orders',
    operation: 'DELETE',
  }, {
    orderId: order.id,
    adminId: adminResult.user.id,
  });

  return NextResponse.json({ success: true });
}
```

---

## Subscription Management

### Subscription APIs

#### GET /api/admin/subscriptions

**Functionality:** Query Firestore subscriptions with filtering

```typescript
async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status') || 'active';
  const limit = parseInt(searchParams.get('limit') || '50');

  const db = getFirestore();
  const subscriptions: any[] = [];

  // Query all customers
  const customersSnapshot = await db.collection('customers').limit(limit).get();

  for (const customerDoc of customersSnapshot.docs) {
    const customerData = customerDoc.data();
    
    // Query subscriptions for each customer
    let subscriptionsQuery = db
      .collection('customers')
      .doc(customerDoc.id)
      .collection('subscriptions');

    if (status !== 'all') {
      subscriptionsQuery = subscriptionsQuery.where('status', '==', status);
    }

    const subscriptionsSnapshot = await subscriptionsQuery.get();

    for (const subDoc of subscriptionsSnapshot.docs) {
      const subData = subDoc.data();
      subscriptions.push({
        id: subDoc.id,
        customerId: customerDoc.id,
        customerEmail: customerData.email,
        status: subData.status,
        role: subData.role,
        current_period_start: subData.current_period_start?.toDate(),
        current_period_end: subData.current_period_end?.toDate(),
        cancel_at_period_end: subData.cancel_at_period_end,
        items: subData.items,
        metadata: subData.metadata,
      });
    }
  }

  return NextResponse.json({ subscriptions });
}
```

---

## Customer Management

### Customer APIs

#### GET /api/admin/customers

**Functionality:** List all customers with search and filtering

```typescript
async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');

  const skip = (page - 1) * limit;

  const whereClause: any = {
    role: 'user',
    isDeleted: false,
  };

  if (search) {
    whereClause.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [customers, total] = await Promise.all([
    prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        firebaseUid: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        createdAt: true,
        lastLogin: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.user.count({ where: whereClause }),
  ]);

  return NextResponse.json({
    customers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}
```

#### PUT /api/admin/customers/:customerId

**Functionality:** Update customer profile (admin override)

```typescript
async function putHandler(
  request: NextRequest,
  { params }: { params: { customerId: string } }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { name, email, phone, address, notes } = await request.json();

  const customer = await prisma.user.update({
    where: { id: params.customerId },
    data: {
      name,
      email,
      phone,
      address,
      notes,
    },
  });

  debugLog.info('Customer profile updated by admin', {
    service: 'admin-customers',
    operation: 'PUT',
  }, {
    customerId: customer.id,
    adminId: adminResult.user.id,
  });

  return NextResponse.json({ customer });
}
```

---

## Analytics APIs

### Revenue Analytics

**Functionality:** Time-series revenue data for charts

```typescript
// GET /api/admin/analytics/revenue
async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { searchParams } = new URL(request.url);
  const period = searchParams.get('period') || 'month'; // 'week', 'month', 'year'

  const now = new Date();
  const startDate = getStartDate(period, now);

  // Group orders by date
  const orders = await prisma.order.findMany({
    where: {
      isDeleted: false,
      status: 'completed',
      createdAt: { gte: startDate },
    },
    select: {
      totalAmount: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  // Aggregate by day/week/month
  const revenueData = aggregateRevenue(orders, period);

  return NextResponse.json({ revenueData });
}

function getStartDate(period: string, now: Date): Date {
  switch (period) {
    case 'week':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case 'month':
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case 'year':
      return new Date(now.getFullYear(), 0, 1);
    default:
      return new Date(now.getFullYear(), now.getMonth(), 1);
  }
}
```

---

## Best Practices

### 1. Always Use requireAdmin Middleware

```typescript
// ✅ CORRECT: Protect all admin routes
export const GET = async (request: NextRequest) => {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;
  
  // Admin logic here
};

// ❌ WRONG: No admin check
export const GET = async (request: NextRequest) => {
  // Anyone can access this
};
```

### 2. Soft Delete for Audit Trail

```typescript
// ✅ CORRECT: Soft delete with admin tracking
await prisma.order.update({
  where: { id: orderId },
  data: {
    isDeleted: true,
    deletedAt: new Date(),
    deletedBy: adminId,
  },
});

// ❌ WRONG: Hard delete (no audit trail)
await prisma.order.delete({ where: { id: orderId } });
```

### 3. Log Admin Actions

```typescript
// ✅ CORRECT: Log all admin actions
debugLog.info('Admin action performed', {
  service: 'admin-orders',
  operation: 'DELETE',
}, {
  adminId: adminResult.user.id,
  adminEmail: adminResult.user.email,
  targetId: orderId,
});

// ❌ WRONG: No logging
await prisma.order.update({ ... });
```

### 4. Separate Firestore (Subscriptions) and Prisma (Orders)

```typescript
// ✅ CORRECT: Query Firestore for subscriptions
const db = getFirestore();
const subscriptions = await db.collection('customers')
  .doc(userId)
  .collection('subscriptions')
  .get();

// ✅ CORRECT: Query Prisma for orders
const orders = await prisma.order.findMany({
  where: { userId },
});

// ❌ WRONG: Don't mix them
const subscriptions = await prisma.subscription.findMany(); // NO! Use Firestore
```

---

## Related Documentation

- [Authorization Roles](../core/authorization-roles.md)
- [Order System](./order-system.md)
- [Subscription Architecture](./subscription-architecture.md)
- [Firebase Integration](./firebase-integration.md)

---

*Last Updated: January 2025*

