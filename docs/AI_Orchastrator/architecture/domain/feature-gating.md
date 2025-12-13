# Feature Gating - Domain Architecture

## Overview

Feature Gating in CalcPro controls access to features based on subscription tiers using the `FeatureGate` component and `useSubscription` hook. This ensures users only see and access features available in their subscription plan while providing clear upgrade prompts.

**Key Components:**
- **FeatureGate Component:** Wrapper for conditional feature rendering
- **useSubscription Hook:** Subscription status and tier access
- **Tier Hierarchy:** Automatic access to lower-tier features
- **Fallback Content:** Upgrade prompts for restricted features

---

## Architecture Diagrams

### Feature Gate Access Check Flow

```mermaid
sequenceDiagram
    participant User
    participant Component as React Component
    participant FeatureGate as FeatureGate Component
    participant useSubscription as useSubscription Hook
    participant Firebase Auth as Firebase Auth
    participant PermissionCheck as Permission System
    participant UI as UI Render

    User->>Component: Navigate to page with feature
    Component->>FeatureGate: Render with requiredTier="pro"
    
    FeatureGate->>useSubscription: Get subscription status
    useSubscription->>Firebase Auth: Get ID token
    Firebase Auth-->>useSubscription: Token with stripeRole claim
    useSubscription->>useSubscription: Extract stripeRole from token
    useSubscription-->>FeatureGate: {role: 'basic', isLoading: false}
    
    FeatureGate->>PermissionCheck: hasTierAccess('basic', 'pro')
    PermissionCheck->>PermissionCheck: Check tier hierarchy
    Note over PermissionCheck: 'basic' < 'pro' → false
    PermissionCheck-->>FeatureGate: hasAccess: false
    
    alt Access denied
        FeatureGate->>UI: Render fallback content
        UI-->>User: Show upgrade prompt
    else Access granted
        FeatureGate->>UI: Render children (feature)
        UI-->>User: Show feature
    end
```

### Client-Side and Server-Side Gating Flow

```mermaid
sequenceDiagram
    participant User
    participant Client as Client Component
    participant FeatureGate as FeatureGate (Client)
    participant API as API Route/Server Action
    participant ServerAuth as Server Auth
    participant PermissionCheck as Permission Check
    participant DB as Database

    User->>Client: Attempt to use feature
    Client->>FeatureGate: Check access client-side
    FeatureGate->>FeatureGate: hasTierAccess(role, requiredTier)
    
    alt Client-side check fails
        FeatureGate-->>User: Show upgrade prompt (immediate feedback)
    else Client-side check passes
        FeatureGate-->>User: Show feature UI
        User->>Client: Interact with feature
        Client->>API: Request feature access
        API->>ServerAuth: Verify authentication
        ServerAuth-->>API: Auth result with stripeRole
        API->>PermissionCheck: hasCalculatorAccess(stripeRole, type)
        PermissionCheck-->>API: Access result
        
        alt Server-side check fails
            API-->>Client: 403 Forbidden
            Client-->>User: Show error message
        else Server-side check passes
            API->>DB: Process request
            DB-->>API: Success
            API-->>Client: Feature data
            Client-->>User: Display feature content
        end
    end
```

### Tier Hierarchy Access Flow

```mermaid
sequenceDiagram
    participant User
    participant FeatureGate as FeatureGate
    participant PermissionCheck as Permission System
    participant TierConfig as Tier Configuration

    Note over User,TierConfig: User with 'enterprise' tier
    
    par Basic Feature Check
        User->>FeatureGate: Access basic feature
        FeatureGate->>PermissionCheck: hasTierAccess('enterprise', 'basic')
        PermissionCheck->>TierConfig: Check tier hierarchy
        TierConfig-->>PermissionCheck: enterprise >= basic → true
        PermissionCheck-->>FeatureGate: Access granted
        FeatureGate-->>User: Show basic feature
    and Pro Feature Check
        User->>FeatureGate: Access pro feature
        FeatureGate->>PermissionCheck: hasTierAccess('enterprise', 'pro')
        PermissionCheck->>TierConfig: Check tier hierarchy
        TierConfig-->>PermissionCheck: enterprise >= pro → true
        PermissionCheck-->>FeatureGate: Access granted
        FeatureGate-->>User: Show pro feature
    and Enterprise Feature Check
        User->>FeatureGate: Access enterprise feature
        FeatureGate->>PermissionCheck: hasTierAccess('enterprise', 'enterprise')
        PermissionCheck->>TierConfig: Check tier hierarchy
        TierConfig-->>PermissionCheck: enterprise >= enterprise → true
        PermissionCheck-->>FeatureGate: Access granted
        FeatureGate-->>User: Show enterprise feature
    end
```

---

## Table of Contents

1. [FeatureGate Component](#featuregate-component)
2. [Usage Examples](#usage-examples)
3. [Tier Hierarchy](#tier-hierarchy)
4. [Upgrade Prompts](#upgrade-prompts)
5. [Server-Side Gating](#server-side-gating)
6. [Best Practices](#best-practices)

---

## FeatureGate Component

### Component Implementation

**Location:** `project/shared/components/subscriptions/FeatureGate.tsx`

```typescript
'use client';

import { ReactNode } from 'react';
import { useSubscription } from '@/features/subscriptions/hooks/use-subscription';
import { SubscriptionTier } from '@/shared/constants/subscription.constants';
import { hasTierAccess } from '@/shared/utils/permissions/calculator-permissions';

interface FeatureGateProps {
  requiredTier: SubscriptionTier;        // Minimum tier required
  fallback?: ReactNode;                  // Content shown when access denied
  children: ReactNode;                   // Content shown when access granted
  showFallbackWhenLoading?: boolean;     // Show fallback during loading
}

export function FeatureGate({
  requiredTier,
  fallback = null,
  children,
  showFallbackWhenLoading = true,
}: FeatureGateProps) {
  const { role, isLoading } = useSubscription();

  // Show fallback during loading (optional)
  if (isLoading && showFallbackWhenLoading) {
    return <>{fallback}</>;
  }

  // Use centralized permission check for consistency
  // This ensures the same logic is used everywhere
  const hasAccess = hasTierAccess(role, requiredTier);

  if (!hasAccess) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
```

### Props Explained

| Prop | Type | Description |
|------|------|-------------|
| `requiredTier` | `'basic' \| 'pro' \| 'enterprise'` | Minimum subscription tier required to access feature |
| `fallback` | `ReactNode` | Content displayed when user lacks access (e.g., upgrade prompt) |
| `children` | `ReactNode` | Content displayed when user has access (the actual feature) |
| `showFallbackWhenLoading` | `boolean` | Whether to show fallback during subscription check (default: `true`) |

---

## Usage Examples

### Basic Example

```typescript
import { FeatureGate } from '@/shared/components/subscriptions/FeatureGate';

function CalculatorPage() {
  return (
    <div>
      <h1>Financial Calculators</h1>
      
      {/* Mortgage Calculator - Basic tier and above */}
      <FeatureGate
        requiredTier="basic"
        fallback={<div>Subscribe to access calculators</div>}
      >
        <MortgageCalculator />
      </FeatureGate>
      
      {/* Investment Calculator - Pro tier and above */}
      <FeatureGate
        requiredTier="pro"
        fallback={<UpgradePrompt tier="pro" feature="Investment Calculator" />}
      >
        <InvestmentCalculator />
      </FeatureGate>
      
      {/* Custom Branding - Enterprise only */}
      <FeatureGate
        requiredTier="enterprise"
        fallback={<UpgradePrompt tier="enterprise" feature="Custom Branding" />}
      >
        <CustomBrandingSettings />
      </FeatureGate>
    </div>
  );
}
```

### With Custom Upgrade Prompt

```typescript
function FeatureWithUpgradePrompt() {
  return (
    <FeatureGate
      requiredTier="pro"
      fallback={
        <Card className="border-2 border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Pro Feature
            </CardTitle>
            <CardDescription>
              Upgrade to Pro to unlock Investment Calculator
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Get access to advanced investment planning tools with pro features.
            </p>
            <Button asChild className="w-full">
              <Link href="/pricing">
                <ArrowRight className="mr-2 h-4 w-4" />
                Upgrade to Pro
              </Link>
            </Button>
          </CardContent>
        </Card>
      }
    >
      <InvestmentCalculator />
    </FeatureGate>
  );
}
```

### Multiple Features in One Page

```typescript
function AccountPage() {
  return (
    <Tabs defaultValue="calculator">
      <TabsList>
        <TabsTrigger value="calculator">Calculator</TabsTrigger>
        <TabsTrigger value="api">API Access</TabsTrigger>
        <TabsTrigger value="branding">Branding</TabsTrigger>
      </TabsList>
      
      {/* Calculator tab - All tiers */}
      <TabsContent value="calculator">
        <FeatureGate requiredTier="basic" fallback={<StartTrialPrompt />}>
          <CalculatorInterface />
        </FeatureGate>
      </TabsContent>
      
      {/* API tab - Pro and Enterprise */}
      <TabsContent value="api">
        <FeatureGate requiredTier="pro" fallback={<UpgradePrompt tier="pro" />}>
          <APICredentials />
        </FeatureGate>
      </TabsContent>
      
      {/* Branding tab - Enterprise only */}
      <TabsContent value="branding">
        <FeatureGate requiredTier="enterprise" fallback={<UpgradePrompt tier="enterprise" />}>
          <BrandingSettings />
        </FeatureGate>
      </TabsContent>
    </Tabs>
  );
}
```

### Loading State Handling

```typescript
// Don't show fallback during loading (show spinner instead)
function FeatureWithLoadingSpinner() {
  const { isLoading } = useSubscription();

  if (isLoading) {
    return <Spinner />;
  }

  return (
    <FeatureGate
      requiredTier="pro"
      fallback={<UpgradePrompt tier="pro" />}
      showFallbackWhenLoading={false}  // Don't show fallback during load
    >
      <ProFeature />
    </FeatureGate>
  );
}
```

---

## Tier Hierarchy

### How Hierarchy Works

```
enterprise ─┐
            ├── Has access to: enterprise + pro + basic features
            │
pro ────────┼─┐
            │ ├── Has access to: pro + basic features
            │ │
basic ──────┼─┼─┐
            │ │ └── Has access to: basic features only
            │ │
none ───────┴─┴──── No access to any features
```

### Access Matrix

| User Tier    | Basic Gate | Pro Gate | Enterprise Gate |
|--------------|------------|----------|-----------------|
| None         | ❌         | ❌       | ❌              |
| **Basic**    | ✅         | ❌       | ❌              |
| **Pro**      | ✅         | ✅       | ❌              |
| **Enterprise** | ✅       | ✅       | ✅              |

### Implementation

```typescript
// useSubscription hook provides hierarchical access
const { role, hasBasicAccess, hasProAccess, hasEnterpriseAccess } = useSubscription();

// hasBasicAccess = true if role is 'basic', 'pro', or 'enterprise'
// hasProAccess = true if role is 'pro' or 'enterprise'
// hasEnterpriseAccess = true if role is 'enterprise'
```

---

## Upgrade Prompts

### Reusable Upgrade Prompt Component

```typescript
interface UpgradePromptProps {
  tier: SubscriptionTier;
  feature?: string;
  benefits?: string[];
}

export function UpgradePrompt({ tier, feature, benefits }: UpgradePromptProps) {
  const tierConfig = getTierConfig(tier);
  
  return (
    <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
      <CardHeader>
        <div className="flex items-center gap-2 mb-2">
          <Lock className="h-5 w-5 text-primary" />
          <Badge variant="secondary">{tierConfig.name} Feature</Badge>
        </div>
        <CardTitle>
          {feature ? `Unlock ${feature}` : `Upgrade to ${tierConfig.name}`}
        </CardTitle>
        <CardDescription>
          Get access to {feature || `${tierConfig.name} features`} starting at ${tierConfig.price}/month
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {benefits && (
          <ul className="space-y-2">
            {benefits.map((benefit, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        )}
        
        <div className="flex gap-2">
          <Button asChild className="flex-1">
            <Link href="/pricing">
              <ArrowRight className="mr-2 h-4 w-4" />
              View Pricing
            </Link>
          </Button>
          <Button asChild variant="outline" className="flex-1">
            <Link href="/features">
              Learn More
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
```

### Usage with Benefits

```typescript
<FeatureGate
  requiredTier="pro"
  fallback={
    <UpgradePrompt
      tier="pro"
      feature="Investment Calculator"
      benefits={[
        'Advanced investment planning tools',
        '500 calculations per month',
        'Export to Excel and CSV',
        'Priority email support',
        'API access for integrations'
      ]}
    />
  }
>
  <InvestmentCalculator />
</FeatureGate>
```

---

## Server-Side Gating

### API Route Protection

```typescript
// app/api/calculator/calculate/route.ts

async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { type } = await request.json();

  // Server-side feature gating using centralized permission system
  import { hasCalculatorAccess, CALCULATOR_TIER_REQUIREMENTS } from '@/shared/utils/permissions/calculator-permissions';
  
  const stripeRole = authResult.firebaseUser.stripeRole as SubscriptionTier;
  
  if (!hasCalculatorAccess(stripeRole, type)) {
    const requiredTier = CALCULATOR_TIER_REQUIREMENTS[type];
    return NextResponse.json({
      error: `${type} calculator requires ${requiredTier} tier or higher`,
      requiredTier,
      currentTier: stripeRole,
      upgradeUrl: '/pricing'
    }, { status: 403 });
  }

  // Process request...
}
```

---

## Best Practices

### 1. Always Gate on Both Client and Server

```typescript
// ✅ CORRECT: Client-side for UX + Server-side for security

// Client (immediate feedback)
<FeatureGate requiredTier="pro" fallback={<UpgradePrompt />}>
  <ProFeature />
</FeatureGate>

// Server (security enforcement)
import { hasCalculatorAccess } from '@/shared/utils/permissions/calculator-permissions';

if (!hasCalculatorAccess(stripeRole, 'investment')) {
  return NextResponse.json({ error: 'Pro tier required for investment calculator' }, { status: 403 });
}

// ❌ WRONG: Client-side only (can be bypassed)
<FeatureGate requiredTier="pro">
  <ProFeature />
</FeatureGate>
// No server validation!
```

### 2. Provide Clear Upgrade Paths

```typescript
// ✅ CORRECT: Clear call-to-action
<FeatureGate
  requiredTier="pro"
  fallback={
    <UpgradePrompt tier="pro" benefits={[...]} />
  }
>
  <ProFeature />
</FeatureGate>

// ❌ WRONG: Vague message
<FeatureGate
  requiredTier="pro"
  fallback={<div>Access denied</div>}
>
  <ProFeature />
</FeatureGate>
```

### 3. Handle Loading States

```typescript
// ✅ CORRECT: Show appropriate loading state
const { isLoading } = useSubscription();

if (isLoading) {
  return <Skeleton className="h-64" />;
}

// ❌ WRONG: Flash of wrong content
// No loading check - user sees fallback then feature flashes in
```

### 4. Use Descriptive Fallbacks

```typescript
// ✅ CORRECT: Specific, actionable
<FeatureGate
  requiredTier="pro"
  fallback={
    <UpgradePrompt
      tier="pro"
      feature="Investment Calculator"
      benefits={['Compound interest projections', 'Growth charts', 'Export to Excel']}
    />
  }
>
  <InvestmentCalculator />
</FeatureGate>

// ❌ WRONG: Generic, unhelpful
<FeatureGate
  requiredTier="pro"
  fallback={<div>Upgrade required</div>}
>
  <InvestmentCalculator />
</FeatureGate>
```

### 5. Group Related Features

```typescript
// ✅ CORRECT: Gate at component level
<FeatureGate requiredTier="pro">
  <div>
    <InvestmentCalculator />
    <RetirementCalculator />
    <ExportToExcel />
  </div>
</FeatureGate>

// ❌ WRONG: Redundant gates
<FeatureGate requiredTier="pro">
  <InvestmentCalculator />
</FeatureGate>
<FeatureGate requiredTier="pro">
  <RetirementCalculator />
</FeatureGate>
<FeatureGate requiredTier="pro">
  <ExportToExcel />
</FeatureGate>
```

---

## Related Documentation

- [Subscription Architecture](./subscription-architecture.md)
- [Firebase Integration](./firebase-integration.md)
- [Calculator System](./calculator-system.md)
- [Usage Tracking](./usage-tracking.md)

---

*Last Updated: January 2025*

