# 🔥 STRIPE FIREBASE INTEGRATION - SIMPLIFIED MASTER PLAN

**Project:** Website Template SaaS Platform  
**Analysis Date:** November 20, 2024  
**Status:** SIMPLIFYING TO USE FIREBASE EXTENSION PROPERLY  
**Complexity Level:** LOW (once we remove overengineered stuff)  

---

## ❓ WHY ARE WE DELETING THE SUBSCRIPTION MODEL?

**TL;DR:** You have subscription data in TWO places (Firestore + Prisma). This creates:
- 🐛 Sync bugs when data gets out of sync
- 🔧 Unnecessary custom code to maintain
- ⚠️ Goes against how the Firebase Extension is designed to work

**The Fix:** Delete the Prisma `Subscription` model. Use Firestore ONLY for subscriptions (managed automatically by Firebase Extension). Keep Prisma for everything else (users, orders, calculator usage).

### Before & After

**BEFORE (Complicated):**
```
Stripe Webhooks → Firebase Extension → Firestore
                                           ↓
                                    Custom Sync Code
                                           ↓
                                    PostgreSQL (Prisma)
                                           ↓
                                      Your App Reads
```
**Problem:** Custom sync code can fail, data can be stale, double storage costs.

---

**AFTER (Simple):**
```
Stripe Webhooks → Firebase Extension → Firestore → Your App Reads
                                          ↑
                                   SINGLE SOURCE OF TRUTH
```
**Benefit:** Firebase Extension handles everything automatically. No sync code needed. Always up-to-date.

---

### Database Separation Strategy

| Database | What It Stores | Why |
|----------|---------------|-----|
| **Firestore** | Subscriptions, Checkout Sessions, Payments, Products, Prices | Automatically managed by Firebase Extension via Stripe webhooks |
| **PostgreSQL (Prisma)** | Users, Orders, Calculator Usage, Contact Messages | Your custom application data that needs complex queries |

**Result:** No redundant data, no sync code, clean separation of concerns.

---

## 📋 EXECUTIVE SUMMARY

**The Problem:** You're trying to manage subscriptions yourself when the Firebase Extension does it all for you.

**The Solution:** Delete the custom subscription management code and let the Firebase Extension handle everything.

**Risk Level:** 🔴 **CRITICAL** (security holes need fixing)  
**Estimated Fix Time:** 4-6 hours  
**Priority:** IMMEDIATE  

---

## 🚨 WHAT'S ACTUALLY WRONG

### **Issue #1: WEBHOOK NOT CONFIGURED** 
**Severity:** 🔴 CRITICAL  
**Status:** EASY FIX  

#### The Problem
The Firebase Extension has a webhook handler built-in, but it's not connected to Stripe.

**Firebase Extension Webhook URL:**
```
https://us-central1-gamma-didiservices.cloudfunctions.net/ext-firestore-stripe-payments-handleWebhookEvents
```

This function is already deployed and waiting. You just need to:
1. Tell Stripe to send webhooks to this URL
2. Give the extension the webhook signing secret

**That's it.** The extension handles everything else automatically.

---

### **Issue #2: MISSING FIRESTORE SECURITY RULES**
**Severity:** 🔴 CRITICAL  
**Status:** SECURITY VULNERABILITY  

#### Problem Analysis
Your codebase has **NO firestore.rules file**, meaning:
- Anyone can read/write to your Firestore database
- Users can modify their subscription status directly
- Attackers can access all customer data
- Users can grant themselves unlimited usage

#### Current State
```
❌ No firestore.rules file exists
❌ Default Firestore rules allow all access
❌ Customer data is UNPROTECTED
❌ Subscription data can be manipulated by clients
```

#### Impact
- **Security:** Complete database exposure
- **Fraud:** Users can fake subscriptions
- **Compliance:** Violates GDPR/privacy requirements
- **Data Integrity:** Any client can corrupt data

#### Required Rules (from Firebase Extension docs)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Customer data - users can only read their own data
    match /customers/{uid} {
      allow read: if request.auth.uid == uid;

      // Checkout sessions - users can create and read their own
      match /checkout_sessions/{id} {
        allow read, write: if request.auth.uid == uid;
      }
      
      // Subscriptions - READ ONLY for users
      match /subscriptions/{id} {
        allow read: if request.auth.uid == uid;
        // NO write access - only Firebase Extension can write
      }
      
      // Payments - READ ONLY for users
      match /payments/{id} {
        allow read: if request.auth.uid == uid;
        // NO write access - only Firebase Extension can write
      }
    }

    // Products - public read, NO client writes
    match /products/{id} {
      allow read: if true;
      allow write: if false; // Only admin/extension

      match /prices/{id} {
        allow read: if true;
        allow write: if false;
      }

      match /tax_rates/{id} {
        allow read: if true;
        allow write: if false;
      }
    }
  }
}
```

---

### **Issue #3: MISSING FIREBASE CONFIGURATION FILES**
**Severity:** 🔴 CRITICAL  
**Status:** INFRASTRUCTURE INCOMPLETE  

#### Problem Analysis
Your project is missing essential Firebase configuration files:

1. **No `firebase.json`** - Firebase CLI doesn't know what to deploy
2. **No `firestore.rules`** - Security rules can't be deployed
3. **No `firestore.indexes.json`** - Query performance will be terrible
4. **No `.firebaserc`** - Project ID configuration missing

#### Current State
```
❌ Cannot deploy Firestore rules
❌ Cannot deploy Firestore indexes
❌ Cannot use Firebase CLI properly
❌ No local emulator configuration
```

#### Required Files

**File: `firebase.json`**
```json
{
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "extensions": {
    "firestore-stripe-payments": "invertase/firestore-stripe-payments@0.3.7"
  }
}
```

**File: `.firebaserc`**
```json
{
  "projects": {
    "default": "gamma-didiservices"
  }
}
```

**File: `firestore.indexes.json`**
```json
{
  "indexes": [
    {
      "collectionGroup": "subscriptions",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "created", "order": "DESCENDING" }
      ]
    }
  ]
}
```

---

### **Issue #4: OVERENGINEERED DUAL DATABASE**
**Severity:** 🟡 HIGH  
**Status:** DELETE UNNECESSARY CODE  

#### The Problem
You're trying to sync Firestore → Prisma for subscriptions. This is unnecessary and creates bugs.

#### The Solution
**DELETE the Subscription model entirely. Use Firestore ONLY.**

```
✅ Firestore: subscriptions, checkout sessions, payments (managed by Extension)
✅ Prisma: users, orders, calculator_usage, contact_message
❌ DELETE: Subscription model, subscription foreign keys
```

#### What to Delete
- ✅ `subscription-service.ts` (ALREADY DELETED)
- ✅ `firebase-subscription-sync.ts` (ALREADY DELETED)
- ✅ Subscription API routes (ALREADY DELETED)
- ✅ Firebase CLI config files (ALREADY DELETED)
- ❌ **Subscription model from Prisma schema** (DO NOW)
- ❌ **subscriptionId foreign keys** from Order & CalculatorUsage (DO NOW)

#### What to Fix
- Fix `/api/admin/subscriptions/*` → query Firestore
- Fix `/api/calculator/export` → query Firestore
- Fix `/api/calculator/types` → query Firestore

---

**SOLUTION B: Prisma Primary + Firestore Sync (COMPLEX)**
```
Stripe → Firebase Extension → Firestore → Cloud Functions → Prisma
                                              ↑
                                        Auto Triggers
```

**Advantages:**
- ✅ Keep Prisma type safety
- ✅ Keep complex queries
- ✅ Automatic sync via Cloud Functions

**Disadvantages:**
- ❌ Complex to maintain
- ❌ Need to deploy Firebase Cloud Functions
- ❌ Potential sync delays (eventual consistency)
- ❌ Higher costs (Cloud Functions + Firestore + PostgreSQL)

**Required Implementation:**
```typescript
// functions/src/index.ts
import * as functions from 'firebase-functions';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Trigger on subscription changes in Firestore
export const syncSubscriptionToPrisma = functions.firestore
  .document('customers/{userId}/subscriptions/{subscriptionId}')
  .onWrite(async (change, context) => {
    const { userId, subscriptionId } = context.params;
    
    if (!change.after.exists) {
      // Subscription deleted
      await prisma.subscription.update({
        where: { stripeSubscriptionId: subscriptionId },
        data: { isDeleted: true, deletedAt: new Date() }
      });
      return;
    }

    const data = change.after.data();
    
    // Upsert to Prisma
    await prisma.subscription.upsert({
      where: { stripeSubscriptionId: subscriptionId },
      create: {
        userId,
        stripeSubscriptionId: subscriptionId,
        stripeCustomerId: data.customer,
        tier: data.metadata?.tier || 'basic',
        status: data.status,
        currentPeriodStart: new Date(data.current_period_start * 1000),
        currentPeriodEnd: new Date(data.current_period_end * 1000),
        cancelAtPeriodEnd: data.cancel_at_period_end || false,
        // ... other fields
      },
      update: {
        status: data.status,
        currentPeriodStart: new Date(data.current_period_start * 1000),
        currentPeriodEnd: new Date(data.current_period_end * 1000),
        cancelAtPeriodEnd: data.cancel_at_period_end || false,
        // ... other fields
      }
    });
  });
```

---

**SOLUTION C: Prisma Only + Custom Stripe Integration (NOT RECOMMENDED)**
```
Stripe → Your Webhook → Prisma
         ↑
    Handle everything manually
```

**Advantages:**
- ✅ Full control
- ✅ One database

**Disadvantages:**
- ❌ Lose Firebase Extension benefits
- ❌ Must implement ALL Stripe logic yourself
- ❌ Must handle webhook security
- ❌ Must implement customer portal
- ❌ Must implement checkout session handling
- ❌ Much more complex and error-prone

**Not recommended** because Firebase Extension does all this for you.

---

### **Issue #5: MISSING AUTOMATED SYNC TRIGGERS**
**Severity:** 🔴 CRITICAL (if keeping dual database)  
**Status:** BROKEN  

#### Problem Analysis
Your `firebase-subscription-sync.ts` service exists but is **NEVER CALLED AUTOMATICALLY**.

#### Current Implementation
```typescript
// firebase-subscription-sync.ts exists
export async function syncSubscriptionFromFirestore(userId, subscriptionId) {
  // Manually fetches from Firestore
  // Updates Prisma
}

// ❌ But nothing triggers this function!
```

#### Missing Triggers

**Option 1: Firestore Cloud Function (BEST)**
```typescript
// Deploy to Firebase Functions
functions.firestore
  .document('customers/{userId}/subscriptions/{subscriptionId}')
  .onWrite(async (change, context) => {
    await syncSubscriptionFromFirestore(
      context.params.userId,
      context.params.subscriptionId
    );
  });
```

**Option 2: API Webhook (ALTERNATIVE)**
```typescript
// project/app/api/webhooks/firestore-sync/route.ts
export async function POST(request: NextRequest) {
  // Called by Firestore trigger via HTTP
  const { userId, subscriptionId } = await request.json();
  await syncSubscriptionFromFirestore(userId, subscriptionId);
  return NextResponse.json({ success: true });
}
```

**Option 3: Scheduled Sync (FALLBACK)**
```typescript
// Runs every 5 minutes - NOT RECOMMENDED
functions.pubsub
  .schedule('every 5 minutes')
  .onRun(async () => {
    // Sync all recent changes
    // Inefficient and delayed
  });
```

---

### **Issue #6: NO CUSTOMER PORTAL IMPLEMENTATION**
**Severity:** 🟡 HIGH  
**Status:** MISSING FEATURE  

#### Problem Analysis
Users have no way to:
- View their invoices
- Update payment methods
- Change subscription plans
- Cancel subscriptions
- Download receipts

#### Current State
```
❌ No portal link generation
❌ Users can't self-manage subscriptions
❌ All changes require contacting support (bad UX)
```

#### Required Implementation

**Backend API Route:**
```typescript
// project/app/api/subscriptions/portal-link/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getFunctions, httpsCallable } from 'firebase-admin/functions';
import { requireAuth } from '@/shared/middleware/api-route-protection';

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const functions = getFunctions();
    
    // Call Firebase Extension function
    const createPortalLink = functions.httpsCallable(
      'ext-firestore-stripe-payments-createPortalLink'
    );

    const { data } = await createPortalLink({
      returnUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/account/subscription`,
      locale: 'auto',
    });

    return NextResponse.json({ url: data.url });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create portal link' },
      { status: 500 }
    );
  }
}
```

**Frontend Component:**
```typescript
// components/SubscriptionPortalButton.tsx
export function SubscriptionPortalButton() {
  const handleManageSubscription = async () => {
    const response = await fetch('/api/subscriptions/portal-link', {
      method: 'POST',
    });
    
    const { url } = await response.json();
    window.location.href = url; // Redirect to Stripe portal
  };

  return (
    <button onClick={handleManageSubscription}>
      Manage Subscription
    </button>
  );
}
```

---

### **Issue #7: INCORRECT CHECKOUT FLOW IMPLEMENTATION**
**Severity:** 🟡 MEDIUM  
**Status:** SUBOPTIMAL  

#### Problem Analysis
Your `checkout/route.ts` is doing unnecessary work:

**Current Flow:**
```typescript
// project/app/api/subscriptions/checkout/route.ts
export async function POST(request: NextRequest) {
  // ✅ Creates checkout_session in Firestore
  // ⚠️ Polls Firestore for 10 seconds waiting for URL
  // ❌ Returns 202 Accepted if timeout
  // ❌ Client must poll again
}
```

**Issues:**
1. **API endpoint times out** waiting for Firebase Extension
2. **Wastes server resources** polling Firestore
3. **Bad user experience** with timeouts
4. **Unnecessary complexity** in backend

#### Recommended Flow (Firebase Extension Way)

**Backend:**
```typescript
// Simplified - just create the doc
export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { tier } = await request.json();
  const tierConfig = SUBSCRIPTION_TIER_CONFIG[tier];

  const db = getFirestore();
  const checkoutSessionRef = await db
    .collection('customers')
    .doc(authResult.user.id)
    .collection('checkout_sessions')
    .add({
      price: tierConfig.stripePriceId,
      success_url: `${baseUrl}/payment/success`,
      cancel_url: `${baseUrl}/payment/cancel`,
      allow_promotion_codes: true,
      metadata: {
        userId: authResult.user.id,
        tier: tier,
      },
    });

  // Return immediately with session ID
  return NextResponse.json({
    sessionId: checkoutSessionRef.id,
    firestorePath: `customers/${authResult.user.id}/checkout_sessions/${checkoutSessionRef.id}`,
  });
}
```

**Frontend (Better Approach):**
```typescript
// Client listens to Firestore directly
import { doc, onSnapshot } from 'firebase/firestore';

async function createCheckout(tier: string) {
  // 1. Call API to create session doc
  const response = await fetch('/api/subscriptions/checkout', {
    method: 'POST',
    body: JSON.stringify({ tier }),
  });
  
  const { sessionId, firestorePath } = await response.json();

  // 2. Listen to Firestore for URL
  const unsubscribe = onSnapshot(
    doc(db, firestorePath),
    (snapshot) => {
      const data = snapshot.data();
      
      if (data?.error) {
        alert('Checkout failed: ' + data.error.message);
        unsubscribe();
      }
      
      if (data?.url) {
        window.location.href = data.url; // Redirect to Stripe
        unsubscribe();
      }
    }
  );
}
```

**Why This is Better:**
- ✅ API responds instantly (no polling)
- ✅ Client gets real-time updates via Firestore
- ✅ Scales better (no serverless timeout issues)
- ✅ Follows Firebase Extension patterns

---

### **Issue #8: MISSING PRODUCTS & PRICES IN FIRESTORE**
**Severity:** 🔴 CRITICAL  
**Status:** BLOCKING SUBSCRIPTIONS  

#### Problem Analysis
For the Firebase Extension to work, you need:
1. Products created in Stripe Dashboard
2. Prices created for each product
3. Metadata set on products (`firebaseRole`)
4. Webhook syncing products → Firestore

#### Current State
```
❌ No products in Firestore 'products' collection
❌ No prices in 'products/{id}/prices' subcollection
❌ Checkout sessions can't find price IDs
❌ Custom claims (stripeRole) won't work
```

#### Required Setup Steps

**Step 1: Create Products in Stripe Dashboard**

For each tier (Basic, Pro, Enterprise):
1. Go to Stripe Dashboard → Products
2. Click "Add Product"
3. Set name: "Basic Plan", "Pro Plan", "Enterprise Plan"
4. Set description
5. **CRITICAL:** Add metadata:
   ```
   Key: firebaseRole
   Value: basic|pro|enterprise
   ```
6. Create recurring price (e.g., $9.99/month)
7. Copy the Price ID (e.g., `price_1ABC...`)

**Step 2: Update Environment Variables**
```bash
# .env.local
STRIPE_PRICE_ID_BASIC=price_1ABC...
STRIPE_PRICE_ID_PRO=price_1XYZ...
STRIPE_PRICE_ID_ENTERPRISE=price_1DEF...
```

**Step 3: Verify Webhook Sync**
After creating products, webhook should auto-sync to Firestore:
```
Firestore structure:
├── products/
│   ├── prod_ABC123/
│   │   ├── name: "Basic Plan"
│   │   ├── active: true
│   │   ├── metadata: { firebaseRole: "basic" }
│   │   └── prices/
│   │       └── price_1ABC.../
│   │           ├── unit_amount: 999
│   │           ├── currency: "usd"
│   │           ├── interval: "month"
│   │           └── active: true
```

**Step 4: Query Products in Frontend**
```typescript
// Get available products
import { collection, query, where, getDocs } from 'firebase/firestore';

const productsRef = collection(db, 'products');
const q = query(productsRef, where('active', '==', true));
const snapshot = await getDocs(q);

for (const doc of snapshot.docs) {
  console.log(doc.id, doc.data());
  
  // Get prices for this product
  const pricesRef = collection(doc.ref, 'prices');
  const pricesSnapshot = await getDocs(pricesRef);
  
  for (const priceDoc of pricesSnapshot.docs) {
    console.log(priceDoc.id, priceDoc.data());
  }
}
```

---

### **Issue #9: MISSING ENVIRONMENT VARIABLES**
**Severity:** 🔴 CRITICAL  
**Status:** CONFIGURATION INCOMPLETE  

#### Problem Analysis
Based on your code, you're using environment variables that likely aren't set:

```typescript
// From subscription.constants.ts
stripePriceId: process.env.STRIPE_PRICE_ID_BASIC || '',
// ❌ Likely returns empty string
```

#### Required Environment Variables

**Create `.env.local` file:**
```bash
# ============================================
# STRIPE CONFIGURATION
# ============================================
# Get these from Stripe Dashboard → Developers → API Keys
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Price IDs - Get from Stripe Dashboard → Products
STRIPE_PRICE_ID_BASIC=price_...
STRIPE_PRICE_ID_PRO=price_...
STRIPE_PRICE_ID_ENTERPRISE=price_...

# ============================================
# FIREBASE CONFIGURATION
# ============================================
# Get from Firebase Console → Project Settings
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123:web:abc

# Firebase Admin SDK (for server-side)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-...@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# ============================================
# APPLICATION CONFIGURATION
# ============================================
NEXT_PUBLIC_BASE_URL=http://localhost:3000
SUBSCRIPTION_TRIAL_DAYS=14

# ============================================
# DATABASE CONFIGURATION
# ============================================
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
```

**Create `.env.example` for version control:**
```bash
# Copy this to .env.local and fill in your values
STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
# ... etc
```

---

### **Issue #10: MISSING METADATA FOR CUSTOM CLAIMS**
**Severity:** 🟡 HIGH  
**Status:** ACCESS CONTROL BROKEN  

#### Problem Analysis
Firebase Extension uses `firebaseRole` metadata to set custom claims on users:

**How it Should Work:**
1. Product has metadata: `firebaseRole: "pro"`
2. User subscribes to product
3. Firebase Extension automatically sets custom claim: `stripeRole: "pro"` on user's Firebase Auth token
4. You can check role in Firestore rules and frontend

**Current State:**
```
❌ Products don't have firebaseRole metadata
❌ Custom claims aren't being set
❌ Role-based access control doesn't work
❌ Can't restrict features by tier
```

#### Fix

**1. Add Metadata to Stripe Products:**
Go to each product in Stripe Dashboard:
- Click product → Metadata section → Add metadata
- Key: `firebaseRole`
- Value: `basic` | `pro` | `enterprise`

**2. Verify Custom Claims in Frontend:**
```typescript
import { getAuth } from 'firebase/auth';

async function checkUserRole() {
  const auth = getAuth();
  
  // Force refresh to get latest claims
  await auth.currentUser?.getIdToken(true);
  
  const tokenResult = await auth.currentUser?.getIdTokenResult();
  const userRole = tokenResult?.claims.stripeRole;
  
  console.log('User role:', userRole); // "basic" | "pro" | "enterprise"
  
  return userRole;
}
```

**3. Use in Firestore Rules:**
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function hasProAccess() {
      return request.auth.token.stripeRole == "pro" 
        || request.auth.token.stripeRole == "enterprise";
    }

    match /pro-features/{doc} {
      allow read: if hasProAccess();
    }
  }
}
```

**4. Use in React Components:**
```typescript
function useSubscriptionAccess() {
  const [role, setRole] = useState<string | null>(null);
  
  useEffect(() => {
    const checkRole = async () => {
      const auth = getAuth();
      const tokenResult = await auth.currentUser?.getIdTokenResult();
      setRole(tokenResult?.claims.stripeRole as string);
    };
    checkRole();
  }, []);

  return {
    hasBasicAccess: role === 'basic' || role === 'pro' || role === 'enterprise',
    hasProAccess: role === 'pro' || role === 'enterprise',
    hasEnterpriseAccess: role === 'enterprise',
  };
}

// Usage
function ProFeature() {
  const { hasProAccess } = useSubscriptionAccess();
  
  if (!hasProAccess) {
    return <UpgradePrompt />;
  }
  
  return <div>Pro Feature Content</div>;
}
```

---

## 🛠️ SIMPLIFIED REMEDIATION PLAN

### Phase 1: SECURITY (30 minutes)

**Create and deploy Firestore rules:**

```bash
# Create firestore.rules file
# Copy rules from checklist
firebase deploy --only firestore:rules
```

### Phase 2: STRIPE SETUP (1 hour)

**2.1: Create Products in Stripe Dashboard**
- Create "Basic Plan", "Pro Plan", "Enterprise Plan"
- Add metadata: `firebaseRole: "basic"` (etc.)
- Create monthly prices
- **Copy the Price IDs** - you'll need these

**2.2: Configure Webhook**
- Stripe Dashboard → Webhooks → Add endpoint
- URL: `https://us-central1-gamma-didiservices.cloudfunctions.net/ext-firestore-stripe-payments-handleWebhookEvents`
- Select subscription events
- Copy signing secret

**2.3: Update Firebase Extension**
- Firebase Console → Extensions → Configure
- Paste webhook signing secret
- Save

**2.4: Hardcode Price IDs in Constants**
```typescript
// project/shared/constants/subscription.constants.ts
export const SUBSCRIPTION_TIER_CONFIG = {
  basic: {
    name: 'Basic',
    price: 9.99,
    stripePriceId: 'price_1ABC...', // ← Paste from Stripe Dashboard
  },
  pro: {
    name: 'Pro',
    price: 29.99,
    stripePriceId: 'price_1XYZ...', // ← Paste from Stripe Dashboard
  },
  enterprise: {
    name: 'Enterprise',
    price: 99.99,
    stripePriceId: 'price_1DEF...', // ← Paste from Stripe Dashboard
  },
};
```

**Note:** Price IDs are not secrets - they're visible in checkout URLs anyway. Hardcoding is fine.

### Phase 3: DELETE SUBSCRIPTION MODEL (30 minutes)

#### 🤔 WHY Delete the Subscription Model?

**The Core Problem: Dual Database = Duplication & Bugs**

You currently have subscription data in TWO places:
1. **Firestore** - Automatically managed by Firebase Extension (✅ Official way)
2. **Prisma/PostgreSQL** - Your custom manual implementation (❌ Redundant)

**Why This Is Bad:**
- 📊 **Two Sources of Truth** - Data can get out of sync
- 🐛 **More Bugs** - Sync logic can fail, webhooks can be missed
- 🔧 **More Maintenance** - Custom sync code to write, test, debug
- 💰 **Higher Costs** - Storing same data twice
- ⚠️ **Against Extension Design** - Not how Firebase Extension is meant to work

**The Solution:**
```
BEFORE (Complicated):
Stripe → Firebase Extension → Firestore ⟍
                                         ⟍
                                          Custom Sync Logic
                                               ⟍
                                                PostgreSQL (Prisma)

AFTER (Simple):
Stripe → Firebase Extension → Firestore
                                  ↓
                           Your App Reads Here
```

**What Each Database Should Handle:**

| Database | Purpose | Data Stored |
|----------|---------|-------------|
| **Firestore** | Subscription Management | Subscriptions, Checkout Sessions, Payments, Products, Prices |
| **PostgreSQL (Prisma)** | Application Data | Users, Orders, Calculator Usage, Contact Messages |

**Files already deleted:**
- ✅ subscription-service.ts
- ✅ firebase-subscription-sync.ts
- ✅ Subscription API routes
- ✅ Firebase CLI config files

**Do now:**

1. Edit `schema.prisma`:
   - DELETE entire Subscription model
   - DELETE subscriptionId from Order model
   - DELETE subscriptionId from CalculatorUsage model

2. Run migration:
```bash
npx prisma migrate dev --name delete_subscription_model
```

3. Fix broken routes (rewrite to query Firestore):
   - `/api/admin/subscriptions/route.ts`
   - `/api/admin/subscriptions/analytics/route.ts`
   - `/api/admin/subscriptions/[id]/route.ts`
   - `/api/calculator/export/route.ts`
   - `/api/calculator/types/route.ts`

### Phase 4: ADD CUSTOMER PORTAL (30 minutes)

Create one API route for portal link - that's it!

### Phase 5: ADD FEATURE GATES (1 hour)

Create hooks to check `user.customClaims.stripeRole`

**Total Time: 4 hours**

---

### Phase 2: WEBHOOK CONFIGURATION (Priority: CRITICAL)

**Time Estimate:** 1-2 hours  
**Risk:** Data sync failure / Revenue loss  

#### Task 2.1: Configure Stripe Webhook

1. Go to Stripe Dashboard → Developers → Webhooks
2. Click "Add endpoint"
3. URL: `https://us-central1-gamma-didiservices.cloudfunctions.net/ext-firestore-stripe-payments-handleWebhookEvents`
4. Description: "Firebase Extension Webhook"
5. Select events:
   ```
   ✓ product.created
   ✓ product.updated
   ✓ product.deleted
   ✓ price.created
   ✓ price.updated
   ✓ price.deleted
   ✓ checkout.session.completed
   ✓ customer.subscription.created
   ✓ customer.subscription.updated
   ✓ customer.subscription.deleted
   ✓ payment_intent.processing
   ✓ payment_intent.succeeded
   ✓ payment_intent.canceled
   ✓ payment_intent.payment_failed
   ✓ invoice.payment_succeeded
   ✓ invoice.payment_failed
   ```
6. Copy webhook signing secret (whsec_...)

#### Task 2.2: Update Firebase Extension Config

```bash
firebase ext:configure invertase/firestore-stripe-payments
# When prompted for "Stripe webhook secret", paste whsec_...
```

Or via Firebase Console:
- Go to Extensions → Stripe Payments
- Click "Configure"
- Update "Stripe webhook secret"
- Save

#### Task 2.3: Test Webhook

```bash
# Use Stripe CLI to test
stripe listen --forward-to https://us-central1-gamma-didiservices.cloudfunctions.net/ext-firestore-stripe-payments-handleWebhookEvents

# In another terminal, trigger test event
stripe trigger customer.subscription.created
```

---

### Phase 3: PRODUCT & PRICING SETUP (Priority: CRITICAL)

**Time Estimate:** 2-3 hours  
**Risk:** Subscriptions won't work  

#### Task 3.1: Create Products in Stripe

For **Basic Plan**:
1. Stripe Dashboard → Products → Add Product
2. Name: `Basic Plan`
3. Description: `50 calculations/month • Email support • PDF exports`
4. Metadata:
   - Key: `firebaseRole`, Value: `basic`
   - Key: `tier`, Value: `basic`
5. Price: $9.99 USD, Recurring monthly
6. Copy Price ID

Repeat for **Pro Plan** and **Enterprise Plan**.

#### Task 3.2: Update Environment Variables
```bash
# Add to .env.local
STRIPE_PRICE_ID_BASIC=price_1ABC...
STRIPE_PRICE_ID_PRO=price_1XYZ...
STRIPE_PRICE_ID_ENTERPRISE=price_1DEF...
```

#### Task 3.3: Verify Firestore Sync

Check Firestore Console:
```
products/
  └── prod_ABC.../
      ├── name: "Basic Plan"
      ├── active: true
      ├── metadata: { firebaseRole: "basic", tier: "basic" }
      └── prices/
          └── price_1ABC.../
              ├── unit_amount: 999
              ├── currency: "usd"
              └── active: true
```

---

### Phase 4: ARCHITECTURE DECISION (Priority: HIGH)

**Time Estimate:** 4-8 hours (depending on choice)  
**Risk:** Data inconsistency  

#### Decision Point: Choose ONE approach

**OPTION A: Firestore Only (RECOMMENDED)**
- Remove Prisma subscription model
- Query Firestore directly
- Keep Prisma for non-subscription data

**Steps:**
1. Remove `Subscription` model from `schema.prisma`
2. Remove `subscription-service.ts`
3. Remove `firebase-subscription-sync.ts`
4. Update APIs to query Firestore directly
5. Run `npx prisma migrate dev --name remove_subscriptions`

**OPTION B: Keep Dual Database with Automated Sync**
- Deploy Firebase Cloud Functions
- Implement Firestore triggers
- Sync to Prisma automatically

**Steps:**
1. Initialize Firebase Functions: `firebase init functions`
2. Create sync trigger (see Issue #4 for code)
3. Deploy: `firebase deploy --only functions`
4. Test sync

#### Recommendation
Go with **OPTION A (Firestore Only)** because:
- ✅ Simpler architecture
- ✅ Less maintenance
- ✅ Lower costs
- ✅ Real-time updates
- ✅ Follows Firebase Extension patterns

Keep Prisma for:
- ✅ User management
- ✅ Orders
- ✅ Calculator usage history
- ✅ Analytics
- ✅ Any custom business logic

---

### Phase 5: CUSTOMER PORTAL & UX (Priority: MEDIUM)

**Time Estimate:** 2-3 hours  
**Risk:** Poor user experience  

#### Task 5.1: Configure Stripe Customer Portal

1. Stripe Dashboard → Settings → Customer Portal
2. Enable:
   - ✓ Allow customers to update payment methods
   - ✓ Allow customers to update subscriptions
   - ✓ Allow customers to cancel subscriptions
3. Add products that users can switch between
4. Set cancellation behavior (immediate vs. end of period)
5. Customize branding to match your app

#### Task 5.2: Create Portal API Route

Create `project/app/api/subscriptions/portal-link/route.ts` (see Issue #6 for code)

#### Task 5.3: Add UI Components

```typescript
// components/ManageSubscriptionButton.tsx
export function ManageSubscriptionButton() {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/subscriptions/portal-link', {
        method: 'POST',
      });
      const { url } = await response.json();
      window.location.href = url;
    } catch (error) {
      alert('Failed to open customer portal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handleClick} disabled={loading}>
      {loading ? 'Loading...' : 'Manage Subscription'}
    </button>
  );
}
```

---

### Phase 6: CHECKOUT FLOW OPTIMIZATION (Priority: LOW)

**Time Estimate:** 2 hours  
**Risk:** None (current works, just suboptimal)  

#### Task 6.1: Simplify Backend

Update `project/app/api/subscriptions/checkout/route.ts` to remove polling logic (see Issue #7)

#### Task 6.2: Update Frontend to Listen to Firestore

Replace API polling with Firestore real-time listener (see Issue #7)

---

### Phase 7: TESTING & VALIDATION (Priority: HIGH)

**Time Estimate:** 3-4 hours  
**Risk:** Production issues  

#### Test Checklist

**Subscription Creation:**
- [ ] User can select a plan
- [ ] Checkout session created in Firestore
- [ ] Redirected to Stripe Checkout
- [ ] Payment successful
- [ ] Subscription appears in Firestore `customers/{uid}/subscriptions`
- [ ] Custom claim `stripeRole` set on user
- [ ] User can access tier-specific features

**Subscription Management:**
- [ ] "Manage Subscription" button works
- [ ] Opens Stripe Customer Portal
- [ ] Can view invoices
- [ ] Can update payment method
- [ ] Can change plans (upgrade/downgrade)
- [ ] Changes reflect in Firestore immediately

**Subscription Cancellation:**
- [ ] User can cancel via portal
- [ ] Webhook fires `customer.subscription.deleted`
- [ ] Firestore subscription status updates to "canceled"
- [ ] Custom claim removed (user loses access)
- [ ] User sees cancellation confirmation

**Webhooks:**
- [ ] All webhook events logging in Firebase Functions logs
- [ ] No webhook errors in Stripe Dashboard
- [ ] Subscription updates sync within 1-2 seconds

**Security:**
- [ ] Users can only read own subscription data
- [ ] Users cannot write to subscriptions collection
- [ ] Users cannot modify products/prices
- [ ] Unauthenticated users cannot access any customer data

---

## 📊 SUCCESS METRICS

After completing remediation, you should see:

### Technical Metrics
- ✅ 100% webhook success rate in Stripe Dashboard
- ✅ < 2 second sync time from Stripe → Firestore
- ✅ 0 Firestore security rule violations
- ✅ All environment variables configured
- ✅ All Firebase Extension functions active

### User Experience Metrics
- ✅ Users can subscribe in < 30 seconds
- ✅ Users can manage subscriptions without support
- ✅ Subscription changes reflect immediately
- ✅ Clear error messages for payment failures
- ✅ Seamless upgrade/downgrade flow

### Business Metrics
- ✅ 0% unauthorized feature access
- ✅ 100% payment capture rate
- ✅ 0% data drift between Stripe and app
- ✅ Reduced support tickets for subscription issues

---

## 🚀 QUICK START GUIDE

If you need to fix this ASAP, do this in order:

### 1️⃣ EMERGENCY SECURITY (30 minutes)
```bash
# Create firestore.rules
echo 'rules_version = "2";
service cloud.firestore {
  match /databases/{database}/documents {
    match /customers/{uid} {
      allow read: if request.auth.uid == uid;
      match /checkout_sessions/{id} {
        allow read, write: if request.auth.uid == uid;
      }
      match /subscriptions/{id} {
        allow read: if request.auth.uid == uid;
      }
    }
    match /products/{id} {
      allow read: if true;
      match /prices/{id} {
        allow read: if true;
      }
    }
  }
}' > firestore.rules

# Deploy immediately
firebase deploy --only firestore:rules
```

### 2️⃣ CONFIGURE WEBHOOK (15 minutes)
1. Stripe Dashboard → Webhooks → Add endpoint
2. URL: Your Firebase Extension webhook URL
3. Select all subscription events
4. Copy signing secret
5. Firebase Console → Extensions → Configure → Update webhook secret

### 3️⃣ CREATE PRODUCTS (30 minutes)
1. Create Basic, Pro, Enterprise products in Stripe
2. Add `firebaseRole` metadata to each
3. Create monthly prices
4. Copy price IDs to .env.local

### 4️⃣ TEST (15 minutes)
1. Create test subscription
2. Verify appears in Firestore
3. Check custom claims set
4. Test cancellation
5. Verify webhook logs

**Total Time: 90 minutes to production-ready**

---

## 📞 SUPPORT RESOURCES

### Firebase Extension Documentation
- [Official Docs](https://github.com/invertase/firestore-stripe-payments)
- [Client SDK](https://www.npmjs.com/package/@invertase/firestore-stripe-payments)

### Stripe Documentation
- [Webhooks Guide](https://stripe.com/docs/webhooks)
- [Customer Portal](https://stripe.com/docs/billing/subscriptions/integrating-customer-portal)
- [Checkout Sessions](https://stripe.com/docs/payments/checkout)

### Firebase Documentation
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Custom Claims](https://firebase.google.com/docs/auth/admin/custom-claims)
- [Cloud Functions](https://firebase.google.com/docs/functions)

---

## ✅ FINAL CHECKLIST

Before going to production, verify:

### Configuration
- [ ] `.env.local` has all required variables
- [ ] `firebase.json` exists and configured
- [ ] `firestore.rules` deployed
- [ ] Firebase Extension installed and configured
- [ ] Webhook configured in Stripe Dashboard
- [ ] Webhook secret set in Firebase Extension

### Stripe Setup
- [ ] 3 products created (Basic, Pro, Enterprise)
- [ ] Each has `firebaseRole` metadata
- [ ] Monthly prices created for each
- [ ] Price IDs in environment variables
- [ ] Products synced to Firestore
- [ ] Customer Portal configured

### Security
- [ ] Firestore rules block unauthorized access
- [ ] Users can only access own data
- [ ] Products/prices are read-only for clients
- [ ] API routes require authentication
- [ ] Webhook endpoint secured

### Features
- [ ] Subscription creation works
- [ ] Checkout redirects to Stripe
- [ ] Payment success updates Firestore
- [ ] Custom claims set automatically
- [ ] Customer Portal accessible
- [ ] Subscription changes sync immediately

### Testing
- [ ] Test subscription creation
- [ ] Test subscription update
- [ ] Test subscription cancellation
- [ ] Test webhook delivery
- [ ] Test access control
- [ ] Test with real payment (small amount)

---

## 🎯 WHAT'S BEEN DONE

### Infrastructure ✅
- ✅ Security rules configured in Firebase Console (no local file needed)
- ✅ Firebase Extension installed and configured
- ✅ Firebase Admin SDK initialized
- ✅ Deleted all Firebase CLI config files (firebase.json, .firebaserc, firestore.rules, firestore.indexes.json)

### Deleted Redundant Code ✅
- ✅ `project/features/subscriptions/services/subscription-service.ts` (custom Prisma subscription logic)
- ✅ `project/features/subscriptions/services/firebase-subscription-sync.ts` (manual sync logic)
- ✅ All custom subscription API routes (upgrade, downgrade, CRUD operations)

### Created New Firebase-Based Code ✅
- ✅ `project/app/api/subscriptions/checkout/route.ts` - Creates Firestore checkout sessions
- ✅ `project/app/api/subscriptions/portal-link/route.ts` - Generates Stripe Customer Portal links
- ✅ `project/features/subscriptions/hooks/use-subscription.ts` - React hook for subscription access
- ✅ `project/shared/components/subscriptions/ManageSubscriptionButton.tsx` - Portal button component
- ✅ `project/shared/components/subscriptions/FeatureGate.tsx` - Feature gating component

### Configuration ✅
- ✅ Updated `subscription.constants.ts` with TODO placeholders for Stripe Price IDs
- ✅ Simplified architecture to use Firestore as single source of truth for subscriptions  

## 🗑️ FILES TO DELETE (Complete List)

### Already Deleted ✅
- `project/features/subscriptions/services/subscription-service.ts` ✅
- `project/features/subscriptions/services/firebase-subscription-sync.ts` ✅
- `firestore.rules` (managed in Firebase Console) ✅
- `firebase.json` (not using Firebase CLI) ✅
- `.firebaserc` (not using Firebase CLI) ✅
- `firestore.indexes.json` (managed in Firebase Console) ✅

### Empty Directories to Delete 🗑️
- `project/app/api/subscriptions/[id]/` (empty directory)
- `project/app/api/subscriptions/[id]/downgrade/` (empty directory)
- `project/app/api/subscriptions/[id]/upgrade/` (empty directory)
- `project/app/api/subscriptions/usage/` (empty directory)
- `project/features/subscriptions/services/` (empty directory after deletions)

### Schema Changes Required 📝
**File:** `project/infrastructure/database/prisma/schema.prisma`

**DELETE:**
1. Entire `Subscription` model (lines with the full model definition)
2. `subscriptionId` field from `Order` model
3. `subscription` relation from `Order` model
4. `subscriptionId` field from `CalculatorUsage` model
5. `subscription` relation from `CalculatorUsage` model
6. `Subscription` relation from `User` model

---

## 🔧 FILES TO FIX (Rewrite to Query Firestore)

### Broken Admin Routes (Must Fix)

1. **`project/app/api/admin/subscriptions/route.ts`** 🔴 BROKEN
   - **Current:** Queries `prisma.subscription.findMany()`
   - **Fix:** Query Firestore `customers/{uid}/subscriptions` collection
   - **Remove:** Import of `SubscriptionService`

2. **`project/app/api/admin/subscriptions/analytics/route.ts`** 🔴 BROKEN
   - **Current:** Queries `prisma.subscription` for MRR/ARR calculations
   - **Fix:** Query Firestore subscriptions collection and aggregate data
   - **Keep:** `SUBSCRIPTION_TIER_CONFIG` import (for pricing)

3. **`project/app/api/admin/subscriptions/[id]/route.ts`** 🔴 BROKEN
   - **Current:** Uses `SubscriptionService.getSubscriptionById()`
   - **Fix:** Query Firestore directly by subscription ID
   - **Remove:** Import of `SubscriptionService`

### Broken Calculator Routes (Must Fix)

4. **`project/app/api/calculator/export/route.ts`** 🔴 BROKEN
   - **Current:** Uses `SubscriptionService.getActiveSubscription()`
   - **Fix:** Check Firebase Auth custom claims (`stripeRole`) instead
   - **Remove:** Import of `SubscriptionService`
   - **Add:** Use `useSubscription` hook pattern on backend

5. **`project/app/api/calculator/types/route.ts`** 🔴 BROKEN
   - **Current:** Uses `SubscriptionService.getActiveSubscription()`
   - **Fix:** Check Firebase Auth custom claims (`stripeRole`) instead
   - **Remove:** Import of `SubscriptionService`

---

## ✅ FILES CORRECTLY IMPLEMENTED (No Changes Needed)

### Subscription Management (Firestore-based)
- ✅ `project/app/api/subscriptions/checkout/route.ts` - Creates Firestore checkout sessions
- ✅ `project/app/api/subscriptions/portal-link/route.ts` - Generates Stripe Customer Portal links

### React Hooks & Components (Firebase Auth based)
- ✅ `project/features/subscriptions/hooks/use-subscription.ts` - Checks Firebase custom claims
- ✅ `project/shared/components/subscriptions/ManageSubscriptionButton.tsx` - Portal button
- ✅ `project/shared/components/subscriptions/FeatureGate.tsx` - Feature gating component

### Constants & Types
- ✅ `project/shared/constants/subscription.constants.ts` - Hardcoded price IDs (needs manual update)
- ✅ `project/features/subscriptions/types/subscription.types.ts` - Type definitions

---

## 📋 COMPLETE ACTION CHECKLIST

### Step 1: Delete Prisma Subscription Model (10 min)
```bash
# 1. Edit schema.prisma - remove Subscription model and all references
# 2. Generate migration
npx prisma migrate dev --name delete_subscription_model

# 3. Apply to database
npx prisma generate
```

### Step 2: Delete Empty Directories (2 min)
```bash
rm -rf project/app/api/subscriptions/[id]
rm -rf project/app/api/subscriptions/usage
rm -rf project/features/subscriptions/services
```

### Step 3: Fix Admin Routes (30 min)

**Fix `/api/admin/subscriptions/route.ts`:**
- Replace Prisma queries with Firestore queries
- Use `getFirestore()` to query all subscriptions
- Aggregate from `customers/{uid}/subscriptions` collection

**Fix `/api/admin/subscriptions/analytics/route.ts`:**
- Query Firestore for all active subscriptions
- Calculate MRR/ARR from Firestore data
- Use Stripe API if needed for accurate revenue data

**Fix `/api/admin/subscriptions/[id]/route.ts`:**
- Query Firestore directly: `customers/{uid}/subscriptions/{id}`
- Remove SubscriptionService usage

### Step 4: Fix Calculator Routes (20 min)

**Fix `/api/calculator/export/route.ts`:**
- Remove `SubscriptionService.getActiveSubscription()`
- Check `authResult.user.customClaims.stripeRole` instead
- Use role for tier validation

**Fix `/api/calculator/types/route.ts`:**
- Remove `SubscriptionService.getActiveSubscription()`
- Check `authResult.user.customClaims.stripeRole` instead
- Return available types based on role

### Step 5: Add Stripe Price IDs (5 min)
After creating products in Stripe Dashboard, update:
**File:** `project/shared/constants/subscription.constants.ts`
```typescript
stripePriceId: 'price_1ABC...' // Replace TODO with actual price ID
```

### Step 6: Test Everything (15 min)
- [ ] No TypeScript errors
- [ ] Prisma migration applied successfully
- [ ] Admin routes query Firestore correctly
- [ ] Calculator routes check custom claims correctly
- [ ] Checkout flow works end-to-end
- [ ] Customer portal link generates correctly

---

## 📊 SUMMARY

### Total Files Affected: 16

**Already Deleted:** 6 files ✅  
**Directories to Delete:** 5 directories 🗑️  
**Schema Changes:** 1 file (6 changes) 📝  
**Routes to Fix:** 5 files 🔧  
**Correctly Implemented:** 6 files ✅  

### Total Work Remaining: ~1.5 hours

1. **Schema deletion:** 10 min
2. **Directory cleanup:** 2 min
3. **Fix admin routes:** 30 min
4. **Fix calculator routes:** 20 min
5. **Add price IDs:** 5 min (manual Stripe work)
6. **Testing:** 15 min

**After this, you'll have:**
- ✅ Zero redundant code
- ✅ Single source of truth (Firestore for subscriptions)
- ✅ Clean separation (Prisma for users/orders/usage, Firestore for subscriptions)
- ✅ No sync logic needed
- ✅ Firebase Extension working as intended

## 📝 YOUR TODO (Stripe Dashboard)

1. Create 3 products in Stripe Dashboard
2. Add `firebaseRole` metadata to each
3. Copy price IDs → paste into `subscription.constants.ts`
4. Test subscription flow

**Simple. Clean. No dead code. Everything managed in Firebase Console.**

---

**Document Version:** 1.0  
**Last Updated:** November 20, 2024  
**Author:** AI Development Assistant  
**Status:** READY FOR IMPLEMENTATION

