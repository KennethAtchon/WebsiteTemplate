# Subscription Upgrade/Downgrade Flow - How It Actually Works

## Overview

This document explains what actually happens when users upgrade or downgrade their subscriptions in your app, and how Stripe handles these changes behind the scenes.

---

## The Confusion: "Taking You Through the Flow Again"

You mentioned that users "just take you through the flow again" - this is a common point of confusion. Here's what's actually happening:

**The Stripe Customer Portal is NOT creating a new subscription.** Instead, it's **modifying the existing subscription** in place. The "flow" you see is Stripe's UI for managing the subscription change, but it's not the same as the initial checkout flow.

---

## What Stripe Actually Does

### When a User Changes Tiers in Stripe Portal

Stripe modifies the **existing subscription object** by:

1. **Updating the subscription item** - Changes the `price_id` from the old tier to the new tier
2. **Calculating proration** - Determines how much to charge/credit based on:
   - Time remaining in current billing period
   - Price difference between tiers
   - Your proration settings
3. **Creating an invoice** - Generates an invoice for the prorated amount (if upgrading) or credits the account (if downgrading)
4. **Updating subscription metadata** - Preserves your custom metadata (tier, billingCycle, etc.)

### Key Point: Same Subscription, Different Price

```
Before: subscription_123 → price_basic_monthly ($9/mo)
After:  subscription_123 → price_pro_monthly ($29/mo)
```

The subscription ID stays the same! Only the price/item changes.

---

## How It Works in Your App

### Step-by-Step Flow

```
1. User clicks "Manage Subscription" button
   ↓
2. Your app calls /api/subscriptions/portal-link
   ↓
3. Firebase Extension creates Stripe Portal session
   ↓
4. User redirected to Stripe Customer Portal (hosted by Stripe)
   ↓
5. User selects new tier in Stripe Portal UI
   ↓
6. Stripe modifies the existing subscription:
   - Updates subscription.items[0].price.id
   - Calculates proration
   - Creates invoice/credit
   - Sends webhook: customer.subscription.updated
   ↓
7. Firebase Extension receives webhook
   ↓
8. Extension updates Firestore:
   - Updates subscription document
   - Extracts new tier from metadata
   - Updates Firebase Auth custom claim (stripeRole)
   ↓
9. User redirected back to your app (/account)
   ↓
10. Your app refreshes Firebase token
    ↓
11. User sees new tier immediately
```

---

## Stripe Subscription Modification Details

### What Gets Changed

When a user upgrades/downgrades, Stripe modifies:

```javascript
// Subscription object (simplified)
{
  id: "sub_123abc",  // ← STAYS THE SAME
  customer: "cus_xyz",
  status: "active",
  items: {
    data: [{
      id: "si_old123",
      price: {
        id: "price_basic_monthly",  // ← CHANGES TO new price
        amount: 900,  // ← CHANGES TO new amount
      }
    }]
  },
  metadata: {
    tier: "basic",  // ← CHANGES TO new tier
    billingCycle: "monthly"
  },
  current_period_start: 1234567890,  // ← STAYS THE SAME
  current_period_end: 1234567890,    // ← STAYS THE SAME (usually)
  // ... other fields
}
```

### Proration Behavior

**Upgrades (Basic → Pro):**
- **Immediate effect** (default)
- User charged prorated amount: `(new_price - old_price) × (days_remaining / total_days)`
- Example: Upgrade halfway through month
  - Old: $9/mo, New: $29/mo
  - Difference: $20
  - Prorated: $20 × 0.5 = $10 charged immediately
  - Next billing: Full $29

**Downgrades (Pro → Basic):**
- **End of period effect** (default)
- User keeps Pro features until period ends
- No immediate charge/credit
- Next billing: Full $9

**You can configure this** in Stripe Portal settings or via API.

---

## Firebase Extension's Role

### What the Extension Does Automatically

When Stripe sends the `customer.subscription.updated` webhook:

1. **Updates Firestore Document**
   ```javascript
   // Firestore: customers/{uid}/subscriptions/{subId}
   {
     status: "active",
     items: { data: [{ price: { id: "price_pro_monthly" } }] },
     metadata: { tier: "pro", billingCycle: "monthly" },
     // ... other fields synced from Stripe
   }
   ```

2. **Updates Firebase Auth Custom Claim**
   ```javascript
   // Sets custom claim on user's Firebase Auth token
   setCustomUserClaims(uid, {
     stripeRole: "pro"  // ← Extracted from metadata.tier
   })
   ```

3. **No Manual Code Needed**
   - Extension handles all webhook processing
   - Extension extracts tier from metadata
   - Extension updates custom claims automatically

---

## Why It Feels Like "Going Through the Flow Again"

### The Stripe Portal UI

The Stripe Customer Portal shows:
- Current subscription details
- Available plans to switch to
- Price differences
- Proration calculations
- Confirmation screens

This **looks similar** to checkout, but it's actually:
- **Modifying** an existing subscription (not creating new)
- **Using the same subscription ID**
- **Preserving billing history**

### Visual Similarity ≠ Functional Similarity

```
Checkout Flow (New Subscription):
  → Creates NEW subscription
  → New subscription ID
  → New billing cycle starts
  → Full payment required

Portal Flow (Modify Existing):
  → Modifies EXISTING subscription
  → Same subscription ID
  → Same billing cycle (usually)
  → Prorated payment/credit
```

---

## What Happens to Billing

### Upgrade Scenario

**User on Basic ($9/mo), upgrades to Pro ($29/mo) mid-month:**

```
Day 1-15:  Basic subscription ($9/mo)
Day 15:    User upgrades to Pro
Day 15:    Stripe charges prorated amount:
           ($29 - $9) × (15 days / 30 days) = $10
Day 16-30: User has Pro access
Day 30:    Next billing cycle starts
Day 30:    Stripe charges full $29 for next month
```

### Downgrade Scenario

**User on Pro ($29/mo), downgrades to Basic ($9/mo) mid-month:**

```
Day 1-15:  Pro subscription ($29/mo)
Day 15:    User downgrades to Basic
Day 15-30: User STILL has Pro access (until period ends)
Day 30:    Subscription switches to Basic
Day 30:    Next billing: $9 (no charge for downgrade)
```

---

## How Your App Detects Changes

### Token Refresh Pattern

After user returns from Stripe Portal:

```typescript
// In your app (subscription-management.tsx or similar)
const user = auth.currentUser;
await user.getIdToken(true);  // Force refresh
const tokenResult = await user.getIdTokenResult();
const stripeRole = tokenResult.claims.stripeRole;  // ← Updated tier
```

The custom claim is updated by Firebase Extension, so refreshing the token gives you the new tier immediately.

### API Endpoint Check

Your `/api/subscriptions/current` endpoint:
1. Queries Firestore for active subscriptions
2. Extracts tier from `metadata.tier`
3. Returns current subscription details

This will show the updated tier after the webhook processes.

---

## Important Differences: New Subscription vs. Modification

### Creating a New Subscription (Checkout Flow)

```javascript
// What happens:
POST /v1/checkout/sessions
{
  mode: "subscription",
  price: "price_pro_monthly",
  customer: "cus_existing"  // or creates new customer
}

// Result:
- NEW subscription created (sub_new123)
- OLD subscription still exists (sub_old456)
- User has TWO subscriptions (problem!)
```

### Modifying Existing Subscription (Portal Flow)

```javascript
// What happens:
PUT /v1/subscriptions/sub_existing
{
  items: [{ price: "price_pro_monthly" }]
}

// Result:
- SAME subscription (sub_existing)
- Price/item updated
- User has ONE subscription (correct!)
```

---

## Why You Can't Switch During Trial

Your code blocks portal access during trial:

```typescript
// portal-link/route.ts
if (isInTrial) {
  return createBadRequestResponse(
    "Cannot switch tiers during free trial..."
  );
}
```

**Reason:** Stripe doesn't allow modifying subscriptions during trial. Users must:
1. Cancel current subscription (trial ends)
2. Create new subscription with desired tier

This prevents confusion about trial periods and billing.

---

## Summary

### What Actually Happens

1. **Stripe modifies the existing subscription** (same ID)
2. **Proration is calculated** based on time remaining
3. **Invoice/credit is created** for the difference
4. **Webhook fires** to Firebase Extension
5. **Extension updates** Firestore + Firebase Auth
6. **Your app sees** the new tier via token refresh

### What Does NOT Happen

- ❌ New subscription is NOT created
- ❌ Old subscription is NOT deleted
- ❌ User does NOT go through full checkout again
- ❌ Billing cycle does NOT reset (usually)

### The "Flow" You See

The Stripe Portal UI looks like checkout, but it's actually:
- A **management interface** for existing subscriptions
- **Modifying** the current subscription
- **Preserving** subscription history and billing

---

## Testing This Flow

### To Verify It's Working

1. **Check Stripe Dashboard:**
   - Go to customer's subscription
   - Look at subscription ID before/after change
   - Should be the SAME ID

2. **Check Firestore:**
   - Look at `customers/{uid}/subscriptions/{subId}`
   - `metadata.tier` should update
   - Subscription ID should stay same

3. **Check Firebase Auth:**
   - User's custom claim `stripeRole` should update
   - Token refresh should show new tier

4. **Check Your App:**
   - `/api/subscriptions/current` should return new tier
   - UI should reflect new tier immediately

---

## Related Documentation

- [Subscription System Architecture](../architecture/domain/subscription-system.md)
- [Business Model](../architecture/domain/business-model.md)
- [Stripe Subscription Updates (Official Docs)](https://docs.stripe.com/billing/subscriptions/change-price)

---

*Last Updated: January 2026*
