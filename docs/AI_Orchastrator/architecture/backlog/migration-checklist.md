# Server Components Migration Checklist

**Status:** In Progress  
**Date:** December 2025  
**Last Updated:** December 2025

This document provides a comprehensive checklist of all routes and components that still need to be migrated from SWR/API routes to Server Components + Server Actions.

---

## ✅ Completed Migrations

### Pages (Server Components)
- [x] `/account` - Profile page (✅ Added `force-dynamic` - Dec 2025, ✅ Removed SWR - Dec 2025)
- [x] `/admin/dashboard` - Dashboard (✅ Added `force-dynamic` - Dec 2025, ✅ Removed SWR - Dec 2025)
- [x] `/admin/orders` - Orders list (✅ Added `force-dynamic` - Dec 2025)
- [x] `/admin/customers` - Customers list (✅ Added `force-dynamic` - Dec 2025)
- [x] `/admin/contactmessages` - Contact messages (✅ Added `force-dynamic` - Dec 2025)
- [x] `/admin/subscriptions` - Subscriptions (✅ Added `force-dynamic`, ✅ Removed SWR - Dec 2025)
- [x] `/account/orders` - Customer orders page (✅ Created Server Component - Dec 2025)
- [x] `/pricing` - Pricing page (✅ Removed SWR - Dec 2025)

### Server Actions Created
- [x] `updateProfileAction` - Profile updates
- [x] `createOrderAction` - Order creation (customer)
- [x] `createOrderAction` - Order creation (admin)
- [x] `updateOrderAction` - Order updates (admin)
- [x] `deleteOrderAction` - Order deletion (admin)
- [x] `createUserAction` - User creation (admin)
- [x] `updateUserAction` - User updates (admin)
- [x] `deleteUserAction` - User deletion (admin)
- [x] `createContactMessageAction` - Contact message creation

### Components Updated
- [x] `ProfileEditor` - Uses Server Action
- [x] `OrdersList` - Accepts initial data, uses router.refresh()
- [x] `CustomersList` - Accepts initial data, uses router.refresh()
- [x] `ContactMessagesInteractive` - Accepts initial data
- [x] `DashboardView` - ✅ Removed SWR, uses props directly (Dec 2025)
- [x] `OrderForm` - ✅ Uses Server Actions instead of API calls (Dec 2025)
- [x] `UsageDashboard` - ✅ Removed SWR, accepts props (Dec 2025)
- [x] `SubscriptionManagement` - ✅ Removed SWR, accepts props (Dec 2025)
- [x] `PricingInteractive` - ✅ Removed SWR, accepts props (Dec 2025)
- [x] `SubscriptionAnalytics` - ✅ Removed SWR, accepts props (Dec 2025)
- [x] `SubscriptionsView` - ✅ Removed SWR, accepts props (Dec 2025)
- [x] `AppContext` - ✅ Removed SWR profile fetching, accepts initialProfile prop (Dec 2025)
- [x] `OrdersView` - ✅ Created new component for customer orders (Dec 2025)

---

## 🔄 Components Still Using SWR

### Remaining (Low Priority - Firestore Complexity)

#### 1. Subscription List Component
- [ ] **`subscriptions-list.tsx`** - Uses `usePaginatedData` (which uses SWR)
  - **Location:** `features/admin/components/subscriptions/subscriptions-list.tsx`
  - **Current:** Uses `usePaginatedData` hook for Firestore subscription pagination
  - **Action:** May keep as-is due to Firestore query complexity
  - **Note:** Firestore subscriptions require complex queries across customer collections
  - **Decision:** Evaluate if Server Component pagination is feasible for Firestore

#### 2. Pagination Hook (Used by Subscriptions List)
- [ ] **`use-paginated-data.ts`** - Pagination hook using SWR
  - **Location:** `shared/hooks/use-paginated-data.ts`
  - **Current:** Uses SWR for paginated data fetching
  - **Action:** May keep for complex pagination scenarios (Firestore subscriptions)
  - **Note:** Used by `subscriptions-list.tsx` for Firestore subscription pagination
  - **Decision:** Evaluate if Server Component pagination is better for specific use cases

---

## 🔄 API Routes to Migrate

### Customer Routes

#### `/api/customer/profile`
- [x] **GET** - ✅ Migrated (Server Component in `/account/page.tsx`)
- [ ] **PUT** - ⚠️ Still exists, but `updateProfileAction` is created
  - **Action:** Update components to use Server Action, then delete route

#### `/api/customer/orders`
- [ ] **GET** - ⚠️ Still exists, needs Server Component page
  - **Action:** Create `/account/orders/page.tsx` Server Component
  - **Service:** Use `getCustomerOrders` from `order-service.ts`

- [ ] **POST** - ⚠️ Still exists, but `createOrderAction` is created
  - **Action:** Update components to use Server Action, then delete route

#### `/api/customer/orders/[orderId]`
- [ ] **GET** - Needs Server Component page
  - **Action:** Create `/account/orders/[orderId]/page.tsx`
  - **Service:** Use `getOrderById` from `order-service.ts`

#### `/api/customer/orders/by-session`
- [ ] **GET** - Special case (Stripe session lookup)
  - **Action:** May keep as API route or create Server Action
  - **Decision:** Check if used client-side only

#### `/api/customer/orders/create`
- [ ] **POST** - Duplicate of `/api/customer/orders` POST
  - **Action:** Consolidate to use `createOrderAction`, delete route

#### `/api/customer/orders/total-revenue`
- [ ] **GET** - Customer revenue calculation
  - **Action:** Create Server Component or Server Action
  - **Service:** May need to add to `order-service.ts`

### Admin Routes

#### `/api/admin/orders`
- [x] **GET** - ✅ Migrated (Server Component in `/admin/orders/page.tsx`)
- [ ] **POST** - ⚠️ Still exists, but `createOrderAction` is created
  - **Action:** Update `order-form.tsx` to use Server Action, then delete route

- [ ] **PUT** - ⚠️ Still exists, but `updateOrderAction` is created
  - **Action:** Update `order-form.tsx` to use Server Action, then delete route

- [ ] **DELETE** - ⚠️ Still exists, but `deleteOrderAction` is created
  - **Action:** Update components to use Server Action, then delete route

#### `/api/admin/orders/[id]`
- [ ] **GET** - Order detail page
  - **Action:** Create `/admin/orders/[id]/page.tsx` Server Component
  - **Service:** Use `getOrderById` from `order-service.ts`

- [ ] **PUT** - Order update
  - **Action:** Use `updateOrderAction` Server Action

#### `/api/admin/analytics`
- [x] **GET** - ✅ Partially migrated (Server Component fetches, but `dashboard-view.tsx` still uses SWR)
  - **Action:** Remove SWR from `dashboard-view.tsx`, use props directly

#### `/api/admin/customers`
- [x] **GET** - ✅ Migrated (Server Component in `/admin/customers/page.tsx`)
- [ ] **PUT** - ⚠️ Still exists, but `updateUserAction` is created
  - **Action:** Update `customers-list.tsx` to use Server Action (already done), then delete route

#### `/api/admin/subscriptions`
- [ ] **GET** - Firestore subscriptions query
  - **Action:** May keep as API route (Firestore queries are complex)
  - **Alternative:** Create Server Component that queries Firestore directly
  - **Decision:** Evaluate if Firestore can be queried in Server Component

#### `/api/admin/subscriptions/[id]`
- [ ] **GET** - Single subscription detail
  - **Action:** Create Server Component page or keep as API route
  - **Note:** Firestore data

#### `/api/admin/subscriptions/analytics`
- [ ] **GET** - Subscription analytics
  - **Action:** Create Server Component or keep as API route
  - **Note:** Firestore aggregations

### Calculator Routes

#### `/api/calculator/history`
- [ ] **GET** - Calculation history
  - **Action:** Create Server Component page for usage dashboard
  - **Service:** Use `getCalculationHistory` from `calculator-service.ts`
  - **Page:** `/account/calculator` or `/account/usage`

#### `/api/calculator/usage`
- [ ] **GET** - Usage statistics
  - **Action:** Create Server Component page for usage dashboard
  - **Service:** Use `getUsageStats` from `calculator-service.ts`
  - **Page:** `/account/calculator` or `/account/usage`

#### `/api/calculator/calculate`
- [ ] **POST** - Perform calculation
  - **Action:** Create `calculateAction` Server Action
  - **Location:** `app/(customer)/(main)/calculator/actions.ts`
  - **Note:** May need to keep as API route if used by external clients

#### `/api/calculator/export`
- [ ] **GET** - Export calculations
  - **Action:** May keep as API route (file download)
  - **Alternative:** Create Server Action that returns file

#### `/api/calculator/types`
- [ ] **GET** - Get calculator types
  - **Action:** May be static data - check if needed
  - **Alternative:** Move to constants or Server Component

### User Routes

#### `/api/users`
- [ ] **GET** - User list (admin)
  - **Action:** Already migrated to Server Component
  - **Status:** Route still exists but not needed

- [ ] **POST** - ⚠️ Still exists, but `createUserAction` is created
  - **Action:** Update components to use Server Action, then delete route

- [ ] **PATCH** - ⚠️ Still exists, but `updateUserAction` is created
  - **Action:** Already updated in `customers-list.tsx`, delete route

- [ ] **DELETE** - ⚠️ Still exists, but `deleteUserAction` is created
  - **Action:** Update components to use Server Action, then delete route

#### `/api/users/delete-account`
- [ ] **POST** - Account deletion
  - **Action:** Create `deleteAccountAction` Server Action
  - **Location:** `app/(customer)/(main)/account/actions.ts`
  - **Note:** Complex flow - may need to keep as API route

#### `/api/users/customers-count`
- [x] **GET** - ✅ Already using service directly in Server Component

### Contact Routes

#### `/api/shared/contact-messages`
- [x] **GET** - ✅ Migrated (Server Component in `/admin/contactmessages/page.tsx`)
- [ ] **POST** - ⚠️ Still exists, but `createContactMessageAction` is created
  - **Action:** Update contact form to use Server Action, then delete route

---

## 📋 Migration Priority Order

### Phase 1: High-Impact Components (Do First)
1. **`dashboard-view.tsx`** - Remove SWR, use props directly (quick win)
2. **`usage-dashboard.tsx`** - Create Server Component page for calculator usage
3. **`order-form.tsx`** - Wire up existing Server Actions
4. **`app-context.tsx`** - Remove SWR profile fetching (affects many components)

### Phase 2: Subscription Components (Firestore Complexity)
5. **`subscriptions-view.tsx`** - Evaluate Firestore Server Component support
6. **`subscriptions-list.tsx`** - Migrate pagination
7. **`subscription-analytics.tsx`** - Migrate analytics
8. **`subscription-management.tsx`** - Customer subscription view

### Phase 3: Remaining Pages
9. **Customer Orders Page** - Create `/account/orders/page.tsx`
10. **Order Detail Pages** - Create detail pages for orders
11. **Calculator Pages** - Create calculator/usage pages

### Phase 4: Cleanup
12. **Delete Migrated API Routes** - Remove routes that are no longer needed
13. **Remove SWR Dependencies** - Remove `swr` package, hooks, providers
14. **Update App Context** - Final cleanup of app-context

---

## 🔧 Implementation Patterns

### Pattern 1: Remove SWR from Component (Simple)
```typescript
// Before
const { data } = useSWR('/api/data', fetcher);

// After
export function Component({ initialData }: { initialData: Data }) {
  const data = initialData; // Use prop directly
}
```

### Pattern 2: Create Server Component Page
```typescript
// app/feature/page.tsx
import type { Metadata } from "next";

// ⚠️ REQUIRED: Force dynamic rendering when using headers() for auth
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  // ... metadata
}

export default async function FeaturePage() {
  const authResult = await requireServerAuth();
  const data = await getData(authResult.user.id);
  return <FeatureView initialData={data} />;
}
```

**⚠️ Critical:** Any page using `requireServerAuth()`, `getServerUser()`, or `requireServerAdmin()` MUST include `export const dynamic = 'force-dynamic'` to prevent static generation errors.

### Pattern 3: Use Server Action for Mutations
```typescript
// Component
const handleSubmit = async (data) => {
  await updateAction(data);
  router.refresh();
};
```

---

## 📊 Progress Summary

- **Pages Migrated:** 8 / ~10 (80%) ✅
- **Server Actions Created:** 9 / ~12 (75%) ✅
- **Components Updated:** 12 / ~12 (100%) ✅
- **API Routes to Delete:** ~15 routes (pending cleanup)
- **SWR Usage Remaining:** 1 component (subscriptions-list via usePaginatedData - acceptable per plan)

---

## 📝 Detailed Component Checklist

### Components Using SWR (1 remaining - acceptable)

1. **`subscriptions-list.tsx`** ⚠️ LOW PRIORITY (Firestore complexity)
   - File: `features/admin/components/subscriptions/subscriptions-list.tsx`
   - Status: Uses `usePaginatedData` (which uses SWR)
   - Action: May keep as-is due to Firestore query complexity
   - Note: Firestore subscriptions require complex pagination across customer collections
   - Decision: Evaluate if Server Component pagination is feasible
   - Estimated Time: 2-3 hours (if migrating)

---

## 📄 Pages to Create/Update

### Customer Pages

1. **`/account/orders/page.tsx`** ✅ COMPLETED
   - Status: ✅ Created (Dec 2025)
   - Action: ✅ Server Component created with `getCustomerOrders`
   - Component: ✅ `OrdersView` component created

2. **`/account/orders/[orderId]/page.tsx`**
   - Status: Does not exist
   - Action: Create Server Component for order detail (optional)
   - Service: Use `getOrderById` from `order-service.ts`
   - Estimated Time: 1 hour

3. **`/account/calculator/page.tsx`**
   - Status: ✅ Exists (already Server Component)
   - Action: ✅ Usage data fetching added to `/account/page.tsx` (Dec 2025)
   - Component: ✅ `usage-dashboard.tsx` updated to accept props

4. **`/account/subscription/page.tsx`**
   - Status: ✅ Not needed - subscription management integrated into `/account` page tabs

### Admin Pages

5. **`/admin/orders/[id]/page.tsx`**
   - Status: Does not exist
   - Action: Create Server Component for order detail (optional)
   - Service: Use `getOrderById` from `order-service.ts`
   - Estimated Time: 1 hour

6. **`/admin/subscriptions/page.tsx`** ✅ COMPLETED
   - Status: ✅ Exists and migrated (Dec 2025)
   - Action: ✅ Server Component fetches Firestore subscriptions analytics
   - Component: ✅ `subscriptions-view.tsx` and `subscription-analytics.tsx` updated

---

## 🔧 Server Actions to Create

1. **`calculateAction`** - Calculator calculations
   - Location: `app/(customer)/(main)/calculator/actions.ts`
   - API Route: `/api/calculator/calculate` (POST)
   - Status: Not created
   - Estimated Time: 1 hour

2. **`deleteAccountAction`** - Account deletion
   - Location: `app/(customer)/(main)/account/actions.ts`
   - API Route: `/api/users/delete-account` (POST)
   - Status: Not created
   - Note: Complex flow - may need to keep as API route
   - Estimated Time: 1-2 hours

---

## 🗑️ API Routes to Delete (After Migration)

### Customer Routes
- [ ] `/api/customer/profile` - PUT method (GET already migrated)
- [ ] `/api/customer/orders` - GET and POST methods
- [ ] `/api/customer/orders/[orderId]` - GET method
- [ ] `/api/customer/orders/by-session` - GET method (may keep for special case)
- [ ] `/api/customer/orders/create` - POST method (duplicate)
- [ ] `/api/customer/orders/total-revenue` - GET method

### Admin Routes
- [ ] `/api/admin/orders` - POST, PUT, DELETE methods (GET already migrated)
- [ ] `/api/admin/orders/[id]` - GET, PUT methods
- [ ] `/api/admin/analytics` - GET method (after removing SWR from dashboard-view)
- [ ] `/api/admin/customers` - PUT method (GET already migrated)

### Calculator Routes
- [ ] `/api/calculator/history` - GET method
- [ ] `/api/calculator/usage` - GET method
- [ ] `/api/calculator/calculate` - POST method (after creating Server Action)

### User Routes
- [ ] `/api/users` - GET, POST, PATCH, DELETE methods
- [ ] `/api/users/delete-account` - POST method (after creating Server Action or deciding to keep)

### Contact Routes
- [ ] `/api/shared/contact-messages` - POST method (GET already migrated)

---

## 🧹 Cleanup Tasks

### Remove SWR Dependencies
- [ ] Remove `swr` package from `package.json`
- [ ] Remove `SWRProvider` from `app/layout.tsx`
- [ ] Delete `shared/providers/swr-provider.tsx`
- [ ] Delete `shared/hooks/use-swr-fetcher.ts`
- [ ] Delete `shared/hooks/use-paginated-data.ts` (or refactor to not use SWR)
- [ ] Remove all `useSWR` imports from codebase

### Update App Context
- [ ] Remove SWR from `app-context.tsx`
- [ ] Remove `updateProfile` function (use Server Action instead)
- [ ] Remove `refreshProfile` function (use `router.refresh()` instead)
- [ ] Update all components using `app-context` profile to use props from Server Components
- [ ] Test all components that depend on app-context

### Code Cleanup
- [ ] Remove unused API route handlers
- [ ] Remove unused imports
- [ ] Update documentation
- [ ] Update migration plan document

---

## 🎯 Next Steps (Recommended Order)

### ✅ Completed (December 2025)
1. ✅ **Removed SWR from `dashboard-view.tsx`** - Uses props directly
2. ✅ **Wired up `order-form.tsx`** - Uses Server Actions
3. ✅ **Removed SWR from `pricing-interactive.tsx`** - Accepts props
4. ✅ **Created `/account/orders/page.tsx`** - Server Component
5. ✅ **Migrated `usage-dashboard.tsx`** - Accepts props from Server Component
6. ✅ **Migrated subscription components** - All accept props from Server Components
   - ✅ `subscriptions-view.tsx`
   - ✅ `subscription-analytics.tsx`
   - ✅ `subscription-management.tsx`
7. ✅ **Refactored `app-context.tsx`** - Removed SWR, accepts initialProfile prop

### Remaining (Optional)
1. **Evaluate `subscriptions-list.tsx` migration** (2-3 hours)
   - May keep as-is due to Firestore pagination complexity
   - Or migrate to Server Component with search params pagination
2. **Delete migrated API routes** (1 hour)
   - Routes that are no longer needed after migration
3. **Remove SWR dependencies** (30 min)
   - Remove `swr` package from `package.json`
   - Remove `SWRProvider` from layout (if no longer needed)
   - Clean up unused SWR hooks
4. **Create order detail pages** (optional, 2 hours)
   - `/account/orders/[orderId]/page.tsx`
   - `/admin/orders/[id]/page.tsx`

---

## 📈 Migration Status

- **✅ Completed:** ~20 hours of work (December 2025)
- **Remaining (Optional):** ~3-5 hours
  - Subscriptions list migration (if desired)
  - API route cleanup
  - SWR dependency removal
  - Order detail pages (optional)
- **Total Progress:** ~80% complete

---

## 🔍 Files to Review

### Components Still Using SWR
- `features/admin/components/dashboard/dashboard-view.tsx`
- `features/admin/components/subscriptions/subscriptions-view.tsx`
- `features/admin/components/subscriptions/subscriptions-list.tsx`
- `features/admin/components/subscriptions/subscription-analytics.tsx`
- `features/account/components/subscription-management.tsx`
- `features/account/components/usage-dashboard.tsx`
- `app/(public)/pricing/pricing-interactive.tsx`
- `features/admin/components/orders/order-form.tsx`
- `shared/contexts/app-context.tsx`

### Hooks/Providers to Remove
- `shared/providers/swr-provider.tsx`
- `shared/hooks/use-swr-fetcher.ts`
- `shared/hooks/use-paginated-data.ts` (or refactor)

### Layout Files
- `app/layout.tsx` (remove SWRProvider)

---

## ⚠️ Critical: Dynamic Rendering Configuration

### Why `force-dynamic` is Required

All Server Component pages that use authentication functions (`requireServerAuth()`, `getServerUser()`, `requireServerAdmin()`) **MUST** include:

```typescript
export const dynamic = 'force-dynamic';
```

**Reason:** These functions use `headers()` to read the authorization token from request headers. The `headers()` function is a dynamic API that cannot be used during static generation. Without `force-dynamic`, Next.js will attempt to statically generate the page at build time and throw an error.

### Fixed Pages (December 2025)
- ✅ `/account` - Added `export const dynamic = 'force-dynamic'`
- ✅ `/admin/dashboard` - Added `export const dynamic = 'force-dynamic'`
- ✅ `/admin/orders` - Added `export const dynamic = 'force-dynamic'`
- ✅ `/admin/customers` - Added `export const dynamic = 'force-dynamic'`
- ✅ `/admin/contactmessages` - Added `export const dynamic = 'force-dynamic'`
- ✅ `/admin/subscriptions` - Already had `force-dynamic`

### Error Pattern
If you see this error during build:
```
Error: Dynamic server usage: Route /path couldn't be rendered statically because it used `headers`
```

**Solution:** Add `export const dynamic = 'force-dynamic';` at the top of the page file (after imports, before the component).

### When to Use `force-dynamic`
- ✅ Pages using `requireServerAuth()`, `getServerUser()`, `requireServerAdmin()`
- ✅ Pages using `headers()`, `cookies()`, or other dynamic APIs
- ✅ Pages that need request-specific data
- ❌ Static pages that don't need authentication
- ❌ Pages that can be pre-rendered at build time

---

**Last Updated:** December 2025  
**Status:** In Progress  
**Total Remaining:** ~20-25 hours of work

