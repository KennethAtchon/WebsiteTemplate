# Subscription Portal-Only Refactor Plan

## Overview

**Goal:** Remove all upgrade/downgrade logic from pricing pages and components. All subscription plan changes must go through Stripe Customer Portal. Pricing page should only be used for NEW subscriptions (users without existing subscriptions).

**Rationale:** 
- Prevents duplicate subscriptions
- Ensures proper subscription modification (not creation)
- Centralizes subscription management in Stripe Portal
- Better UX - users manage everything in one place

**Status:** 🟡 Planning

---

## Architecture Changes

### Current Flow (PROBLEMATIC)
```
User with subscription → Clicks "Upgrade" → /pricing → /checkout → Creates NEW subscription ❌
User with subscription → Visits /pricing → Sees pricing cards → Can create duplicate subscription ❌
```

### New Flow (CORRECT)
```
User with subscription → Clicks "Upgrade" anywhere → Redirects to Stripe Portal ✅
User with subscription → Visits /pricing → Sees pricing page, but buttons go to Portal ✅
User without subscription → Clicks "Get Started" → /pricing → /checkout → Creates NEW subscription ✅
User without subscription → Visits /pricing → Sees pricing cards → Can create new subscription ✅
```

**Key Principles:**
1. If user has an active subscription, ALL upgrade buttons/links redirect to Stripe Customer Portal
2. Pricing page is always accessible - no redirects away from it
3. Pricing buttons intelligently route: Portal if subscription exists, Checkout if not
4. Portal link is cached in AppContext to avoid repeated fetches

---

## Files to Modify

### 1. Core Components

#### 1.1 `project/shared/components/saas/PricingCard.tsx`
**Current Issues:**
- Lines 45-73: `getActionType()` function determines upgrade/downgrade/switch-billing
- Lines 77-92: `getButtonText()` returns "Upgrade", "Downgrade", "Switch to Annual/Monthly"
- Lines 94-99: `getButtonVariant()` handles downgrade styling
- Line 236: Always redirects to `/checkout` regardless of subscription status
- Lines 228-229: Special styling for non-downgrade actions

**Changes Required:**
- ✅ Remove `getActionType()` function entirely
- ✅ Remove `currentTier` and `currentBillingCycle` props (no longer needed)
- ✅ **ADD:** Check subscription status (use `useSubscription` hook or app context)
- ✅ **ADD:** Button logic: If user has subscription → Go to portal, If not → Go to checkout
- ✅ Remove upgrade/downgrade/switch-billing logic
- ✅ Button text: "Manage Subscription" if has subscription, "Get Started" if not
- ✅ Remove `onSelect` prop if not used elsewhere
- ✅ Simplify `getButtonVariant()` - only "default" or "outline"

**New Interface:**
```typescript
interface PricingCardProps {
  tier: SubscriptionTierConfig;
  tierKey: string;
  isPopular?: boolean;
  // REMOVED: currentTier?: string | null;
  // REMOVED: currentBillingCycle?: "monthly" | "annual" | null;
  // REMOVED: onSelect?: (tierKey: string) => void;
}
```

**New Logic:**
```typescript
const { role } = useSubscription();
const { portalUrl, isLoading: portalLoading } = usePortalLink();
const hasSubscription = !!role;

const handleButtonClick = () => {
  if (hasSubscription) {
    // Use cached portal link from SWR
    if (portalUrl) {
      window.location.href = portalUrl;
    }
    // If loading, button will be disabled
  } else {
    // Go to checkout for new subscription
    window.location.href = `/checkout?tier=${tierKey}&billing=${tier.billingCycle}`;
  }
};
```

---

#### 1.2 `project/app/(public)/pricing/page.tsx`
**Current Issues:**
- Server component - no subscription check needed here
- Users with subscriptions can access pricing page (this is OK - they'll see it but buttons go to portal)

**Changes Required:**
- ✅ **NO CHANGES NEEDED** - Pricing page remains accessible to everyone
- ✅ Buttons in `PricingCard` will handle routing (portal if subscription, checkout if not)
- ✅ Page can remain as-is since routing logic is in child components

---

#### 1.3 `project/app/(public)/pricing/pricing-interactive.tsx`
**Current Issues:**
- Lines 191-195: Accepts `initialTier` and `initialCurrentBillingCycle` props
- Lines 201-204: State for `currentTier` and `currentBillingCycle`
- Lines 206-227: SWR fetch to `/api/subscriptions/current` to detect existing subscription
- Lines 230-245: `useEffect` to update state when subscription data loads
- Lines 262-265: Passes `currentTier` and `currentBillingCycle` to `PricingCards`

**Changes Required:**
- ✅ Remove `initialTier` and `initialCurrentBillingCycle` props (no longer needed)
- ✅ Remove `currentTier` and `currentBillingCycle` state (no longer needed)
- ✅ **REMOVE** SWR fetch to `/api/subscriptions/current` (not needed here - `PricingCard` will check)
- ✅ Remove `useEffect` that updates state from subscription data
- ✅ Remove `currentTier` and `currentBillingCycle` from `PricingCards` props
- ✅ Simplify component - only manages billing cycle toggle

**New Interface:**
```typescript
interface PricingInteractiveProps {
  initialBillingCycle?: "monthly" | "annual";
  // REMOVED: initialTier?: string | null;
  // REMOVED: initialCurrentBillingCycle?: "monthly" | "annual" | null;
}
```

**New Logic:**
```typescript
// Simplified - no subscription checking here
// PricingCard components will handle their own routing logic
```

---

#### 1.4 `project/features/subscriptions/components/manage-subscription-button.tsx`
**Current Issues:**
- Fetches portal link every time button is clicked
- No caching - repeated API calls

**Changes Required:**
- ✅ Use `usePortalLink()` hook instead of direct fetch
- ✅ SWR will cache and deduplicate requests automatically
- ✅ Show loading state from hook
- ✅ Handle errors from hook

**New Logic:**
```typescript
const { portalUrl, isLoading: portalLoading, error: portalError } = usePortalLink();

const handleClick = async () => {
  if (loading || disabled || portalLoading) return;
  
  if (portalError) {
    alert(t("subscription_manage_failed"));
    return;
  }
  
  if (portalUrl) {
    window.location.href = portalUrl;
  } else {
    // Portal URL not ready yet
    setLoading(true);
    // Wait for SWR to fetch
  }
};
```

---

#### 1.5 `project/features/account/components/subscription-management.tsx`
**Current Issues:**
- Lines 108-112: "Change Plan" button redirects to `/pricing`
- Lines 253-256: "Upgrade Plan" button redirects to `/pricing`
- Line 5: Comment mentions "upgrade/downgrade options"

**Changes Required:**
- ✅ Remove "Change Plan" button (line 108-112)
- ✅ Remove "Upgrade Plan" button (line 253-256)
- ✅ Keep only "Manage Subscription" button (already uses portal)
- ✅ Update component comment to remove upgrade/downgrade mention
- ✅ Simplify "Billing Actions" card - only show "Manage Subscription" button

**New Structure:**
```typescript
{/* Billing Actions */}
<Card>
  <CardHeader>
    <CardTitle>{t("account_subscription_billing_subscription")}</CardTitle>
  </CardHeader>
  <CardContent className="space-y-4">
    <ManageSubscriptionButton className="w-full">
      {t("account_subscription_manage_subscription")}
    </ManageSubscriptionButton>
    <p className="text-xs text-muted-foreground">
      {t("account_subscription_manage_stripe_portal")}
    </p>
  </CardContent>
</Card>
```

---

#### 1.6 `project/features/subscriptions/components/upgrade-prompt.tsx`
**Current Issues:**
- Line 80: Links to `/pricing` for upgrades
- Component name suggests "upgrade" but should work for users with/without subscriptions

**Changes Required:**
- ✅ Change button to use `ManageSubscriptionButton` if user has subscription
- ✅ If user has no subscription, link to `/pricing` (for new subscription)
- ✅ Need to detect subscription status (use `useSubscription` hook)
- ✅ Update button text based on subscription status

**New Logic:**
```typescript
const { role } = useSubscription();
const hasSubscription = !!role;

{hasSubscription ? (
  <ManageSubscriptionButton className="w-full sm:w-auto">
    {t("account_subscription_manage_subscription")}
  </ManageSubscriptionButton>
) : (
  <Button asChild className="w-full sm:w-auto">
    <Link href="/pricing">
      {t("subscription_upgrade_to", { tier: tierName })}
      <ArrowRight className="ml-2 h-4 w-4" />
    </Link>
  </Button>
)}
```

---

#### 1.7 `project/shared/components/saas/UpgradePrompt.tsx`
**Current Issues:**
- Line 60: Links to `/pricing`
- Similar to `features/subscriptions/components/upgrade-prompt.tsx` but in shared

**Changes Required:**
- ✅ Same changes as `features/subscriptions/components/upgrade-prompt.tsx` (check subscription, use portal if exists)
- ✅ Check if this component is still used (may be duplicate)
- ✅ If duplicate, consider removing and using the one in `features/subscriptions`
- ✅ If kept, add subscription check and portal redirect logic

---

### 2. Portal Link Caching with SWR

#### 2.1 Create Portal Link Hook
**Current Issues:**
- Portal link is fetched via direct POST request (no caching)
- Multiple components fetch portal link separately
- No automatic cache invalidation

**Changes Required:**
- ✅ Create custom hook `usePortalLink()` that uses SWR
- ✅ Configure SWR to handle POST requests
- ✅ SWR will automatically cache, deduplicate, and revalidate
- ✅ Use the hook in all components that need portal link

**New Hook:**
```typescript
// hooks/use-portal-link.ts
import useSWR from 'swr';
import { authenticatedFetchJson } from '@/shared/services/api/authenticated-fetch';
import { useApp } from '@/shared/contexts/app-context';

export function usePortalLink() {
  const { user } = useApp();
  
  // SWR key - null when no user (won't fetch)
  const key = user ? '/api/subscriptions/portal-link' : null;
  
  // Custom fetcher for POST request
  const fetcher = async () => {
    const { url } = await authenticatedFetchJson<{ url: string }>(
      '/api/subscriptions/portal-link',
      { method: 'POST' }
    );
    return url;
  };
  
  const { data: portalUrl, error, isLoading, mutate } = useSWR(
    key,
    fetcher,
    {
      // Cache for 5 minutes (portal links are typically valid for a while)
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 300000, // 5 minutes
    }
  );
  
  return {
    portalUrl,
    isLoading,
    error,
    refresh: mutate, // Manual refresh if needed
  };
}
```

**Benefits:**
- ✅ Automatic caching by SWR
- ✅ Request deduplication (multiple components = one request)
- ✅ Automatic revalidation
- ✅ Loading and error states handled
- ✅ No need to modify app context

---

### 3. Upgrade Links & Buttons - Portal Redirect

#### 2.1 All "Upgrade" Links/Buttons
**Current Issues:**
- Multiple places have "Upgrade" buttons that link to `/pricing`
- These should redirect to portal if user has subscription

**Files to Update:**
- `project/app/(customer)/(main)/calculator/calculator-interactive.tsx` (line 125)
- `project/features/account/components/usage-dashboard.tsx` (line 242)
- Any other components with upgrade links

**Changes Required:**
- ✅ Create utility function or hook: `useUpgradeAction()` that:
  - Checks if user has subscription
  - If yes: Opens portal (like `ManageSubscriptionButton`)
  - If no: Links to `/pricing`
- ✅ Replace all upgrade links with this utility
- ✅ Or: Replace with conditional rendering (portal button if subscription, pricing link if not)

**New Utility Hook:**
```typescript
// hooks/use-upgrade-action.ts
export function useUpgradeAction() {
  const { role } = useSubscription();
  const { portalUrl, isLoading } = usePortalLink();
  const hasSubscription = !!role;

  const handleUpgrade = () => {
    if (hasSubscription && portalUrl) {
      // Redirect to portal (uses cached link from SWR)
      window.location.href = portalUrl;
    } else if (!hasSubscription) {
      // Redirect to pricing
      window.location.href = "/pricing";
    }
  };

  return { 
    handleUpgrade, 
    loading: isLoading, 
    hasSubscription,
    canUpgrade: hasSubscription ? !!portalUrl : true
  };
}
```

---

### 4. Checkout Flow Protection

#### 3.1 `project/app/(customer)/(main)/checkout/checkout-interactive.tsx`
**Current Issues:**
- Lines 148-167: Handles subscription checkout without checking for existing subscription
- Line 165: Redirects to `/pricing` if tier invalid, but doesn't check if user already has subscription

**Changes Required:**
- ✅ Add check for existing subscription when `checkoutType === "subscription"`
- ✅ If user has active subscription, redirect to `/account` with message to use portal
- ✅ Only allow checkout if user has NO active subscription
- ✅ Use `useSubscription` hook or fetch `/api/subscriptions/current`

**New Logic:**
```typescript
// After determining checkoutType === "subscription"
const { data: currentSubscription } = useSWR(
  user ? "/api/subscriptions/current" : null,
  fetcher
);

if (currentSubscription?.tier) {
  // User already has subscription - redirect to account page
  router.push("/account?message=use-portal");
  return null;
}
```

---

#### 3.2 `project/features/payments/components/checkout/subscription-checkout.tsx`
**Current Issues:**
- No check for existing subscription before creating checkout session
- Could create duplicate subscriptions

**Changes Required:**
- ✅ Add check for existing subscription before `handleCheckout`
- ✅ If subscription exists, show error message and redirect to account page
- ✅ Only proceed with checkout if no active subscription

**New Logic:**
```typescript
// At start of handleCheckout, before creating session
const subscriptionCheck = await fetch("/api/subscriptions/current");
if (subscriptionCheck.ok) {
  const subData = await subscriptionCheck.json();
  if (subData.data?.tier) {
    setError("You already have an active subscription. Please use the Manage Subscription button to change your plan.");
    setIsProcessing(false);
    return;
  }
}
```

---

### 5. Other Components with Pricing Links

#### 4.1 `project/app/(customer)/(main)/calculator/calculator-interactive.tsx`
**Current Issues:**
- Line 70: Link to `/pricing` for users without subscription
- Line 125: Link to `/pricing` for upgrade
- Line 126: Uses "Upgrade Plan" translation key

**Changes Required:**
- ✅ Line 70: Keep link to `/pricing` (for new subscriptions) - this is OK
- ✅ Line 125: Change to use `ManageSubscriptionButton` or portal link
- ✅ Update to check subscription status and route accordingly

---

#### 4.2 `project/features/account/components/usage-dashboard.tsx`
**Current Issues:**
- Line 242: Shows upgrade message when limit reached
- Line 321: Shows upgrade tip

**Changes Required:**
- ✅ Update messages to direct users to "Manage Subscription" instead of upgrade
- ✅ Change links/buttons to use portal instead of pricing

---

#### 4.3 `project/shared/components/saas/UsageMeter.tsx`
**Current Issues:**
- Line 72: Hardcoded "Upgrade your plan" message

**Changes Required:**
- ✅ Update message to reference portal
- ✅ Make message translatable if not already

---

### 6. Translation Keys

#### 5.1 `project/translations/en.json`
**Keys to Update:**
- `account_subscription_change_plan` (line 62): Change text to reference portal
- `account_subscription_upgrade_plan` (line 76): Change to "Manage Subscription" or remove
- `faq_subscriptions_change_answer` (line 721): Update to mention portal
- `pricing_faq_change_plan_answer` (line 951): Update to mention portal
- `subscription_upgrade_to` (line 1011): May need update if used in portal context

**New Keys Needed:**
- `account_subscription_use_portal_to_change`: "Use the Manage Subscription button to change your plan"
- `checkout_existing_subscription_error`: "You already have an active subscription. Please use Manage Subscription to change your plan."

---

### 7. API Routes

#### 6.1 `project/app/api/subscriptions/current/route.ts`
**Status:** ✅ Keep as-is - needed for subscription detection

#### 6.2 `project/app/api/subscriptions/portal-link/route.ts`
**Status:** ✅ Already configured correctly - no changes needed

---

### 8. Documentation Updates

#### 7.1 `docs/AI_Orchastrator/troubleshooting/subscription-upgrade-downgrade-flow.md`
**Changes Required:**
- ✅ Update to reflect that ALL plan changes go through portal
- ✅ Remove references to pricing page for upgrades
- ✅ Add note about checkout protection for existing subscribers

#### 7.2 `docs/AI_Orchastrator/architecture/domain/subscription-system.md`
**Changes Required:**
- ✅ Update flow diagrams to show portal-only for plan changes
- ✅ Remove pricing page from upgrade flow

#### 7.3 `docs/AI_Orchastrator/architecture/domain/business-model.md`
**Changes Required:**
- ✅ Update "Subscription Upgrade/Downgrade" section
- ✅ Clarify that pricing page is for NEW subscriptions only

---

## Implementation Checklist

### Phase 1: Core Component Refactoring
- [ ] **1.1** Refactor `PricingCard.tsx`
  - [ ] Remove `getActionType()` function
  - [ ] Remove `currentTier` and `currentBillingCycle` props
  - [ ] Simplify button logic to only "Current Plan" or "Get Started"
  - [ ] Remove upgrade/downgrade/switch-billing logic
  - [ ] Test with no subscription (should show "Get Started")
  - [ ] Test with subscription (should still show "Get Started" - pricing is for new only)

- [ ] **1.2** No changes to `pricing/page.tsx` (stays accessible to everyone)

- [ ] **1.3** Refactor `pricing-interactive.tsx`
  - [ ] Remove `initialTier` and `initialCurrentBillingCycle` props
  - [ ] Remove `currentTier` and `currentBillingCycle` state
  - [ ] Remove SWR fetch to `/api/subscriptions/current` (not needed here)
  - [ ] Remove `useEffect` that updates state from subscription data
  - [ ] Remove `currentTier` and `currentBillingCycle` from `PricingCards` props
  - [ ] Simplify component - only manages billing cycle toggle
  - [ ] Test: Component renders correctly without subscription data

- [ ] **1.4** Update `manage-subscription-button.tsx`
  - [ ] Use `usePortalLink()` hook instead of direct fetch
  - [ ] Use portalUrl from hook (SWR handles caching)
  - [ ] Show loading state from hook
  - [ ] Test: First click fetches (SWR caches automatically)
  - [ ] Test: Subsequent clicks use cached link from SWR

- [ ] **1.5** Refactor `subscription-management.tsx`
  - [ ] Remove "Change Plan" button
  - [ ] Remove "Upgrade Plan" button
  - [ ] Keep only "Manage Subscription" button
  - [ ] Update component comments
  - [ ] Test UI looks correct with single button

- [ ] **1.6** Refactor `features/subscriptions/components/upgrade-prompt.tsx`
  - [ ] Add subscription detection
  - [ ] Use `ManageSubscriptionButton` if subscription exists
  - [ ] Link to `/pricing` if no subscription
  - [ ] Test both scenarios

- [ ] **1.7** Check `shared/components/saas/UpgradePrompt.tsx`
  - [ ] Determine if still used
  - [ ] If duplicate, remove or update same as 1.4
  - [ ] Search codebase for usages

### Phase 2: Portal Link Hook with SWR
- [ ] **2.1** Create `usePortalLink` hook
  - [ ] Create new file `hooks/use-portal-link.ts` (or in appropriate location)
  - [ ] Use SWR with custom fetcher for POST request
  - [ ] Configure SWR options (revalidation, deduplication)
  - [ ] Return portalUrl, isLoading, error, refresh
  - [ ] Test: Hook fetches portal link correctly
  - [ ] Test: SWR caches the link
  - [ ] Test: Multiple components using hook = one request (deduplication)

### Phase 3: Upgrade Links & Portal Redirect
- [ ] **3.1** Update `PricingCard` to use portal link hook
  - [ ] Check subscription status in `PricingCard`
  - [ ] If subscription exists, use `usePortalLink()` hook
  - [ ] If no subscription, go to checkout
  - [ ] Update button text based on subscription status
  - [ ] Test: User with subscription clicks button → Goes to portal
  - [ ] Test: User without subscription clicks button → Goes to checkout

- [ ] **3.2** Create `useUpgradeAction` hook or utility (optional - can use context directly)
  - [ ] Check subscription status
  - [ ] Redirect to portal if subscription exists
  - [ ] Redirect to pricing if no subscription
  - [ ] Handle loading states
  - [ ] Test hook in isolation

- [ ] **3.3** Update all upgrade links/buttons
  - [ ] `calculator-interactive.tsx` - Replace upgrade link
  - [ ] `usage-dashboard.tsx` - Replace upgrade messages/links
  - [ ] Any other components with upgrade links
  - [ ] Test: User with subscription clicks upgrade → Portal opens
  - [ ] Test: User without subscription clicks upgrade → Goes to pricing

### Phase 4: Checkout Protection
- [ ] **4.1** Add protection to `checkout-interactive.tsx`
  - [ ] Add subscription check when `checkoutType === "subscription"`
  - [ ] Redirect to `/account` with message if subscription exists
  - [ ] Test: User with subscription tries to access `/checkout?tier=pro`
  - [ ] Test: User without subscription can access checkout normally

- [ ] **4.2** Add protection to `subscription-checkout.tsx`
  - [ ] Add subscription check in `handleCheckout`
  - [ ] Show error message if subscription exists
  - [ ] Prevent checkout session creation
  - [ ] Test: User with subscription tries to checkout

### Phase 5: Other Components
- [ ] **4.1** Update `calculator-interactive.tsx`
  - [ ] Change upgrade link to use portal
  - [ ] Keep pricing link for users without subscription
  - [ ] Test both scenarios

- [ ] **4.2** Update `usage-dashboard.tsx`
  - [ ] Update upgrade messages
  - [ ] Change to portal links/buttons
  - [ ] Test limit reached scenario

- [ ] **4.3** Update `UsageMeter.tsx`
  - [ ] Update hardcoded message
  - [ ] Make translatable
  - [ ] Test message display

### Phase 6: Translations
- [ ] **5.1** Update translation keys
  - [ ] Update `account_subscription_change_plan`
  - [ ] Update `account_subscription_upgrade_plan`
  - [ ] Update `faq_subscriptions_change_answer`
  - [ ] Update `pricing_faq_change_plan_answer`
  - [ ] Add new keys for portal messaging
  - [ ] Test all translated strings

### Phase 7: Documentation
- [ ] **6.1** Update troubleshooting docs
  - [ ] Update subscription flow documentation
  - [ ] Remove pricing page references for upgrades
  - [ ] Add portal-only flow diagrams

- [ ] **6.2** Update architecture docs
  - [ ] Update subscription system architecture
  - [ ] Update business model docs
  - [ ] Update flow diagrams

### Phase 8: Testing & Validation
- [ ] **7.1** Test New Subscription Flow
  - [ ] User without subscription → Pricing page → Checkout → Success
  - [ ] Verify new subscription created correctly

- [ ] **7.2** Test Existing Subscription Flow
  - [ ] User with subscription → Clicks "Upgrade" anywhere → Redirects to portal
  - [ ] User with subscription → Visits `/pricing` → Redirects to portal
  - [ ] User with subscription → Clicks "Manage Subscription" → Portal opens
  - [ ] User changes plan in portal → Returns to account → Plan updated
  - [ ] User with subscription → Tries to access `/checkout?tier=pro` → Redirected
  - [ ] User with subscription → Clicks "Manage Subscription" → Portal opens
  - [ ] User changes plan in portal → Returns to account → Plan updated

- [ ] **7.3** Test Edge Cases
  - [ ] User with trial subscription → Portal access works
  - [ ] User cancels subscription → Can create new subscription via pricing
  - [ ] User on expired subscription → Can create new subscription via pricing

- [ ] **7.4** Test UI/UX
  - [ ] All buttons/links work correctly
  - [ ] No broken links or 404s
  - [ ] Messages are clear and helpful
  - [ ] Portal opens correctly from all entry points

---

## Edge Cases & Considerations

### 1. Users with Multiple Subscriptions (Shouldn't Happen, But...)
- **Scenario:** User somehow has multiple active subscriptions
- **Handling:** Portal will show all subscriptions, user can manage them
- **Prevention:** Checkout protection prevents creating new subscriptions

### 2. Users in Trial Period
- **Scenario:** User in trial wants to "upgrade"
- **Handling:** Portal allows plan switching during trial (already configured)
- **Note:** Trial period may extend when switching plans (expected behavior)

### 3. Users with Cancelled Subscriptions
- **Scenario:** User cancelled subscription, wants new one
- **Handling:** Check `/api/subscriptions/current` - if returns `null`, allow checkout
- **Implementation:** Check subscription status, not just existence

### 4. Users with Expired Subscriptions
- **Scenario:** User's subscription expired, wants new one
- **Handling:** Same as cancelled - check status, allow new subscription if no active one

### 5. Direct URL Access
- **Scenario:** User types `/checkout?tier=pro` directly
- **Handling:** Checkout protection will redirect if subscription exists
- **UX:** Show helpful message explaining to use portal

### 6. Pricing Page for Existing Subscribers
- **Scenario:** User with subscription visits `/pricing`
- **Handling:** **SHOW PRICING PAGE, BUT BUTTONS GO TO PORTAL** - This is the new flow
- **Implementation:** `PricingCard` checks subscription status and routes buttons accordingly
- **UX:** User can see pricing page, but clicking any button takes them to portal (not checkout)

---

## Code Patterns to Remove

### Pattern 1: Upgrade/Downgrade Detection
```typescript
// REMOVE THIS PATTERN
const tierOrder = { basic: 1, pro: 2, enterprise: 3 };
const currentTierOrder = tierOrder[currentTier] || 0;
const targetTierOrder = tierOrder[tierKey] || 0;
if (targetTierOrder > currentTierOrder) return "upgrade";
if (targetTierOrder < currentTierOrder) return "downgrade";
```

### Pattern 2: Subscription Status in Pricing
```typescript
// REMOVE THIS PATTERN
const { data: subscriptionData } = useSWR(
  user ? "/api/subscriptions/current" : null,
  fetcher
);
// Using subscriptionData to determine upgrade/downgrade
```

### Pattern 3: Pricing Links for Upgrades
```typescript
// REMOVE THIS PATTERN
<Link href="/pricing">
  {t("account_subscription_upgrade_plan")}
</Link>

// REPLACE WITH (if user has subscription)
<ManageSubscriptionButton>
  {t("account_subscription_manage_subscription")}
</ManageSubscriptionButton>

// OR USE UTILITY HOOK
const { handleUpgrade } = useUpgradeAction();
<Button onClick={handleUpgrade}>
  {hasSubscription ? t("account_subscription_manage_subscription") : t("account_subscription_upgrade_plan")}
</Button>
```

---

## Code Patterns to Add

### Pattern 1: Subscription Check in Checkout
```typescript
// ADD THIS PATTERN
const { data: currentSubscription } = useSWR(
  user ? "/api/subscriptions/current" : null,
  fetcher
);

if (currentSubscription?.tier) {
  router.push("/account?message=use-portal");
  return null;
}
```

### Pattern 2: Pricing Card with Portal Routing
```typescript
// ADD THIS PATTERN - In PricingCard component
const { role } = useSubscription();
const { portalUrl, isLoading: portalLoading } = usePortalLink();
const hasSubscription = !!role;

const handleButtonClick = () => {
  if (hasSubscription && portalUrl) {
    window.location.href = portalUrl;
  } else if (!hasSubscription) {
    // New subscription - go to checkout
    window.location.href = `/checkout?tier=${tierKey}&billing=${tier.billingCycle}`;
  }
};

<Button 
  onClick={handleButtonClick}
  disabled={hasSubscription && (!portalUrl || portalLoading)}
>
  {hasSubscription ? "Manage Subscription" : "Get Started"}
</Button>
```

### Pattern 3: Conditional Portal/Pricing in Upgrade Prompts
```typescript
// ADD THIS PATTERN
const { role } = useSubscription();
const hasSubscription = !!role;

{hasSubscription ? (
  <ManageSubscriptionButton>
    {t("account_subscription_manage_subscription")}
  </ManageSubscriptionButton>
) : (
  <Button asChild>
    <Link href="/pricing">
      {t("subscription_upgrade_to", { tier: tierName })}
    </Link>
  </Button>
)}
```

### Pattern 4: Using Portal Link Hook (SWR)
```typescript
// ADD THIS PATTERN - Use SWR hook for portal link
const { portalUrl, isLoading, error } = usePortalLink();

const handleUpgrade = () => {
  if (portalUrl) {
    window.location.href = portalUrl;
  }
};

<Button onClick={handleUpgrade} disabled={!portalUrl || isLoading}>
  {isLoading ? "Loading..." : "Manage Subscription"}
</Button>
```

---

## Testing Strategy

### Unit Tests
- [ ] Test `PricingCard` with no subscription (shows "Get Started")
- [ ] Test `PricingCard` with subscription (still shows "Get Started")
- [ ] Test `checkout-interactive` redirects when subscription exists
- [ ] Test `subscription-checkout` prevents checkout when subscription exists

### Integration Tests
- [ ] Test full flow: No subscription → Pricing → Checkout → Success
- [ ] Test full flow: Has subscription → Manage Subscription → Portal → Change Plan
- [ ] Test protection: Has subscription → Try checkout → Redirected

### Manual Testing Checklist
- [ ] Visit pricing page as logged-in user with subscription → **Should show pricing page, buttons go to portal**
- [ ] Visit pricing page as logged-in user without subscription → **Should show pricing cards**
- [ ] Visit pricing page as guest → **Should show pricing cards**
- [ ] Click "Upgrade" button anywhere as user with subscription → **Should redirect to portal**
- [ ] Click "Upgrade" button anywhere as user without subscription → **Should go to pricing**
- [ ] Try to access `/checkout?tier=pro` with active subscription → **Should redirect**
- [ ] Click "Manage Subscription" from account page → **Portal opens**
- [ ] Change plan in portal and verify it updates in app
- [ ] Check all upgrade prompts redirect correctly
- [ ] Verify no broken links or console errors

---

## Rollback Plan

If issues arise, rollback steps:
1. Revert `PricingCard.tsx` changes (restore upgrade/downgrade logic)
2. Revert `pricing-interactive.tsx` changes (restore subscription detection)
3. Revert `subscription-management.tsx` changes (restore upgrade buttons)
4. Remove checkout protection (allow duplicate subscriptions temporarily)
5. Revert translation changes

**Note:** Keep portal configuration - it's working correctly. The issue would be in the refactored components.

---

## Success Criteria

✅ **Complete when:**
1. All upgrade/downgrade logic removed from pricing components
2. All plan changes go through Stripe Customer Portal
3. Checkout is protected from creating duplicate subscriptions
4. Pricing page only used for NEW subscriptions
5. All upgrade prompts route correctly (portal if subscription exists, pricing if not)
6. Documentation updated
7. All tests passing
8. No broken links or console errors
9. User can successfully change plans via portal
10. User can successfully create new subscription via pricing/checkout

---

## Notes

- **Pricing page is always accessible** - Users with subscriptions can still view pricing page
- **Pricing buttons intelligently route** - Buttons go to portal if subscription exists, checkout if not
- **Portal link is cached by SWR** - Automatic caching, deduplication, and revalidation
- **All upgrade actions use portal** - Any "upgrade" button/link for users with subscriptions goes to portal
- **Portal is the single source of truth** for subscription modifications
- **Checkout is only for new subscriptions** - Users without subscriptions can use pricing/checkout flow
- **Pricing page buttons are subscription-aware** - This is the key architectural change
- **SWR handles caching automatically** - No need for manual cache management in app context

---

## Related Files Reference

### Components Modified
- `project/shared/components/saas/PricingCard.tsx`
- `project/app/(public)/pricing/pricing-interactive.tsx`
- `project/features/account/components/subscription-management.tsx`
- `project/features/subscriptions/components/upgrade-prompt.tsx`
- `project/shared/components/saas/UpgradePrompt.tsx`
- `project/app/(customer)/(main)/checkout/checkout-interactive.tsx`
- `project/features/payments/components/checkout/subscription-checkout.tsx`
- `project/app/(customer)/(main)/calculator/calculator-interactive.tsx`
- `project/features/account/components/usage-dashboard.tsx`
- `project/shared/components/saas/UsageMeter.tsx`

### Translations
- `project/translations/en.json`

### Documentation
- `docs/AI_Orchastrator/troubleshooting/subscription-upgrade-downgrade-flow.md`
- `docs/AI_Orchastrator/architecture/domain/subscription-system.md`
- `docs/AI_Orchastrator/architecture/domain/business-model.md`

---

**Last Updated:** January 2026  
**Status:** 🟡 Planning - Ready for Implementation
