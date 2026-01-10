# Subscription Architecture - Domain Architecture

## Overview

CalcPro uses a three-tier subscription model (Basic, Pro, Enterprise) with Firebase Stripe Extension for automated subscription management and Firebase custom claims (`stripeRole`) for access control. This architecture ensures scalability, security, and seamless integration with Stripe.

**Key Features:**
- **Three Tiers:** Basic, Pro, Enterprise with hierarchical feature access
- **Firebase Custom Claims:** Subscription tier stored in `stripeRole` claim
- **Automatic Sync:** Firebase Stripe Extension syncs Firestore with Stripe
- **Usage Limits:** Monthly calculation limits based on tier
- **Feature Gating:** Client-side and server-side access control

---

## Table of Contents

1. [Subscription Tiers](#subscription-tiers)
2. [Tier Configuration](#tier-configuration)
3. [Firebase Custom Claims](#firebase-custom-claims)
4. [Subscription Hook](#subscription-hook)
5. [Server-Side Validation](#server-side-validation)
6. [Subscription Flow](#subscription-flow)
7. [Access Control Patterns](#access-control-patterns)

---

## Subscription Tiers

### Tier Hierarchy

```
Enterprise (Highest)
    ↑
  Pro (Middle)
    ↑
 Basic (Entry)
```

**Tier Progression:**
- Users with **Enterprise** have access to all features (Enterprise + Pro + Basic)
- Users with **Pro** have access to Pro + Basic features
- Users with **Basic** have access only to Basic features

---

## Tier Configuration

### Subscription Features by Tier

**Location:** `project/shared/constants/subscription.constants.ts`

```typescript
export const SUBSCRIPTION_TIERS = {
  BASIC: 'basic',
  PRO: 'pro',
  ENTERPRISE: 'enterprise',
} as const;

export type SubscriptionTier = typeof SUBSCRIPTION_TIERS[keyof typeof SUBSCRIPTION_TIERS];

interface SubscriptionTierFeatures {
  maxCalculationsPerMonth: number;  // -1 = unlimited
  calculationTypes: string[];       // Available calculator types
  exportFormats: string[];          // Export options
  supportLevel: 'email' | 'priority' | 'dedicated';
  apiAccess: boolean;
  customBranding: boolean;
}
```

### Feature Comparison Table

| Feature                     | Basic       | Pro         | Enterprise      |
|-----------------------------|-------------|-------------|-----------------|
| **Calculations/Month**      | 50          | 500         | Unlimited       |
| **Mortgage Calculator**     | ✅          | ✅          | ✅              |
| **Loan Calculator**         | ✅          | ✅          | ✅              |
| **Investment Calculator**   | ❌          | ✅          | ✅              |
| **Retirement Calculator**   | ❌          | ✅          | ✅              |
| **Custom Calculators**      | ❌          | ❌          | ✅              |
| **Export to PDF**           | ✅          | ✅          | ✅              |
| **Export to Excel/CSV**     | ❌          | ✅          | ✅              |
| **API Access**              | ❌          | ✅          | ✅              |
| **Custom Branding**         | ❌          | ❌          | ✅              |
| **Support**                 | Email       | Priority    | Dedicated       |

### Configuration Implementation

```typescript
// Only includes gated calculators (free calculators are not listed here)
// See CALCULATOR_TIER_REQUIREMENTS in calculator-permissions.ts for complete mapping
const BASE_TIER_FEATURES: Record<SubscriptionTier, SubscriptionTierFeatures> = {
  [SUBSCRIPTION_TIERS.BASIC]: {
    maxCalculationsPerMonth: 50,
    calculationTypes: ['loan'],
    exportFormats: ['pdf'],
    supportLevel: 'email',
    apiAccess: false,
    customBranding: false,
  },
  [SUBSCRIPTION_TIERS.PRO]: {
    maxCalculationsPerMonth: 500,
    calculationTypes: ['loan', 'investment'],
    exportFormats: ['pdf', 'excel', 'csv'],
    supportLevel: 'priority',
    apiAccess: true,
    customBranding: false,
  },
  [SUBSCRIPTION_TIERS.ENTERPRISE]: {
    maxCalculationsPerMonth: -1, // Unlimited
    calculationTypes: ['loan', 'investment', 'retirement', 'custom'],
    exportFormats: ['pdf', 'excel', 'csv', 'api'],
    supportLevel: 'dedicated',
    apiAccess: true,
    customBranding: true,
  },
};
```

### Centralized Permission System

**Location:** `project/shared/utils/permissions/calculator-permissions.ts`

All calculator access rules are defined in a single source of truth:

```typescript
/**
 * Calculator tier requirements
 * null = free (not gated), otherwise requires that tier or higher
 */
export const CALCULATOR_TIER_REQUIREMENTS = {
  mortgage: null,        // FREE - no subscription required
  loan: 'basic',         // Basic tier and above
  investment: 'pro',     // Pro tier and above
  retirement: 'enterprise', // Enterprise tier only
} as const;

/**
 * Check if a calculator is free (not gated)
 */
export function isCalculatorFree(calculatorType: CalculatorType): boolean {
  return CALCULATOR_TIER_REQUIREMENTS[calculatorType] === null;
}

/**
 * Check if a user tier has access to a calculator type
 * This is the authoritative permission check function
 */
export function hasCalculatorAccess(
  userTier: SubscriptionTier | null | undefined,
  calculatorType: CalculatorType
): boolean {
  const requiredTier = CALCULATOR_TIER_REQUIREMENTS[calculatorType];
  
  // If no tier requirement (null), calculator is free
  if (requiredTier === null) {
    return true;
  }

  // If calculator is gated but user has no tier, no access
  if (!userTier) {
    return false;
  }

  // Check if user's tier meets the requirement using tier hierarchy
  return hasTierAccess(userTier, requiredTier);
}
```

### Helper Functions

```typescript
/**
 * Get subscription tier configuration
 */
export function getTierConfig(
  tier: SubscriptionTier,
  billingCycle: 'monthly' | 'annual' = 'monthly'
): SubscriptionTierConfig {
  return {
    name: TIER_NAMES[tier],
    price: getStripePriceAmount(tier, billingCycle),
    billingCycle,
    features: BASE_TIER_FEATURES[tier],
    stripePriceId: getStripePriceId(tier, billingCycle),
  };
}

/**
 * Check if a tier has access to a specific export format
 */
export function tierHasExportFormat(tier: SubscriptionTier, format: string): boolean {
  const config = getTierConfig(tier);
  return config.features.exportFormats.includes(format);
}

/**
 * Check if usage limit is reached
 */
export function isUsageLimitReached(
  usageCount: number,
  usageLimit: number | null
): boolean {
  if (usageLimit === null || usageLimit === -1) {
    return false; // Unlimited
  }
  return usageCount >= usageLimit;
}
```

---

## Firebase Custom Claims

### The `stripeRole` Claim

Firebase Stripe Extension automatically sets a custom claim called `stripeRole` on user tokens based on their active Stripe subscription:

```typescript
// Firebase ID Token Custom Claims
{
  "uid": "user123",
  "email": "user@example.com",
  "stripeRole": "pro",  // Set by Firebase Stripe Extension
  "iat": 1234567890,
  "exp": 1234571490
}
```

### How It Works

1. **User Subscribes:** User completes Stripe checkout
2. **Stripe Webhook:** Stripe sends `checkout.session.completed` webhook
3. **Firebase Extension:** Processes webhook and updates Firestore
4. **Custom Claim:** Extension sets `stripeRole` on user's Firebase token
5. **Client/Server:** Both can read `stripeRole` for instant access checks

### Automatic Token Refresh

```typescript
// Client-side: Force token refresh to get latest claims
const user = auth.currentUser;
await user.getIdToken(true); // Force refresh

const tokenResult = await user.getIdTokenResult();
const stripeRole = tokenResult.claims.stripeRole; // 'basic' | 'pro' | 'enterprise'
```

---

## Subscription Hook

### useSubscription Hook

**Location:** `project/features/subscriptions/hooks/use-subscription.ts`

```typescript
export type SubscriptionRole = 'basic' | 'pro' | 'enterprise' | null;

export interface SubscriptionAccess {
  role: SubscriptionRole;
  hasBasicAccess: boolean;
  hasProAccess: boolean;
  hasEnterpriseAccess: boolean;
  isLoading: boolean;
  error: Error | null;
}

export function useSubscription(): SubscriptionAccess {
  const [role, setRole] = useState<SubscriptionRole>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const checkSubscription = async () => {
      try {
        const auth = getAuth();
        const user = auth.currentUser;

        if (!user) {
          setRole(null);
          setIsLoading(false);
          return;
        }

        // Force refresh to get latest custom claims
        await user.getIdToken(true);
        
        const tokenResult = await user.getIdTokenResult();
        const stripeRole = tokenResult.claims.stripeRole as string | undefined;
        
        setRole((stripeRole as SubscriptionRole) || null);
        setIsLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
        setIsLoading(false);
      }
    };

    checkSubscription();

    // Listen for auth state changes
    const auth = getAuth();
    const unsubscribe = auth.onAuthStateChanged(() => {
      checkSubscription();
    });

    return () => unsubscribe();
  }, []);

  return {
    role,
    hasBasicAccess: role === 'basic' || role === 'pro' || role === 'enterprise',
    hasProAccess: role === 'pro' || role === 'enterprise',
    hasEnterpriseAccess: role === 'enterprise',
    isLoading,
    error,
  };
}
```

### Usage Example

```typescript
function MyComponent() {
  const { role, hasProAccess, isLoading } = useSubscription();

  if (isLoading) return <div>Loading...</div>;

  if (!hasProAccess) {
    return <div>Upgrade to Pro to access this feature</div>;
  }

  return <div>Welcome, Pro user! Current tier: {role}</div>;
}
```

---

## Server-Side Validation

### API Route Subscription Check

```typescript
// app/api/calculator/calculate/route.ts

async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  // Get subscription tier from Firebase custom claims
  const stripeRole = authResult.firebaseUser.stripeRole as string | undefined;
  
  // Validate subscription
  if (!stripeRole || !Object.values(SUBSCRIPTION_TIERS).includes(stripeRole as any)) {
    return NextResponse.json(
      { error: 'Active subscription required' },
      { status: 403 }
    );
  }

    // Check calculator access using centralized permission system
    if (!hasCalculatorAccess(stripeRole as SubscriptionTier, calculationType)) {
      const requiredTier = CALCULATOR_TIER_REQUIREMENTS[calculationType];
      return NextResponse.json({
        error: `This calculation type requires ${requiredTier} tier or higher. Your current plan: ${stripeRole}. Please upgrade.`
      }, { status: 403 });
    }

  // Check usage limits
  const tierConfig = getTierConfig(stripeRole as SubscriptionTier);
  const usageLimit = tierConfig.features.maxCalculationsPerMonth;
  
  if (usageLimit !== -1) {
    const usageCount = await prisma.calculatorUsage.count({
      where: {
        userId: authResult.user.id,
        createdAt: { gte: startOfMonth },
      },
    });

    if (usageCount >= usageLimit) {
      return NextResponse.json({
        error: 'Monthly calculation limit reached. Please upgrade.'
      }, { status: 403 });
    }
  }

  // Process request...
}
```

---

## Subscription Flow

### New Subscription Flow

```mermaid
sequenceDiagram
    participant User
    participant App
    participant Stripe
    participant Firebase Ext
    participant Firestore
    participant Firebase Auth
    
    User->>App: Select Pro plan
    App->>Stripe: Create checkout session
    Stripe-->>App: Session URL
    App->>User: Redirect to Stripe
    User->>Stripe: Complete payment
    
    Stripe->>Firebase Ext: Webhook: checkout.session.completed
    Firebase Ext->>Firestore: Create subscription doc
    Firebase Ext->>Firebase Auth: Set stripeRole='pro' claim
    Firebase Ext-->>Stripe: Webhook acknowledged
    
    Stripe-->>User: Redirect to success page
    User->>App: Return to app
    App->>Firebase Auth: Get ID token (with stripeRole)
    Firebase Auth-->>App: Token with stripeRole='pro'
    App->>User: Show Pro features
```

### Subscription Update Flow

```mermaid
sequenceDiagram
    participant User
    participant App
    participant Firebase
    participant Stripe Portal
    
    User->>App: Click "Manage Subscription"
    App->>Firebase: Create portal session
    Firebase-->>App: Portal URL
    App->>User: Redirect to Stripe Portal
    
    User->>Stripe Portal: Change plan (Pro → Enterprise)
    Stripe Portal->>Stripe: Update subscription
    Stripe->>Firebase Ext: Webhook: subscription.updated
    Firebase Ext->>Firestore: Update subscription doc
    Firebase Ext->>Firebase Auth: Set stripeRole='enterprise'
    
    Stripe Portal-->>User: Redirect back to app
    User->>App: Return to app
    App->>Firebase: Refresh ID token
    Firebase-->>App: Token with stripeRole='enterprise'
    App->>User: Show Enterprise features
```

---

## Access Control Patterns

### Client-Side Feature Gating

```typescript
import { FeatureGate } from '@/shared/components/subscriptions/FeatureGate';

function MyPage() {
  return (
    <div>
      {/* Basic tier content - visible to all */}
      <h1>Welcome</h1>
      
      {/* Pro tier content - only Pro and Enterprise */}
      <FeatureGate
        requiredTier="pro"
        fallback={<UpgradePrompt tier="pro" />}
      >
        <InvestmentCalculator />
      </FeatureGate>
      
      {/* Enterprise tier content - only Enterprise */}
      <FeatureGate
        requiredTier="enterprise"
        fallback={<UpgradePrompt tier="enterprise" />}
      >
        <CustomBranding />
      </FeatureGate>
    </div>
  );
}
```

### Server-Side Access Control

```typescript
// Middleware pattern
export const requireSubscription = (tier: SubscriptionTier) => {
  return async (request: NextRequest) => {
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const stripeRole = authResult.firebaseUser.stripeRole as SubscriptionTier | undefined;

    const tierHierarchy = { basic: 1, pro: 2, enterprise: 3 };
    const userLevel = stripeRole ? tierHierarchy[stripeRole] : 0;
    const requiredLevel = tierHierarchy[tier];

    if (userLevel < requiredLevel) {
      return NextResponse.json(
        { error: `${tier} subscription required` },
        { status: 403 }
      );
    }

    // Continue with request
  };
};
```

### Hybrid Approach (Recommended)

```typescript
// 1. Client-side: Instant UX feedback
function CalculatorPage() {
  const { hasProAccess } = useSubscription();

  if (!hasProAccess) {
    return <UpgradePrompt tier="pro" />;
  }

  return <InvestmentCalculator />;
}

// 2. Server-side: Security enforcement
async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  
  // Double-check subscription on server
  const stripeRole = authResult.firebaseUser.stripeRole;
  if (!hasProAccess(stripeRole)) {
    return NextResponse.json({ error: 'Pro subscription required' }, { status: 403 });
  }

  // Process request...
}
```

---

## Best Practices

### 1. Always Validate on Server

```typescript
// ✅ CORRECT: Client checks for UX, server enforces
// Client
if (!hasProAccess) return <UpgradePrompt />;

// Server
if (!tierHasAccess(stripeRole, 'pro')) {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

// ❌ WRONG: Client-only checks (can be bypassed)
if (!hasProAccess) return <UpgradePrompt />;
// No server validation!
```

### 2. Use stripeRole for Performance

```typescript
// ✅ CORRECT: Read from Firebase custom claims (instant)
const stripeRole = tokenResult.claims.stripeRole;

// ❌ WRONG: Query Firestore every time (slow, costly)
const subscription = await firestore.collection('customers').doc(uid).collection('subscriptions').get();
```

### 3. Handle Missing Subscriptions Gracefully

```typescript
// ✅ CORRECT: Provide fallback
const { role } = useSubscription();
if (!role) {
  return <StartTrialPrompt />;
}

// ❌ WRONG: Crash or show nothing
const { role } = useSubscription();
// No null check!
```

---

## Related Documentation

- [Feature Gating](./feature-gating.md)
- [Usage Tracking](./usage-tracking.md)
- [Firebase Integration](./firebase-integration.md)
- [Stripe Integration](./stripe-integration.md)
- [Calculator System](./calculator-system.md)
- [Calculator Permissions](../../../project/shared/utils/permissions/calculator-permissions.ts) - Centralized permission system

---

*Last Updated: December 2025*

