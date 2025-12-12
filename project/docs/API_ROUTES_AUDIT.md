# API Routes Audit - Unused Prisma Wrappers

## Summary

This document lists API routes that are **unused or can be migrated to server components/server actions** because they're just Prisma wrappers.

## ✅ Unused API Routes (Can be Migrated to Server Actions)

### 1. `/api/admin/customers` ❌ **UNUSED**

- **Status**: Already migrated to server actions (`/app/admin/customers/actions.ts`)
- **Previous Usage**: Was used in subscriptions-list via `usePaginatedData`, but customers page now uses server actions
- **Action**: Can be deleted or kept for backward compatibility temporarily

### 2. `/api/admin/analytics` ❌ **UNUSED**

- **Status**: Dashboard fetches data server-side using `getAnalyticsData()` service
- **Usage**: Not called from any frontend component
- **Action**: Can be deleted - dashboard uses server component data fetching

### 3. `/api/admin/schema` ❌ **UNUSED**

- **Status**: Developer page now uses `Prisma.dmmf` directly in server component
- **Previous Usage**: Was used in `prisma-introspection.ts` utility (server-side only)
- **Action**: Can be deleted - developer page uses Prisma DMMF directly

### 4. `/api/admin/orders/[id]` ❌ **UNUSED**

- **Status**: Not directly called from frontend
- **Usage**: Orders page uses server-side fetching
- **Action**: Can be migrated to server action if needed, or deleted if truly unused

### 5. `/api/users/customers-count` ❌ **UNUSED**

- **Status**: Dashboard fetches `getCustomersCount()` server-side
- **Usage**: Not called from any frontend component
- **Action**: Can be deleted - dashboard uses server component data fetching

### 6. `/api/customer/orders/total-revenue` ❌ **UNUSED**

- **Status**: Dashboard fetches `getRevenueData()` server-side
- **Usage**: Not called from any frontend component
- **Action**: Can be deleted - dashboard uses server component data fetching

### 7. `/api/customer/orders/by-session` ❌ **UNUSED**

- **Status**: Not directly called from frontend
- **Usage**: Payment success page might use it, but should use server actions
- **Action**: Can be migrated to server action

### 8. `/api/calculator/history` ✅ **DELETED**

- **Status**: Deleted - Account page uses server-side `getCalculationHistory()` directly
- **Previous Usage**: Not called from frontend
- **Action**: ✅ Deleted

### 9. `/api/calculator/types` ✅ **DELETED**

- **Status**: Deleted - Calculator uses `getAllCalculatorConfigs()` directly from constants
- **Previous Usage**: Not called from frontend
- **Action**: ✅ Deleted

### 10. `/api/calculator/usage` ✅ **MIGRATED**

- **Status**: Migrated to server action (`/app/(customer)/(main)/calculator/actions.ts`)
- **Previous Usage**: `features/calculator/hooks/use-calculator.ts` line 81
- **Action**: ✅ Migrated to `getCalculatorUsageAction`

### 11. `/api/calculator/export` ✅ **MIGRATED**

- **Status**: Migrated to server action (`/app/(customer)/(main)/calculator/actions.ts`)
- **Previous Usage**: `features/account/components/usage-dashboard.tsx` line 80
- **Action**: ✅ Migrated to `exportCalculatorDataAction`

## 🔄 API Routes That Should Stay (External Integrations/System Routes)

### External Integrations (Stripe, Firestore, etc.)

- `/api/subscriptions/checkout` - Stripe checkout integration
- `/api/subscriptions/portal-link` - Stripe portal (external Firebase Extension call)
- `/api/subscriptions/current` - Firestore query (external data source)
- `/api/admin/subscriptions` - Firestore query (external data source, used in subscriptions-list)

### System Routes

- `/api/csrf` - CSRF token generation (system)
- `/api/health` - Health check (system)
- `/api/live` - Liveness probe (system)
- `/api/ready` - Readiness probe (system)
- `/api/public/system` - Public system info (system)
- `/api/admin/verify` - Admin verification (auth system)
- `/api/admin/database/health` - Database health check (system)

### Analytics/Webhooks

- `/api/analytics/*` - Web vitals tracking (beacon API, external)
- `/api/shared/upload` - File upload (external storage)
- `/api/shared/emails` - Email sending (external service)

### Complex Operations

- `/api/calculator/calculate` - Complex calculation (might need to stay as API route)
- `/api/customer/orders/[orderId]` - Used in order-confirmation.tsx (could migrate to server action)

## 📋 Migration Priority

### High Priority (Unused, Safe to Delete)

1. `/api/admin/customers` - Already migrated
2. `/api/admin/analytics` - Dashboard uses server-side
3. `/api/admin/schema` - Developer page uses Prisma.dmmf directly
4. `/api/users/customers-count` - Dashboard uses server-side
5. `/api/customer/orders/total-revenue` - Dashboard uses server-side

### Medium Priority (Can Migrate to Server Actions)

6. `/api/admin/orders/[id]` - Migrate to server action
7. `/api/customer/orders/by-session` - Migrate to server action
10. `/api/customer/orders/[orderId]` - Migrate to server action

### ✅ Completed Migrations

8. `/api/calculator/usage` - ✅ Migrated to `getCalculatorUsageAction`
9. `/api/calculator/export` - ✅ Migrated to `exportCalculatorDataAction`
11. `/api/calculator/history` - ✅ Deleted (unused)
12. `/api/calculator/types` - ✅ Deleted (unused)

## 🎯 Next Steps

1. **Delete unused routes** (High Priority list)
2. **Migrate used routes** to server actions (Medium Priority list)
3. **Verify and clean up** (Low Priority list)
4. **Update frontend** to use server actions instead of API routes
5. **Remove API route imports** from frontend components
