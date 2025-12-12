# Server Components & Data Access Layer Migration Plan

**Status:** Planning  
**Created:** December 2025  
**Goal:** Migrate database operations from API routes to shared data access layer and leverage Server Components for better performance

---

## 📋 Executive Summary

This plan outlines the migration from API-only data fetching to a hybrid approach:
1. **Extract database queries** from API routes into shared data access layer
2. **Leverage Server Components** for initial data rendering
3. **Keep API routes** for mutations and external access
4. **Use Server Actions** for form submissions and updates

**Benefits:**
- ✅ Faster initial page loads (1 network hop vs 2)
- ✅ Better SEO (content in HTML)
- ✅ No code duplication (shared query functions)
- ✅ Smaller client bundles (less JavaScript)
- ✅ Better caching (Next.js handles it)

---

## 🎯 Current State Analysis

### Current Architecture

```
┌─────────────────┐
│  Server Component│
│   (Page.tsx)     │
└────────┬─────────┘
         │ (renders static content)
         ▼
┌─────────────────┐
│ Client Component │
│  (Interactive)   │
└────────┬─────────┘
         │
         │ fetch('/api/...')
         ▼
┌─────────────────┐
│   API Route     │
│  (route.ts)     │
└────────┬─────────┘
         │
         │ prisma.query()
         ▼
┌─────────────────┐
│   Database      │
└─────────────────┘
```

### Current Issues

1. **All data fetching via API routes** - Even for initial page load
2. **Query logic duplicated** - Same queries in multiple API routes
3. **Slower initial renders** - Extra network hop
4. **Larger client bundles** - SWR + fetch logic shipped to browser
5. **No SEO benefits** - Content fetched client-side

### Database Operations Found

**User Operations:**
- `GET /api/users` - List users (admin)
- `GET /api/users/customers-count` - Count customers
- `GET /api/customer/profile` - Get user profile
- `PUT /api/customer/profile` - Update profile
- `DELETE /api/users/delete-account` - Delete account

**Order Operations:**
- `GET /api/admin/orders` - List orders (admin)
- `GET /api/admin/orders/[id]` - Get order
- `GET /api/customer/orders` - List user orders
- `GET /api/customer/orders/total-revenue` - Revenue analytics
- `POST /api/customer/orders/create` - Create order

**Analytics Operations:**
- `GET /api/admin/analytics` - Conversion metrics
- `GET /api/admin/subscriptions/analytics` - Subscription metrics

**Calculator Operations:**
- `GET /api/calculator/history` - Calculation history
- `GET /api/calculator/usage` - Usage stats

**Contact Operations:**
- `GET /api/shared/contact-messages` - List messages
- `POST /api/shared/contact-messages` - Create message

---

## 🏗️ Target Architecture

### New Architecture

```
┌─────────────────────────────────────┐
│      Server Component (Page.tsx)    │
│                                     │
│  const data = await getUserData()  │ ← Shared service
│  return <View data={data} />        │
└──────────────┬──────────────────────┘
               │
               │ (initial HTML with data)
               ▼
┌─────────────────────────────────────┐
│      Client Component (Interactive) │
│                                     │
│  - Uses initialData prop            │
│  - SWR for background updates       │
│  - Server Actions for mutations     │
└──────────────┬──────────────────────┘
               │
               │ (mutations only)
               ▼
┌─────────────────────────────────────┐
│      Server Action / API Route       │
│                                     │
│  await updateUser()                 │ ← Same shared service
│  revalidatePath('/account')          │
└─────────────────────────────────────┘
```

### Data Access Layer Structure

```
shared/services/db/
├── index.ts                    # Re-exports all services
├── user-service.ts             # User CRUD operations
├── order-service.ts             # Order operations
├── analytics-service.ts        # Analytics queries
├── calculator-service.ts       # Calculator operations
├── contact-service.ts          # Contact message operations
└── types.ts                     # Shared types
```

---

## 📦 Phase 1: Create Data Access Layer

### Step 1.1: Set Up Service Structure

**Create base service files:**

```typescript
// shared/services/db/user-service.ts
import prisma from './prisma';
import type { User, Prisma } from '@/infrastructure/database/lib/generated/prisma';

export interface GetUsersOptions {
  page?: number;
  limit?: number;
  search?: string;
  includeDeleted?: boolean;
}

export interface PaginatedUsers {
  users: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Get paginated list of users
 * Used by both Server Components and API routes
 */
export async function getUsers(options: GetUsersOptions = {}): Promise<PaginatedUsers> {
  const { page = 1, limit = 50, search, includeDeleted = false } = options;
  const skip = (page - 1) * limit;

  // Build search conditions
  const searchConditions = search
    ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { email: { contains: search, mode: 'insensitive' as const } },
        ],
      }
    : {};

  const where: Prisma.UserWhereInput = {
    ...searchConditions,
    ...(includeDeleted ? {} : { isDeleted: false }),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
      take: limit,
      skip,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string): Promise<User | null> {
  return prisma.user.findUnique({
    where: { id: userId, isDeleted: false },
  });
}

/**
 * Get user profile (with selected fields)
 */
export async function getUserProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId, isDeleted: false },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      timezone: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

/**
 * Update user profile
 */
export async function updateUserProfile(
  userId: string,
  data: Prisma.UserUpdateInput
): Promise<User> {
  return prisma.user.update({
    where: { id: userId },
    data,
  });
}

/**
 * Count customers
 */
export async function getCustomersCount(): Promise<number> {
  return prisma.user.count({
    where: { role: 'user', isDeleted: false },
  });
}
```

**Similar structure for other services:**
- `order-service.ts` - Order operations
- `analytics-service.ts` - Analytics queries
- `calculator-service.ts` - Calculator operations
- `contact-service.ts` - Contact messages

### Step 1.2: Create Service Index

```typescript
// shared/services/db/index.ts
export * from './user-service';
export * from './order-service';
export * from './analytics-service';
export * from './calculator-service';
export * from './contact-service';
export { prisma } from './prisma';
```

---

## 🔄 Phase 2: Migrate API Routes to Use Services

### Step 2.1: Update API Routes (Gradual Migration)

**Before:**
```typescript
// app/api/users/route.ts
async function getHandler(request: NextRequest) {
  // ... validation ...
  
  const users = await prisma.user.findMany({
    where: whereConditions,
    // ... 50 lines of query logic ...
  });
  
  return NextResponse.json(users);
}
```

**After:**
```typescript
// app/api/users/route.ts
import { getUsers } from '@/shared/services/db';

async function getHandler(request: NextRequest) {
  // ... validation ...
  
  const result = await getUsers({
    page,
    limit,
    search,
    includeDeleted,
  });
  
  return NextResponse.json(result);
}
```

### Step 2.2: Migration Order (Priority)

1. **High Priority** (Used in Server Components):
   - `user-service.ts` - User operations
   - `order-service.ts` - Order operations
   - `analytics-service.ts` - Dashboard data

2. **Medium Priority**:
   - `calculator-service.ts` - Calculator history
   - `contact-service.ts` - Contact messages

3. **Low Priority** (Keep as-is for now):
   - Health checks
   - System routes
   - Webhooks

---

## ⚡ Phase 3: Leverage Server Components

### Step 3.1: Identify Pages for Migration

**Priority Pages (High Traffic):**
- `/account` - User account page
- `/admin/dashboard` - Admin dashboard
- `/admin/orders` - Orders list
- `/admin/customers` - Customers list

**Example Migration:**

**Before:**
```typescript
// app/(customer)/(main)/account/page.tsx
export default async function AccountPage() {
  const t = await getTranslations();
  return (
    <PageLayout>
      <AccountInteractive /> {/* Fetches via API */}
    </PageLayout>
  );
}
```

**After:**
```typescript
// app/(customer)/(main)/account/page.tsx
import { getUserProfile } from '@/shared/services/db';
import { requireAuth } from '@/features/auth/services/firebase-middleware';

export default async function AccountPage() {
  const t = await getTranslations();
  const authResult = await requireAuth();
  
  // Fetch initial data in Server Component
  const user = await getUserProfile(authResult.user.id);
  
  return (
    <PageLayout>
      <AccountInteractive initialUser={user} />
    </PageLayout>
  );
}
```

**Client Component Update:**
```typescript
// app/(customer)/(main)/account/account-interactive.tsx
'use client';
import { useSWR } from 'swr';
import { useRouter } from 'next/navigation';

export function AccountInteractive({ initialUser }) {
  const router = useRouter();
  
  // Use initial data, SWR for background updates
  const { data: user } = useSWR(
    '/api/customer/profile',
    fetcher,
    { fallbackData: initialUser } // ✅ No loading state!
  );
  
  return <AccountView user={user} />;
}
```

### Step 3.2: Add Server Actions for Mutations

**Create Server Actions:**
```typescript
// app/(customer)/(main)/account/actions.ts
'use server';
import { updateUserProfile } from '@/shared/services/db';
import { revalidatePath } from 'next/cache';
import { requireAuth } from '@/features/auth/services/firebase-middleware';

export async function updateProfileAction(data: UpdateProfileInput) {
  const authResult = await requireAuth();
  
  await updateUserProfile(authResult.user.id, data);
  
  // Invalidate cache to refresh page
  revalidatePath('/account');
  
  return { success: true };
}
```

**Use in Client Component:**
```typescript
'use client';
import { updateProfileAction } from './actions';
import { useRouter } from 'next/navigation';

export function ProfileForm({ user }) {
  const router = useRouter();
  
  async function handleSubmit(data) {
    await updateProfileAction(data);
    router.refresh(); // Re-runs Server Component
  }
  
  return <form onSubmit={handleSubmit}>...</form>;
}
```

---

## 📊 Phase 4: Analytics & Dashboard Migration

### Step 4.1: Create Analytics Service

```typescript
// shared/services/db/analytics-service.ts
import prisma from './prisma';

export interface AnalyticsData {
  conversionRate: number;
  lastMonthConversionRate: number;
  thisMonthConversionRate: number;
  percentChange: number;
}

export async function getAnalyticsData(): Promise<AnalyticsData> {
  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(startOfThisMonth.getTime() - 1);

  // Parallel queries for performance
  const [
    totalCustomers,
    customersWithPaidOrders,
    lastMonthCustomers,
    lastMonthCustomersWithPaidOrders,
    thisMonthCustomers,
    thisMonthCustomersWithPaidOrders,
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'user' } }),
    prisma.user.count({
      where: {
        role: 'user',
        Orders: { some: { status: 'paid' } },
      },
    }),
    // ... other queries
  ]);

  // Calculate metrics
  const conversionRate = totalCustomers > 0
    ? (customersWithPaidOrders / totalCustomers) * 100
    : 0;
  
  // ... calculate other rates
  
  return {
    conversionRate,
    lastMonthConversionRate,
    thisMonthConversionRate,
    percentChange: calculatePercentChange(
      lastMonthConversionRate,
      thisMonthConversionRate
    ),
  };
}
```

### Step 4.2: Migrate Dashboard Page

```typescript
// app/admin/dashboard/page.tsx
import { getAnalyticsData } from '@/shared/services/db';
import { getRevenueData } from '@/shared/services/db';

export const revalidate = 60; // Revalidate every 60 seconds

export default async function DashboardPage() {
  // Fetch all data in parallel
  const [analytics, revenue] = await Promise.all([
    getAnalyticsData(),
    getRevenueData(),
  ]);
  
  return <DashboardView analytics={analytics} revenue={revenue} />;
}
```

---

## 🔄 Phase 5: Migration Strategy

### Gradual Migration Approach

**Week 1-2: Foundation**
- ✅ Create data access layer structure
- ✅ Migrate user-service.ts
- ✅ Update `/api/users` to use service
- ✅ Test thoroughly

**Week 3-4: High-Value Pages**
- ✅ Migrate account page to Server Component
- ✅ Migrate admin dashboard
- ✅ Add Server Actions for mutations
- ✅ Update client components to use initialData

**Week 5-6: Remaining Features**
- ✅ Migrate orders, analytics services
- ✅ Update remaining API routes
- ✅ Migrate calculator history
- ✅ Update contact messages

**Week 7: Optimization**
- ✅ Add revalidation strategies
- ✅ Optimize queries
- ✅ Performance testing
- ✅ Documentation

### Migration Checklist

**For Each Feature:**
- [ ] Create service function in `shared/services/db/`
- [ ] Update API route to use service
- [ ] Test API route still works
- [ ] Create/update Server Component to fetch initial data
- [ ] Update client component to use `initialData`
- [ ] Create Server Action for mutations (if needed)
- [ ] Add `revalidatePath()` calls
- [ ] Test end-to-end flow
- [ ] Update documentation

---

## 🎯 Benefits Realized

### Performance Improvements

**Before:**
```
Initial Load: ~1000ms
- Server Component: 200ms
- JavaScript Load: 500ms
- API Call: 300ms
```

**After:**
```
Initial Load: ~200ms
- Server Component: 200ms (with data)
- No API call needed!
```

**Result:** ~5x faster initial page load

### Bundle Size Reduction

**Before:**
- SWR: ~10KB
- Fetch logic: ~5KB
- Loading states: ~3KB
- **Total:** ~18KB per page

**After:**
- Initial data: 0KB (in HTML)
- SWR: ~10KB (only for updates)
- **Total:** ~10KB per page

**Result:** ~44% smaller initial bundle

### SEO Benefits

**Before:**
- Content fetched client-side
- Search engines see loading states
- Poor indexing

**After:**
- Content in initial HTML
- Full content available immediately
- Better search rankings

---

## ⚠️ Considerations & Trade-offs

### When to Keep API Routes

**Keep API routes for:**
- External API access (mobile apps, webhooks)
- CORS-enabled endpoints
- Webhook handlers
- Health checks
- System routes

**Migrate to Server Components:**
- User-facing pages
- Dashboard pages
- Admin pages
- Account pages

### Authentication in Server Components

**Challenge:** Server Components need auth context

**Solution:** Use server-side auth helpers
```typescript
// shared/services/auth/server-auth.ts
import { cookies } from 'next/headers';
import { adminAuth } from '@/shared/services/firebase/admin';

export async function getServerUser() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session');
  
  if (!sessionCookie) return null;
  
  const decodedToken = await adminAuth.verifySessionCookie(
    sessionCookie.value
  );
  
  return decodedToken;
}
```

### Error Handling

**Server Components:**
```typescript
export default async function Page() {
  try {
    const data = await getData();
    return <View data={data} />;
  } catch (error) {
    return <ErrorView error={error} />;
  }
}
```

**Or use error boundaries:**
```typescript
// app/error.tsx
'use client';
export default function Error({ error, reset }) {
  return <div>Error: {error.message}</div>;
}
```

---

## 📝 Implementation Examples

### Example 1: User Profile Page

**Service:**
```typescript
// shared/services/db/user-service.ts
export async function getUserProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId, isDeleted: false },
    select: { /* ... */ },
  });
}
```

**Server Component:**
```typescript
// app/account/page.tsx
import { getUserProfile } from '@/shared/services/db';
import { getServerUser } from '@/shared/services/auth/server-auth';

export default async function AccountPage() {
  const user = await getServerUser();
  if (!user) redirect('/sign-in');
  
  const profile = await getUserProfile(user.id);
  
  return <AccountView initialProfile={profile} />;
}
```

**Client Component:**
```typescript
// app/account/account-interactive.tsx
'use client';
import useSWR from 'swr';

export function AccountInteractive({ initialProfile }) {
  const { data: profile } = useSWR(
    '/api/customer/profile',
    fetcher,
    { fallbackData: initialProfile }
  );
  
  return <ProfileView profile={profile} />;
}
```

### Example 2: Admin Dashboard

**Service:**
```typescript
// shared/services/db/analytics-service.ts
export async function getDashboardData() {
  const [analytics, revenue, users] = await Promise.all([
    getAnalyticsData(),
    getRevenueData(),
    getUsersCount(),
  ]);
  
  return { analytics, revenue, users };
}
```

**Server Component:**
```typescript
// app/admin/dashboard/page.tsx
import { getDashboardData } from '@/shared/services/db';

export const revalidate = 60; // Every minute

export default async function DashboardPage() {
  const data = await getDashboardData();
  return <DashboardView data={data} />;
}
```

---

## 🧪 Testing Strategy

### Unit Tests

```typescript
// __tests__/unit/services/db/user-service.test.ts
import { getUsers } from '@/shared/services/db/user-service';

describe('getUsers', () => {
  it('should return paginated users', async () => {
    const result = await getUsers({ page: 1, limit: 10 });
    expect(result.users).toHaveLength(10);
    expect(result.total).toBeGreaterThan(0);
  });
});
```

### Integration Tests

```typescript
// __tests__/integration/server-components/account-page.test.ts
import { render } from '@testing-library/react';
import AccountPage from '@/app/account/page';

describe('AccountPage', () => {
  it('should render user data', async () => {
    const page = await AccountPage();
    const { container } = render(page);
    expect(container).toHaveTextContent('John Doe');
  });
});
```

---

## 📚 Documentation Updates

### Update Architecture Docs

1. **Component Architecture** - Add Server Component patterns
2. **Database Patterns** - Document data access layer
3. **API Design** - Update to show hybrid approach
4. **Performance** - Document improvements

### Code Comments

Add JSDoc comments to all service functions:
```typescript
/**
 * Get user profile data
 * 
 * @param userId - User ID to fetch
 * @returns User profile or null if not found
 * 
 * @example
 * const profile = await getUserProfile('user-123');
 * 
 * Used by:
 * - Server Components: app/account/page.tsx
 * - API Routes: app/api/customer/profile/route.ts
 */
export async function getUserProfile(userId: string) {
  // ...
}
```

---

## 🚀 Next Steps

1. **Review this plan** with the team
2. **Start with Phase 1** - Create data access layer
3. **Migrate one feature** end-to-end as proof of concept
4. **Iterate** based on learnings
5. **Scale** migration to remaining features

---

## 📖 Related Documentation

- [Component Architecture](../architecture/core/component-architecture.md)
- [Database Patterns](../architecture/core/database-patterns.md)
- [Performance Optimization](../architecture/core/performance-optimization.md)
- [API Design](../architecture/core/api-design.md)

---

**Last Updated:** December 2025  
**Status:** Ready for Review

