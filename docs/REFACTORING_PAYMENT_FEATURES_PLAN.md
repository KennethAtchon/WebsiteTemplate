# Payment Features Refactoring Plan

## Overview

This plan outlines the refactoring of payment-related components and functionality to:
1. Keep `/payment/success` route for both subscriptions and orders
2. Conditionally render subscription vs order components based on URL parameters
3. Move all functional payment code to `/features/payments` directory for better organization

## Current State Analysis

### Current File Structure

```
project/
├── app/(customer)/(main)/payment/
│   ├── _components/
│   │   └── StripePaymentFallback.tsx          # Payment processing component
│   ├── cancel/
│   │   └── page.tsx                            # Cancel page (works for both)
│   ├── success/
│   │   ├── _components/
│   │   │   ├── order-creator.tsx              # Creates orders in Prisma
│   │   │   └── order-confirmation.tsx          # Shows order details
│   │   └── page.tsx                            # Success page (subscription-only currently)
│   └── page.tsx                                # Main payment page
│
└── features/
    └── payments/
        ├── services/
        │   ├── payment-service.ts              # Payment service (one-time orders)
        │   └── stripe-checkout.ts              # Stripe checkout utilities
        └── types/
            └── payment.types.ts                # Payment types
```

### Current Issues

1. **Success Page**: Hardcoded for subscriptions only, doesn't handle orders
2. **Component Location**: Payment components are in `/app` directory instead of `/features`
3. **No Subscription Success Component**: Subscription success UI is embedded in page.tsx
4. **Mixed Concerns**: Order components are in success page directory, not features

## Target Structure

```
project/
├── app/(customer)/(main)/payment/
│   ├── cancel/
│   │   └── page.tsx                            # Cancel page (works for both)
│   ├── success/
│   │   └── page.tsx                            # Success page (routes to components)
│   └── page.tsx                                # Main payment page
│
└── features/
    └── payments/
        ├── components/
        │   ├── payment-fallback.tsx            # Renamed from StripePaymentFallback
        │   ├── success/
        │   │   ├── subscription-success.tsx   # NEW: Subscription success component
        │   │   ├── order-creator.tsx          # Moved from app
        │   │   └── order-confirmation.tsx      # Moved from app
        │   └── shared/
        │       └── payment-layout.tsx          # NEW: Shared layout wrapper
        ├── hooks/
        │   ├── use-payment-success.ts          # NEW: Hook to determine payment type
        │   └── use-payment-session.ts          # NEW: Hook to fetch session details
        ├── services/
        │   ├── payment-service.ts              # Existing (one-time orders)
        │   └── stripe-checkout.ts              # Existing
        └── types/
            └── payment.types.ts                # Existing + new types
```

## Detailed Refactoring Steps

### Phase 1: Create New Directory Structure

#### Step 1.1: Create Feature Directories
- [ ] Create `features/payments/components/` directory
- [ ] Create `features/payments/components/success/` subdirectory
- [ ] Create `features/payments/components/shared/` subdirectory
- [ ] Create `features/payments/hooks/` directory

#### Step 1.2: Create New Types
- [ ] Add payment success types to `features/payments/types/payment.types.ts`:
  ```typescript
  export type PaymentSuccessType = 'subscription' | 'order';
  
  export interface PaymentSuccessParams {
    type?: PaymentSuccessType;
    session_id?: string;
    order_id?: string;
  }
  
  export interface SubscriptionSuccessData {
    sessionId: string;
    tier?: string;
    billingCycle?: string;
  }
  
  export interface OrderSuccessData {
    sessionId: string;
    orderId: string;
  }
  ```

### Phase 2: Create New Components

#### Step 2.1: Create Subscription Success Component
- [ ] Create `features/payments/components/success/subscription-success.tsx`
  - Extract subscription success UI from current `page.tsx`
  - Accept `SubscriptionSuccessData` as props
  - Include "Welcome to CalcPro!" messaging
  - Show subscription activation confirmation
  - Include quick actions (calculator, account links)

#### Step 2.2: Create Payment Success Hook
- [ ] Create `features/payments/hooks/use-payment-success.ts`
  - Parse URL search params (`type`, `session_id`, `order_id`)
  - Determine payment type (subscription vs order)
  - Return `{ type: PaymentSuccessType | null, sessionId: string | null, orderId: string | null }`
  - Handle edge cases (missing params, invalid combinations)

#### Step 2.3: Create Payment Session Hook (Optional)
- [ ] Create `features/payments/hooks/use-payment-session.ts`
  - Fetch Stripe session details if needed
  - Extract metadata (tier, billing cycle, etc.)
  - Return session data for display

#### Step 2.4: Create Shared Payment Layout Component
- [ ] Create `features/payments/components/shared/payment-layout.tsx`
  - Wraps payment pages with NavBar and FooterCustom
  - Provides consistent layout structure
  - Accepts children and optional title/description

### Phase 3: Move Existing Components

#### Step 3.1: Move OrderCreator Component
- [ ] Move `app/(customer)/(main)/payment/success/_components/order-creator.tsx`
  - To: `features/payments/components/success/order-creator.tsx`
- [ ] Update imports in moved file:
  - Update relative imports to use `@/features/payments/...`
  - Keep existing functionality intact
- [ ] Update all references to OrderCreator:
  - Search codebase for imports
  - Update import paths

#### Step 3.2: Move OrderConfirmation Component
- [ ] Move `app/(customer)/(main)/payment/success/_components/order-confirmation.tsx`
  - To: `features/payments/components/success/order-confirmation.tsx`
- [ ] Update imports in moved file
- [ ] Update all references to OrderConfirmation

#### Step 3.3: Move StripePaymentFallback Component
- [ ] Move `app/(customer)/(main)/payment/_components/StripePaymentFallback.tsx`
  - To: `features/payments/components/payment-fallback.tsx` (rename)
- [ ] Update imports in moved file
- [ ] Update all references to StripePaymentFallback
- [ ] Update component name from `StripePaymentFallback` to `PaymentFallback`

### Phase 4: Refactor Success Page

#### Step 4.1: Update Success Page Logic
- [ ] Refactor `app/(customer)/(main)/payment/success/page.tsx`:
  ```typescript
  "use client";
  
  import { usePaymentSuccess } from '@/features/payments/hooks/use-payment-success';
  import { SubscriptionSuccess } from '@/features/payments/components/success/subscription-success';
  import { OrderCreator } from '@/features/payments/components/success/order-creator';
  import { OrderConfirmation } from '@/features/payments/components/success/order-confirmation';
  import { PaymentLayout } from '@/features/payments/components/shared/payment-layout';
  
  export default function PaymentSuccessPage() {
    const { type, sessionId, orderId } = usePaymentSuccess();
    
    // Show loading state while determining type
    if (!type || !sessionId) {
      return (
        <PaymentLayout>
          <div>Loading...</div>
        </PaymentLayout>
      );
    }
    
    // Render subscription success
    if (type === 'subscription') {
      return (
        <PaymentLayout>
          <SubscriptionSuccess sessionId={sessionId} />
        </PaymentLayout>
      );
    }
    
    // Render order flow (creator → confirmation)
    if (type === 'order') {
      // If order_id exists, show confirmation
      if (orderId) {
        return (
          <PaymentLayout>
            <OrderConfirmation orderId={orderId} />
          </PaymentLayout>
        );
      }
      
      // Otherwise, show order creator
      return (
        <PaymentLayout>
          <OrderCreator sessionId={sessionId} />
        </PaymentLayout>
      );
    }
    
    // Fallback for unknown type
    return (
      <PaymentLayout>
        <div>Invalid payment type</div>
      </PaymentLayout>
    );
  }
  ```

#### Step 4.2: Handle URL Parameter Detection
- [ ] Logic for determining payment type:
  - If `type=subscription` → subscription flow
  - If `order_id` exists → order confirmation
  - If `session_id` exists without `type` → check Stripe session mode
  - Default to order flow if ambiguous (for backward compatibility)

### Phase 5: Update All References

#### Step 5.1: Update Import Statements
- [ ] Search for all imports of moved components:
  ```bash
  # Find all files importing moved components
  grep -r "OrderCreator\|OrderConfirmation\|StripePaymentFallback" project/
  ```
- [ ] Update import paths in:
  - API routes (if any)
  - Other pages/components
  - Test files

#### Step 5.2: Update Cancel Page (if needed)
- [ ] Review `app/(customer)/(main)/payment/cancel/page.tsx`
- [ ] Ensure it works for both subscription and order cancellations
- [ ] Update messaging if needed to be generic

### Phase 6: Update Success URL Redirects

#### Step 6.1: Update Subscription Checkout
- [ ] Update `app/api/subscriptions/checkout/route.ts`:
  - Ensure `success_url` includes `type=subscription` parameter
  - Current: `?type=subscription&session_id={CHECKOUT_SESSION_ID}` ✅ (already correct)

#### Step 6.2: Update One-Time Order Checkout
- [ ] Update `features/payments/services/stripe-checkout.ts`:
  - Ensure `success_url` includes `type=order` parameter (or omit type for backward compat)
  - Current: `/payment/success` → Should be: `/payment/success?type=order&session_id={CHECKOUT_SESSION_ID}`
- [ ] Update `features/payments/services/payment-service.ts`:
  - Update success URL to include `type=order` parameter

#### Step 6.3: Update Payment Fallback Component
- [ ] Update `features/payments/components/payment-fallback.tsx`:
  - Ensure success URL includes `type=order` parameter

### Phase 7: Testing & Validation

#### Step 7.1: Test Subscription Flow
- [ ] Test subscription checkout → success page
- [ ] Verify subscription success component renders correctly
- [ ] Verify no order is created in Prisma
- [ ] Verify subscription is created in Firestore

#### Step 7.2: Test Order Flow
- [ ] Test one-time order checkout → success page
- [ ] Verify OrderCreator component renders and creates order
- [ ] Verify OrderConfirmation component renders after order creation
- [ ] Verify order is created in Prisma
- [ ] Verify no subscription is created in Firestore

#### Step 7.3: Test Edge Cases
- [ ] Test success page with missing parameters
- [ ] Test success page with invalid parameters
- [ ] Test backward compatibility (old URLs without `type` parameter)
- [ ] Test cancel page for both flows

### Phase 8: Documentation Updates

#### Step 8.1: Update Architecture Documentation
- [ ] Update `docs/ARCHITECTURE_SUBSCRIPTIONS_VS_ORDERS.md`:
  - Document that `/payment/success` handles both types
  - Explain conditional rendering logic
  - Update sequence diagrams if needed

#### Step 8.2: Update Component Documentation
- [ ] Add JSDoc comments to new components
- [ ] Document component props and usage
- [ ] Document hooks and their return values

## Implementation Order

### Recommended Sequence

1. **Phase 1** - Create directory structure (foundation)
2. **Phase 2** - Create new components (subscription success, hooks)
3. **Phase 3** - Move existing components (preserve functionality)
4. **Phase 4** - Refactor success page (integrate everything)
5. **Phase 5** - Update references (ensure nothing breaks)
6. **Phase 6** - Update redirect URLs (ensure correct routing)
7. **Phase 7** - Test thoroughly (validate everything works)
8. **Phase 8** - Update docs (document changes)

## File Movement Summary

### Files to Move

| From | To | Notes |
|------|-----|-------|
| `app/(customer)/(main)/payment/_components/StripePaymentFallback.tsx` | `features/payments/components/payment-fallback.tsx` | Rename component |
| `app/(customer)/(main)/payment/success/_components/order-creator.tsx` | `features/payments/components/success/order-creator.tsx` | Keep functionality |
| `app/(customer)/(main)/payment/success/_components/order-confirmation.tsx` | `features/payments/components/success/order-confirmation.tsx` | Keep functionality |

### Files to Create

| Path | Purpose |
|------|---------|
| `features/payments/components/success/subscription-success.tsx` | Subscription success UI |
| `features/payments/components/shared/payment-layout.tsx` | Shared layout wrapper |
| `features/payments/hooks/use-payment-success.ts` | Payment type detection hook |
| `features/payments/hooks/use-payment-session.ts` | Session data hook (optional) |

### Files to Modify

| Path | Changes |
|------|---------|
| `app/(customer)/(main)/payment/success/page.tsx` | Complete refactor for conditional rendering |
| `features/payments/services/stripe-checkout.ts` | Update success URL to include `type=order` |
| `features/payments/services/payment-service.ts` | Update success URL to include `type=order` |
| `features/payments/types/payment.types.ts` | Add new types for success handling |

## Breaking Changes

### None Expected
- All existing functionality preserved
- URLs remain the same (`/payment/success`)
- Components maintain same props/interfaces
- Only internal organization changes

### Migration Notes
- Old URLs without `type` parameter will default to order flow (backward compatible)
- Component imports will need updating (automated via search/replace)

## Rollback Plan

If issues arise:
1. Keep old components in place until new ones are fully tested
2. Use feature flags if needed to toggle between old/new implementations
3. Git branches allow easy rollback of changes

## Success Criteria

✅ All payment components moved to `/features/payments`  
✅ Success page handles both subscriptions and orders  
✅ Conditional rendering works based on URL parameters  
✅ No functionality lost during refactoring  
✅ All tests pass  
✅ Documentation updated  
✅ Code is cleaner and better organized  

## Estimated Effort

- **Phase 1-2**: 2-3 hours (setup + new components)
- **Phase 3**: 1-2 hours (moving components)
- **Phase 4**: 2-3 hours (refactoring success page)
- **Phase 5-6**: 1-2 hours (updating references + URLs)
- **Phase 7**: 2-3 hours (testing)
- **Phase 8**: 1 hour (documentation)

**Total**: ~10-15 hours

## Notes

- Consider creating a shared `PaymentSuccessWrapper` component that handles the conditional logic
- The `use-payment-session.ts` hook is optional but could be useful for fetching Stripe session metadata
- Consider adding error boundaries around payment components
- May want to add loading states while determining payment type
- Consider adding analytics tracking for success page views by type

