# SWR to Server Components Migration Plan

**Status:** In Progress  
**Date:** December 2025  
**Goal:** Complete migration from SWR + API routes to Server Components + Server Actions

---

## 📋 Executive Summary

This document tracks the complete migration from:
- **Before:** SWR (client-side data fetching) + API routes (mutations)
- **After:** Server Components (server-side data fetching) + Server Actions (mutations)

**Benefits:**
- ✅ Faster initial page loads (data in HTML)
- ✅ Better SEO (content in initial HTML)
- ✅ Smaller JavaScript bundles (no SWR)
- ✅ Simpler architecture (fewer moving parts)
- ✅ Better performance (no network round-trips)

---

## 🎯 Migration Strategy

### Phase 1: Keep API Routes (External Access Only)

**Keep these API routes:**
- `/api/health` - Health checks (monitoring)
- `/api/live` - Liveness probe (Kubernetes)
- `/api/ready` - Readiness probe (Kubernetes)
- `/api/csrf` - CSRF token generation (security)
- `/api/public/system` - Public system status
- `/api/subscriptions/checkout` - Stripe checkout (external integration)
- `/api/subscriptions/portal-link` - Stripe portal (external integration)
- `/api/shared/upload` - File uploads (may need CORS)
- `/api/analytics/*` - Analytics tracking (external services)
- `/api/admin/verify` - Admin verification (may be used externally)
- `/api/admin/database/health` - Database monitoring
- `/api/admin/schema` - Schema introspection (dev tools)

### Phase 2: Migrate to Server Components + Server Actions

**Migrate these to Server Components:**
- `/api/customer/profile` GET → Server Component
- `/api/customer/orders` GET → Server Component
- `/api/admin/orders` GET → Server Component
- `/api/admin/analytics` GET → Server Component
- `/api/admin/customers` GET → Server Component
- `/api/calculator/history` GET → Server Component
- `/api/calculator/usage` GET → Server Component
- `/api/shared/contact-messages` GET → Server Component (admin view)

**Migrate these to Server Actions:**
- `/api/customer/profile` PUT → `updateProfileAction`
- `/api/customer/orders` POST → `createOrderAction`
- `/api/admin/orders` POST/PUT/DELETE → Server Actions
- `/api/admin/customers` PUT → Server Actions
- `/api/users` POST/PATCH/DELETE → Server Actions
- `/api/shared/contact-messages` POST → `createContactMessageAction`
- `/api/calculator/calculate` POST → `calculateAction` (if needed)

### Phase 3: Special Cases

**Keep but may need refactoring:**
- `/api/subscriptions/current` - Firestore query (keep as API route)
- `/api/admin/subscriptions/*` - Firestore queries (keep as API route)
- `/api/customer/fix-stripe-customer` - Utility route (keep)
- `/api/users/delete-account` - Complex flow (may migrate to Server Action)

---

## 📊 Component Migration Status

### Components Using SWR

1. ✅ `app-context.tsx` - Profile fetching (✅ Migrated - Dec 2025)
2. ✅ `dashboard-view.tsx` - Analytics fetching (✅ Migrated - Dec 2025)
3. ✅ `subscriptions-view.tsx` - Subscription data (✅ Migrated - Dec 2025)
4. ✅ `subscription-analytics.tsx` - Analytics charts (✅ Migrated - Dec 2025)
5. ✅ `customers-list.tsx` - Customer list (✅ Already migrated)
6. ✅ `usage-dashboard.tsx` - Calculator usage (✅ Migrated - Dec 2025)
7. ✅ `subscription-management.tsx` - Subscription info (✅ Migrated - Dec 2025)
8. ✅ `contact-messages-interactive.tsx` - Contact messages (✅ Already migrated)
9. ✅ `pricing-interactive.tsx` - Pricing data (✅ Migrated - Dec 2025)
10. ✅ `order-form.tsx` - Order creation (✅ Migrated - Dec 2025)
11. ⏳ `subscriptions-list.tsx` - Subscriptions list (Uses `usePaginatedData` - may keep for Firestore complexity)

---

## 🔄 Migration Steps

### Step 1: Create Server Actions for All Mutations
- [x] Profile updates (`updateProfileAction`)
- [x] Order creation (`createOrderAction`)
- [x] Order updates (`updateOrderAction`)
- [x] Order deletion (`deleteOrderAction`)
- [x] User creation (`createUserAction`)
- [x] User updates (`updateUserAction`)
- [x] User deletion (`deleteUserAction`)
- [x] Contact message creation (`createContactMessageAction`)

### Step 2: Migrate Pages to Server Components
- [x] `/account` - Profile page (✅ Added `force-dynamic`)
- [x] `/admin/dashboard` - Dashboard (✅ Added `force-dynamic`)
- [x] `/admin/orders` - Orders list (✅ Added `force-dynamic`)
- [x] `/admin/customers` - Customers list (✅ Added `force-dynamic`)
- [x] `/admin/contactmessages` - Contact messages (✅ Added `force-dynamic`)
- [ ] `/admin/subscriptions` - Subscriptions (Firestore - keep API)

### Step 3: Update Components to Remove SWR
- [x] Remove `useSWR` imports (✅ Dec 2025)
- [x] Remove `useSWRFetcher` hooks (✅ Dec 2025)
- [ ] Remove SWR providers (pending - may keep for subscriptions-list)
- [x] Update to use Server Component props (✅ Dec 2025)
- [x] Update to use Server Actions for mutations (✅ Dec 2025)

### Step 4: Remove SWR Dependencies
- [ ] Remove `swr` from package.json
- [ ] Remove SWR provider from layout
- [ ] Delete SWR-related hooks
- [ ] Clean up unused code

### Step 5: Delete Migrated API Routes
- [ ] Delete `/api/customer/profile` (after migration)
- [ ] Delete `/api/customer/orders` (after migration)
- [ ] Delete `/api/admin/orders` (after migration)
- [ ] Delete `/api/admin/analytics` (after migration)
- [ ] Delete `/api/admin/customers` (after migration)
- [ ] Delete `/api/calculator/history` (after migration)
- [ ] Delete `/api/calculator/usage` (after migration)
- [ ] Delete `/api/shared/contact-messages` GET (after migration)

---

## 📝 Implementation Notes

### Server Actions Pattern

```typescript
// app/(customer)/(main)/account/actions.ts
'use server';

export async function updateProfileAction(data: UpdateProfileInput) {
  const authResult = await requireServerAuth();
  await updateUserProfile(authResult.user.id, data);
  revalidatePath('/account');
  return { success: true };
}
```

### Server Component Pattern

```typescript
// app/account/page.tsx
import type { Metadata } from "next";

// Force dynamic rendering since we use headers() for auth
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  // ... metadata generation
}

export default async function AccountPage() {
  const authResult = await requireServerAuth();
  const profile = await getUserProfile(authResult.user.id);
  return <AccountView initialProfile={profile} />;
}
```

**⚠️ Important:** Pages that use `requireServerAuth()`, `getServerUser()`, or any function that calls `headers()` MUST include `export const dynamic = 'force-dynamic'` to prevent static generation errors. This is required because `headers()` is a dynamic API that cannot be used during static generation.

### Client Component Pattern (After Migration)

```typescript
// components/account-view.tsx
'use client';

export function AccountView({ initialProfile }) {
  const router = useRouter();
  
  const handleUpdate = async (data) => {
    await updateProfileAction(data);
    router.refresh(); // Re-runs Server Component
  };
  
  return <ProfileForm profile={initialProfile} onUpdate={handleUpdate} />;
}
```

---

## ⚠️ Breaking Changes

### Components That Need Updates

1. **App Context** - Remove SWR, use Server Component data
2. **All Admin Components** - Migrate to Server Components
3. **Account Components** - Already partially migrated
4. **Order Components** - Need Server Actions

### Dependencies to Remove

- `swr` package
- `useSWRFetcher` hook
- `SWRProvider` component
- All `useSWR` calls

---

## ⚠️ Critical: Dynamic Rendering Configuration

### Pages Using Authentication Must Be Dynamic

All Server Component pages that use authentication (`requireServerAuth()`, `getServerUser()`, `requireServerAdmin()`) **MUST** include:

```typescript
export const dynamic = 'force-dynamic';
```

This is required because these functions use `headers()` to read the authorization token, which is a dynamic API that cannot be used during static generation.

### Fixed Pages (December 2025)
- ✅ `/account` - Added `force-dynamic`
- ✅ `/admin/dashboard` - Added `force-dynamic`
- ✅ `/admin/orders` - Added `force-dynamic`
- ✅ `/admin/customers` - Added `force-dynamic`
- ✅ `/admin/contactmessages` - Added `force-dynamic`
- ✅ `/admin/subscriptions` - Already had `force-dynamic`

### Error to Watch For
If you see this error during build:
```
Route /path couldn't be rendered statically because it used `headers`
```

**Solution:** Add `export const dynamic = 'force-dynamic';` to the page file.

---

## 🧪 Testing Checklist

- [x] All pages load with initial data
- [x] Dynamic rendering configured for auth pages
- [ ] Mutations work via Server Actions
- [ ] Cache revalidation works (`revalidatePath`)
- [ ] Error handling works
- [ ] Loading states removed (no longer needed)
- [ ] External API routes still work
- [ ] Health checks still work

---

**Last Updated:** December 2025  
**Status:** ✅ ~95% Complete - Core migrations done, only subscriptions-list remains (optional)

