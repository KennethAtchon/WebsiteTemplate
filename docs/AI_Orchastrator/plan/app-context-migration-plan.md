# App Context Migration Plan

## Executive Summary

**Goal**: Migrate entire codebase to use `@project/shared/contexts/app-context.tsx` and eliminate redundancy in authentication and profile data management.

**Scope**: 
- **36 files** using `useAuth()` need migration to `useApp()`
- **2 files** manually fetching profile data need to use context
- **2 endpoints** with overlapping functionality need consolidation decision

**Impact**: 
- Eliminates duplicate API calls for profile data
- Centralizes auth and profile state management
- Reduces code duplication across components
- Improves consistency in loading/error state handling

**Estimated Time**: 6-9 hours

---

## Overview

This document outlines the comprehensive plan to migrate the codebase to use `@project/shared/contexts/app-context.tsx` throughout and eliminate redundancy. The `app-context` provides unified access to authentication state, user profile data, and related methods, consolidating Firebase auth with user profile data from the API.

## Current State Analysis

### App Context Capabilities

The `app-context.tsx` provides:
- **Auth State**: `user`, `authLoading`, `isAuthenticated`
- **Profile State**: `profile`, `profileLoading`, `profileError`
- **Auth Methods**: `signIn`, `signUp`, `signInWithGoogle`, `logout`
- **Profile Methods**: `refreshProfile`, `updateProfile`
- **Computed Values**: `isAdmin` (based on `profile.role === "admin"`)

### Endpoint Analysis

#### `/api/customer/profile` (GET) - **UNIFIED ENDPOINT**
- **Location**: `project/app/api/customer/profile/route.ts`
- **Returns**: `{ profile: { id, name, email, phone, address, role, timezone, createdAt, updatedAt }, isOAuthUser: boolean }`
- **Used by**: `app-context.tsx`, `profile-editor.tsx`
- **Rate Limit**: `customer`
- **Additional**: Includes `isOAuthUser` flag, timestamps, `role`, and `timezone`

#### `/api/customer/profile` (PUT)
- **Location**: `project/app/api/customer/profile/route.ts`
- **Updates**: Profile fields with email change handling for OAuth users
- **Returns**: `{ message, profile: { id, name, email, phone, address, timezone, createdAt, updatedAt } }`
- **Used by**: `app-context.tsx` (via `updateProfile` method), `profile-editor.tsx`

**Endpoint Consolidation**: 
- ✅ **COMPLETED**: `/api/users/me` endpoint has been **DELETED**
- ✅ `/api/customer/profile` now includes all fields (`role`, `timezone`) previously in `/api/users/me`
- ✅ `app-context.tsx` updated to use `/api/customer/profile` and handle response structure `{ profile: {...}, isOAuthUser }`
- ✅ `settings-interactive.tsx` updated to use `app-context` instead of direct API calls

---

## Migration Strategy

### Phase 1: Replace `useAuth()` with `useApp()`

Replace all direct `useAuth()` calls with `useApp()` to access auth state and methods through the unified context.

### Phase 2: Eliminate Manual Profile Fetching

Remove redundant profile fetching where `app-context` already provides the data.

### Phase 3: Extend App Context (if needed)

Add support for extended profile data (isOAuthUser, timestamps) if required by components.

---

## Detailed File-by-File Migration Plan

### 1. Authentication Components

#### `project/features/auth/components/user-button.tsx`
- **Current**: Uses `useAuth()` for `user`, `loading`, `logout`
- **Change**: Replace with `useApp()` 
- **Lines to change**: 
  - Line 3: Import change
  - Line 37: `const { user, loading, logout } = useAuth()` → `const { user, authLoading: loading, logout } = useApp()`
- **Notes**: Can also use `profile` from context for user display name/email if Firebase user data is insufficient

#### `project/features/auth/components/auth-guard.tsx`
- **Current**: Uses `useAuth()` for `user`, `loading`; uses `useAuthenticatedFetch()` for admin verification
- **Change**: Replace `useAuth()` with `useApp()`
- **Lines to change**:
  - Line 5: Import change
  - Line 63: `const { user, loading } = useAuth()` → `const { user, authLoading: loading } = useApp()`
- **Notes**: Keep `useAuthenticatedFetch()` for admin verification API call (not profile-related)

---

### 2. Layout Components

#### `project/shared/components/layout/navbar.tsx`
- **Current**: Uses `useAuth()` for `user` to determine navigation links
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 9: Import change
  - Line 45: `const { user } = useAuth()` → `const { user } = useApp()`
- **Notes**: Can use `isAuthenticated` from context instead of `!!user`

#### `project/shared/components/layout/footer-custom.tsx`
- **Current**: Uses `useAuth()` for `user`
- **Change**: Replace with `useApp()`
- **Lines to change**: Check file for exact usage pattern
- **Notes**: Verify what auth state is needed

---

### 3. Auth Pages

#### `project/app/(customer)/(auth)/sign-in/page.tsx`
- **Current**: Uses `useAuth()` for `signIn`, `signInWithGoogle`, `user`, `authLoading`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 10: Import change
  - Line 39: `const { signIn, signInWithGoogle, user, loading: authLoading } = useAuth()` → `const { signIn, signInWithGoogle, user, authLoading } = useApp()`
- **Notes**: All methods available in app-context

#### `project/app/(customer)/(auth)/sign-up/page.tsx`
- **Current**: Uses `useAuth()` for `signUp`, `signInWithGoogle`, `user`, `authLoading`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 10: Import change
  - Line 49: `const { signUp, signInWithGoogle, user, loading: authLoading } = useAuth()` → `const { signUp, signInWithGoogle, user, authLoading } = useApp()`
- **Notes**: All methods available in app-context

---

### 4. Account Components

#### `project/features/account/components/profile-editor.tsx`
- **Current**: 
  - Uses `useAuth()` for `user`
  - Uses `useAuthenticatedFetch()` to fetch `/api/customer/profile`
  - Manages own loading/error states
- **Change**: 
  - Replace `useAuth()` with `useApp()`
  - Use `profile` from context for basic data
  - Keep manual fetch for extended data (`isOAuthUser`, `notes`, `createdAt`, `updatedAt`) OR extend app-context
- **Lines to change**:
  - Line 10: Import change
  - Line 70: `const { user } = useAuth()` → `const { user, profile: basicProfile, profileLoading, profileError } = useApp()`
  - Lines 86-112: Modify `fetchProfile` to use context profile as base, only fetch extended fields if needed
- **Notes**: 
  - This component needs `notes` field which isn't in `/api/users/me`
  - Needs `isOAuthUser` flag
  - Needs `createdAt`, `updatedAt` timestamps
  - **Decision needed**: Extend app-context to support extended profile or keep hybrid approach

#### `project/features/account/components/subscription-management.tsx`
- **Current**: Uses `useAuth()` for `user` to check authentication
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 22: Import change
  - Line 38: `const { user } = useAuth()` → `const { user } = useApp()`
- **Notes**: Simple replacement

#### `project/features/account/components/usage-dashboard.tsx`
- **Current**: Uses `useAuth()` for `user`
- **Change**: Replace with `useApp()`
- **Lines to change**: Check file for exact usage
- **Notes**: Verify what auth state is needed

---

### 5. Admin Components

#### `project/features/admin/components/dashboard/dashboard-view.tsx`
- **Current**: 
  - Uses `useAuth()` for `user`, `authLoading`
  - Uses `authenticatedFetchJson` directly (not hook)
- **Change**: 
  - Replace `useAuth()` with `useApp()`
  - Can use `profile` from context if user data needed
- **Lines to change**:
  - Line 30: Import change
  - Line 239: `const { user, loading: authLoading } = useAuth()` → `const { user, authLoading } = useApp()`
- **Notes**: Dashboard fetches metrics, not profile data, so keep authenticatedFetchJson usage

#### `project/features/admin/components/subscriptions/subscriptions-view.tsx`
- **Current**: Uses `useAuth()` for `user`, `authLoading`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 24: Import change
  - Line 44: Check exact usage pattern
- **Notes**: Verify what auth state is needed

#### `project/app/admin/settings/settings-interactive.tsx`
- **Status**: ✅ **COMPLETED**
- **Changes Made**: 
  - ✅ Replaced `useAuthenticatedFetch()` with `useApp()`
  - ✅ Removed manual `/api/users/me` fetch logic
  - ✅ Now uses `profile`, `profileLoading`, `profileError` from context
  - ✅ Uses `updateProfile` method from context for updates
  - ✅ Form initialization now uses `profile` from context via `useEffect`
- **Notes**: 
  - Password updates may need separate endpoint (TODO added in code)
  - All profile fields now managed through app-context

---

### 6. Payment Components

#### `project/features/payments/components/checkout/subscription-checkout.tsx`
- **Current**: Uses `useAuth()` for `user`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 32: Import change
  - Line 50: Check exact usage pattern
- **Notes**: Verify what auth state is needed

#### `project/features/payments/components/checkout/order-checkout.tsx`
- **Current**: Uses `useAuth()` for `user`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 29: Import change
  - Line 53: Check exact usage pattern
- **Notes**: Verify what auth state is needed

#### `project/features/payments/components/success/order-creator.tsx`
- **Current**: Uses `useAuth()` for `user`, `authLoading`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 28: Import change
  - Line 38: Check exact usage pattern
- **Notes**: Verify what auth state is needed

#### `project/features/payments/components/success/order-confirmation.tsx`
- **Current**: Uses `useAuth()` for `user`, `authLoading`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 6: Import change
  - Line 71: Check exact usage pattern
- **Notes**: Verify what auth state is needed

---

### 7. Calculator Components

#### `project/features/calculator/hooks/use-calculator.ts`
- **Current**: Uses `useAuth()` for `user`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 12: Import change
  - Line 45: Check exact usage pattern
- **Notes**: Verify what auth state is needed

#### `project/app/(customer)/(main)/calculator/calculator-interactive.tsx`
- **Current**: Uses `useAuth()` for `user`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 12: Import change
  - Line 39: Check exact usage pattern
- **Notes**: Verify what auth state is needed

---

### 8. Interactive Pages

#### `project/app/(customer)/(main)/checkout/checkout-interactive.tsx`
- **Current**: Uses `useAuth()` for `user`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 14: Import change
  - Line 37: Check exact usage pattern
- **Notes**: Verify what auth state is needed

#### `project/app/(public)/pricing/pricing-interactive.tsx`
- **Current**: Uses `useAuth()` for `user`
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 16: Import change
  - Line 51: Check exact usage pattern
- **Notes**: Verify what auth state is needed

---

### 9. Admin Interactive Pages

#### `project/app/admin/contactmessages/contact-messages-interactive.tsx`
- **Current**: Uses `useAuthenticatedFetch()`
- **Change**: Keep `useAuthenticatedFetch()` if used for non-profile API calls
- **Lines to change**: Verify usage - if only for profile, migrate to app-context
- **Notes**: Check what data is being fetched

#### `project/app/admin/developer/developer-interactive.tsx`
- **Current**: Uses `useAuthenticatedFetch()`
- **Change**: Keep `useAuthenticatedFetch()` if used for non-profile API calls
- **Lines to change**: Verify usage
- **Notes**: Check what data is being fetched

#### `project/app/admin/developer/page.tsx`
- **Current**: Uses `useAuthenticatedFetch()`
- **Change**: Keep `useAuthenticatedFetch()` if used for non-profile API calls
- **Lines to change**: Verify usage
- **Notes**: Check what data is being fetched

---

### 10. Hooks

#### `project/features/auth/hooks/use-authenticated-fetch.ts`
- **Current**: Uses `useAuth()` for `user` to check authentication
- **Change**: Replace with `useApp()`
- **Lines to change**:
  - Line 2: Import change
  - Line 14: `const { user } = useAuth()` → `const { user } = useApp()`
- **Notes**: This hook is still needed for authenticated API calls, just needs auth state from app-context

---

## Endpoint Consolidation Analysis

### Current Endpoints

1. **`/api/customer/profile`** (GET) - **UNIFIED ENDPOINT**
   - Returns: `{ profile: { id, name, email, phone, address, role, timezone, createdAt, updatedAt }, isOAuthUser: boolean }`
   - Used by: `app-context.tsx`, `profile-editor.tsx`, `settings-interactive.tsx`
   - Rate limit: `customer`
   - **Includes all fields**: `role`, `timezone`, `isOAuthUser`, timestamps

2. **`/api/customer/profile`** (PUT)
   - Updates profile with email change handling
   - Used by: `app-context.tsx` (via `updateProfile`), `profile-editor.tsx`
   - Rate limit: `customer`

### Consolidation Status

- ✅ **COMPLETED**: `/api/users/me` endpoint has been **DELETED**
- ✅ `/api/customer/profile` now includes all fields (`role`, `timezone`) previously only in `/api/users/me`
- ✅ `app-context.tsx` updated to use `/api/customer/profile` and handle response structure
- ✅ All profile data now comes from single unified endpoint
- ✅ No more endpoint redundancy

---

## Migration Checklist

### Phase 1: Replace useAuth() with useApp()

- [ ] `project/features/auth/components/user-button.tsx`
- [ ] `project/features/auth/components/auth-guard.tsx`
- [ ] `project/shared/components/layout/navbar.tsx`
- [ ] `project/shared/components/layout/footer-custom.tsx`
- [ ] `project/app/(customer)/(auth)/sign-in/page.tsx`
- [ ] `project/app/(customer)/(auth)/sign-up/page.tsx`
- [ ] `project/features/account/components/subscription-management.tsx`
- [ ] `project/features/account/components/usage-dashboard.tsx`
- [ ] `project/features/admin/components/dashboard/dashboard-view.tsx`
- [ ] `project/features/admin/components/subscriptions/subscriptions-view.tsx`
- [ ] `project/features/payments/components/checkout/subscription-checkout.tsx`
- [ ] `project/features/payments/components/checkout/order-checkout.tsx`
- [ ] `project/features/payments/components/success/order-creator.tsx`
- [ ] `project/features/payments/components/success/order-confirmation.tsx`
- [ ] `project/features/calculator/hooks/use-calculator.ts`
- [ ] `project/app/(customer)/(main)/calculator/calculator-interactive.tsx`
- [ ] `project/app/(customer)/(main)/checkout/checkout-interactive.tsx`
- [ ] `project/app/(public)/pricing/pricing-interactive.tsx`
- [ ] `project/features/auth/hooks/use-authenticated-fetch.ts`

### Phase 2: Eliminate Manual Profile Fetching

- [x] `project/app/admin/settings/settings-interactive.tsx` - ✅ **COMPLETED** - Now uses `profile` from context
- [ ] `project/features/account/components/profile-editor.tsx` - Use `profile` from context for basic data, keep extended fetch if needed

### Phase 3: Update Imports

- [ ] Replace all `import { useAuth } from "@/features/auth/components/firebase-provider"` with `import { useApp } from "@/shared/contexts/app-context"`
- [ ] Update all destructured variables (`loading` → `authLoading`, etc.)

### Phase 4: Testing

- [ ] Test authentication flows (sign in, sign up, sign out)
- [ ] Test profile loading and display
- [ ] Test profile updates
- [ ] Test admin routes and guards
- [ ] Test payment flows
- [ ] Test calculator access
- [ ] Verify no duplicate API calls for profile data

---

## Implementation Notes

1. **Import Path**: All files should import from `@/shared/contexts/app-context` instead of `@/features/auth/components/firebase-provider`

2. **Variable Names**: 
   - `loading` from `useAuth()` → `authLoading` from `useApp()`
   - `user` remains the same
   - New: `profile`, `profileLoading`, `profileError`, `isAuthenticated`, `isAdmin`

3. **Method Names**: All auth methods (`signIn`, `signUp`, `signInWithGoogle`, `logout`) remain the same

4. **Profile Updates**: Use `updateProfile()` method from context instead of manual API calls

5. **Loading States**: Use `profileLoading` from context instead of managing own state

6. **Error Handling**: Use `profileError` from context instead of managing own error state

---

## Files That Should NOT Be Changed

- `project/shared/contexts/app-context.tsx` - This is the source of truth
- `project/features/auth/components/firebase-provider.tsx` - Still needed by app-context internally
- `project/app/layout.tsx` - Already correctly uses both providers
- Documentation files in `docs/` - Update separately if needed

---

## Risk Assessment

### Low Risk
- Simple `useAuth()` → `useApp()` replacements
- Components that only check `user` existence

### Medium Risk
- Components that use `loading` state (need to change to `authLoading`)
- Components that manage profile fetching (need to refactor to use context)

### High Risk
- `settings-interactive.tsx` - Major refactor of fetch logic
- `profile-editor.tsx` - Needs extended profile data, may need hybrid approach
- `auth-guard.tsx` - Critical security component, needs careful testing

---

## Success Criteria

1. ✅ No direct `useAuth()` imports from `firebase-provider` (except in app-context itself)
2. ✅ No manual fetching of `/api/users/me` (except in app-context)
3. ✅ All components use `profile` from context when available
4. ✅ Reduced API calls for profile data (single source in context)
5. ✅ Consistent loading/error state handling across components
6. ✅ All tests passing
7. ✅ No performance regressions

---

## Post-Migration Cleanup

1. Consider deprecating `/api/customer/profile` GET if all consumers use app-context
2. Update documentation to reflect app-context usage
3. Add TypeScript types export from app-context for better DX
4. Consider adding profile update optimistic updates in context
5. Add profile refresh triggers on relevant actions (e.g., after profile update)

---

## Timeline Estimate

- **Phase 1** (useAuth → useApp): ~2-3 hours
- **Phase 2** (Eliminate profile fetching): ~2-3 hours  
- **Phase 3** (Testing & fixes): ~2-3 hours
- **Total**: ~6-9 hours

---

*Last Updated: [Current Date]*
*Status: Planning Phase*
