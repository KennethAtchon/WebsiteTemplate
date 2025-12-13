# Account Management - Domain Architecture

## Overview

CalcPro's account management system provides users with comprehensive control over their profile, subscription, usage statistics, calculator access, and order history. The account page is the central hub for all user-facing features.

**Key Features:**
- **Profile Management:** Edit name, email, phone, address, timezone
- **Subscription Management:** View current plan, upgrade/downgrade, billing portal
- **Usage Dashboard:** Real-time calculator usage and limits
- **Calculator Interface:** Access to financial calculators
- **Order History:** View past one-time purchases

---

## Architecture Diagram

### Initial Page Load Sequence

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant AccountPage as AccountPage<br/>(Server Component)
    participant Suspense as Suspense Boundary
    participant DataLoader as AccountDataLoader<br/>(Server Component)
    participant DB as PostgreSQL
    participant Interactive as AccountInteractive<br/>(Client Component)
    participant Tabs as Tabs Component

    User->>Browser: Navigate to /account
    Browser->>AccountPage: Request page
    AccountPage->>Suspense: Render with fallback
    Suspense->>DataLoader: Load data
    
    par Parallel Data Fetching
        DataLoader->>DB: getUserProfile(userId)
        DB-->>DataLoader: profile data
    and
        DataLoader->>DB: getUsageStats(userId)
        DB-->>DataLoader: usage stats
    and
        DataLoader->>DB: getCalculationHistory(userId)
        DB-->>DataLoader: calculation history
    and
        DataLoader->>DB: getCustomerOrders(userId)
        DB-->>DataLoader: orders data
    end
    
    DataLoader-->>Suspense: {profile, usageStats, history, orders}
    Suspense->>Interactive: Render with initial data
    Interactive->>Tabs: Initialize tabs (default: calculator)
    Tabs-->>Browser: Render account page
    Browser-->>User: Display account page
```

### Profile Update Sequence

```mermaid
sequenceDiagram
    participant User
    participant ProfileEditor as ProfileEditor<br/>(Client Component)
    participant AppContext as useApp Context
    participant ServerAction as updateProfileAction<br/>(Server Action)
    participant Firebase as Firebase Admin
    participant DB as PostgreSQL
    participant Router as Next.js Router

    User->>ProfileEditor: Edit profile fields
    User->>ProfileEditor: Click "Save"
    ProfileEditor->>AppContext: Check isOAuthUser
    AppContext-->>ProfileEditor: OAuth status
    
    ProfileEditor->>ServerAction: updateProfileAction(formData)
    
    ServerAction->>ServerAction: Validate input (updateProfileSchema)
    
    alt Email changed and not OAuth user
        ServerAction->>Firebase: Check if email exists
        Firebase-->>ServerAction: Email available
        ServerAction->>Firebase: updateUser(uid, {email})
        Firebase-->>ServerAction: Email updated
    end
    
    ServerAction->>DB: updateUserProfile(userId, data)
    DB-->>ServerAction: Updated profile
    ServerAction->>ServerAction: revalidatePath('/account')
    ServerAction-->>ProfileEditor: {success: true, profile}
    
    ProfileEditor->>AppContext: refreshProfile()
    ProfileEditor->>Router: router.refresh()
    ProfileEditor->>ProfileEditor: Show success toast
    ProfileEditor-->>User: Display success message
```

### Component Interaction Sequence

```mermaid
sequenceDiagram
    participant User
    participant AccountInteractive as AccountInteractive<br/>(Client)
    participant CalculatorTab as CalculatorInterface
    participant SubscriptionTab as SubscriptionManagement
    participant UsageTab as UsageDashboard
    participant OrdersTab as OrdersView
    participant ProfileTab as ProfileEditor
    participant SubscriptionHook as useSubscription Hook
    participant AppContext as useApp Context

    User->>AccountInteractive: Page loaded with initial data
    AccountInteractive->>AccountInteractive: Initialize tabs (default: calculator)
    
    alt User clicks Calculator tab
        AccountInteractive->>CalculatorTab: Render CalculatorInterface
        CalculatorTab-->>User: Display calculators
    else User clicks Subscription tab
        AccountInteractive->>SubscriptionTab: Render with initialUsageStats
        SubscriptionTab->>SubscriptionHook: useSubscription()
        SubscriptionHook-->>SubscriptionTab: Current tier/role
        SubscriptionTab-->>User: Display subscription info
    else User clicks Usage tab
        AccountInteractive->>UsageTab: Render with initialUsageStats & initialHistory
        UsageTab-->>User: Display usage dashboard
    else User clicks Orders tab
        AccountInteractive->>OrdersTab: Render with initialOrders
        OrdersTab-->>User: Display order history
    else User clicks Profile tab
        AccountInteractive->>ProfileTab: Render with initialProfile
        ProfileTab->>AppContext: useApp() for profile state
        AppContext-->>ProfileTab: Profile data & isOAuthUser
        ProfileTab-->>User: Display profile editor
    end
```

---

## Table of Contents

1. [Account Page Structure](#account-page-structure)
2. [Profile Editor](#profile-editor)
3. [Subscription Management](#subscription-management)
4. [Usage Dashboard](#usage-dashboard)
5. [Calculator Interface](#calculator-interface)
6. [Order History](#order-history)
7. [Best Practices](#best-practices)

---

## Account Page Structure

### Main Account Page

**Location:** `app/(customer)/(main)/account/page.tsx`

The account page uses a **Server Component** architecture with progressive data loading via Suspense boundaries. Initial data is fetched server-side for faster initial render, with client components handling interactivity.

```typescript
import { Suspense } from "react";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { Section } from "@/shared/components/custom-ui/section";
import { AccountInteractive } from "./components/account-interactive";
import { AccountDataLoader } from "./components/account-data-loader";

export default async function AccountPage() {
  return (
    <PageLayout variant="customer">
      <Section maxWidth="7xl" padding="sm">
        <div className="mb-8 space-y-2">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            My Account
          </h1>
          <p className="text-lg text-muted-foreground">
            Manage your profile, subscription, and usage
          </p>
        </div>

        <Suspense fallback={<AccountLoadingPlaceholder />}>
          <AccountDataLoader>
            {(data) => (
              <AccountInteractive
                initialProfile={data.profile}
                initialUsageStats={data.usageStats}
                initialHistory={data.history}
                initialOrders={data.orders}
              />
            )}
          </AccountDataLoader>
        </Suspense>
      </Section>
    </PageLayout>
  );
}
```

### Account Data Loader

**Location:** `app/(customer)/(main)/account/components/account-data-loader.tsx`

Server Component that fetches initial data in parallel for optimal performance:

```typescript
export async function AccountDataLoader({ children }: AccountDataLoaderProps) {
  const authResult = await getServerUser();
  
  if (authResult) {
    const [profile, usageData, orders] = await Promise.all([
      getUserProfile(authResult.user.id),
      getUsageStats(authResult.user.id, { ... }),
      getCalculationHistory(authResult.user.id, { limit: 10 }),
      getCustomerOrders(authResult.user.id, { page: 1, limit: 20 }),
    ]);
    
    return children({
      profile,
      usageStats: usageData.usageStats,
      history: usageData.history,
      orders,
    });
  }
  
  return children({ profile: null, usageStats: null, history: null, orders: null });
}
```

### Account Interactive Component

**Location:** `app/(customer)/(main)/account/components/account-interactive.tsx`

Client component that handles tab navigation and displays content:

```typescript
'use client';

export function AccountInteractive({
  initialProfile,
  initialUsageStats,
  initialHistory,
  initialOrders,
}: AccountInteractiveProps) {
  return (
    <Tabs defaultValue="calculator" className="space-y-6">
      <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
        <TabsTrigger value="calculator">Calculator</TabsTrigger>
        <TabsTrigger value="subscription">Subscription</TabsTrigger>
        <TabsTrigger value="usage">Usage</TabsTrigger>
        <TabsTrigger value="orders">Orders</TabsTrigger>
        <TabsTrigger value="profile">Profile</TabsTrigger>
      </TabsList>

      <TabsContent value="calculator">
        <CalculatorInterface />
      </TabsContent>

      <TabsContent value="subscription">
        <SubscriptionManagement initialUsageStats={initialUsageStats} />
      </TabsContent>

      <TabsContent value="usage">
        <UsageDashboard
          initialUsageStats={initialUsageStats}
          initialHistory={initialHistory}
        />
      </TabsContent>

      <TabsContent value="orders">
        <OrdersView initialOrders={initialOrders} />
      </TabsContent>

      <TabsContent value="profile">
        <ProfileEditor initialProfile={initialProfile} />
      </TabsContent>
    </Tabs>
  );
}
```

**Tab Order:** Calculator (default) → Subscription → Usage → Orders → Profile

---

## Profile Editor

### Overview

The Profile Editor allows users to update their personal information, including name, email, phone, address, and timezone. It uses **Server Actions** for mutations and the `useApp` context for profile state management.

**Location:** `app/(customer)/(main)/account/components/profile-editor.tsx`

### Key Features

- **OAuth Detection:** Email field is disabled for Google/OAuth users (detected via `useApp` context)
- **Server-Side Validation:** Input validation via `updateProfileSchema`
- **Firebase Integration:** Email changes update both database and Firebase Auth
- **Optimistic Updates:** Immediate feedback on save with toast notifications
- **Initial Data Support:** Accepts `initialProfile` prop from Server Component for faster initial render

### Server Action Integration

**Update Profile Action:**

**Location:** `app/(customer)/(main)/account/actions.ts`

```typescript
import { updateProfileAction } from '@/app/(customer)/(main)/account/actions';

const handleSave = async () => {
  setSaving(true);
  setError('');
  
  const result = await updateProfileAction({
    name: formData.name,
    email: formData.email, // Only processed if not OAuth user
    phone: formData.phone || null,
    address: formData.address || null,
    timezone: formData.timezone,
  });
  
  if (result.success) {
    setSuccess(true);
    toast.success('Profile updated successfully!');
    refreshProfile(); // Refresh app context
    router.refresh(); // Refresh server components
  } else {
    setError(result.error || 'Failed to update profile');
    toast.error(result.error || 'Failed to update profile');
  }
  
  setSaving(false);
};
```

**Server Action Implementation:**

```typescript
'use server';

export async function updateProfileAction(
  data: UpdateProfileInput
): Promise<UpdateProfileResult> {
  const authResult = await requireServerAuth();
  
  // Validate input
  const validationResult = validateInput(updateProfileSchema, data);
  
  // Check OAuth status
  const firebaseUser = await adminAuth.getUser(authResult.firebaseUser.uid);
  const hasEmailProvider = firebaseUser.providerData.some(
    (provider) => provider.providerId === 'password'
  );
  
  // Update Firebase email if changed and not OAuth
  if (email && email !== authResult.user.email && hasEmailProvider) {
    await adminAuth.updateUser(authResult.firebaseUser.uid, { email });
  }
  
  // Update database
  const profile = await updateUserProfile(authResult.user.id, {
    name, email, phone, address, timezone
  });
  
  revalidatePath('/account');
  
  return { success: true, profile };
}
```

### Context Integration

The component uses `useApp` context for profile state:

```typescript
const { profile, profileLoading, profileError, isOAuthUser, refreshProfile } = useApp();

// Initialize form with initialProfile (from Server Component) or context profile
const [formData, setFormData] = useState({
  name: initialProfile?.name || profile?.name || '',
  email: initialProfile?.email || profile?.email || '',
  phone: initialProfile?.phone || profile?.phone || '',
  address: initialProfile?.address || profile?.address || '',
});
```

### Form Fields

```typescript
interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  role: string;
  timezone: string | null;
  createdAt: Date;
  updatedAt: Date;
}
```

**Note:** The `notes` field mentioned in older documentation is not present in the current implementation. The profile includes `timezone` instead.

---

## Subscription Management

### Overview

The Subscription Management component displays the user's current subscription tier, usage statistics, plan features, and billing actions. It accepts `initialUsageStats` from the Server Component for faster initial render.

**Location:** `app/(customer)/(main)/account/components/subscription-management.tsx`

### Key Features

- **Current Plan Display:** Tier, price, billing cycle (from `useSubscription` hook)
- **Usage Meter:** Visual progress bar for calculator usage
- **Plan Features:** List of features included in current tier
- **Upgrade/Downgrade:** Links to pricing page
- **Stripe Portal:** Manage subscription via Stripe Customer Portal
- **Server-Side Data:** Accepts `initialUsageStats` prop to avoid loading state

### Component Structure

```typescript
export function SubscriptionManagement({
  initialUsageStats,
}: SubscriptionManagementProps) {
  const { role, isLoading } = useSubscription();
  const usageStats = initialUsageStats || null;
  const tierConfig = getTierConfig(role);
  
  // Display current plan, usage stats, and manage subscription button
}
```

### Usage Statistics

The component receives usage stats from the Server Component:

```typescript
interface UsageStats {
  currentUsage: number;
  usageLimit: number | null;
  percentageUsed: number;
  limitReached?: boolean;
  resetDate?: string;
}

// Usage stats are fetched server-side in AccountDataLoader
const usageStats = initialUsageStats || null;

// Display usage
{usageStats?.usageLimit !== null && (
  <>
    <Progress value={usageStats.percentageUsed} className="h-2" />
    <div className="flex items-center justify-between text-sm">
      <span>{usageStats.percentageUsed}% used</span>
      <span>Resets on {new Date(usageStats.resetDate).toLocaleDateString()}</span>
    </div>
  </>
)}
```

### Stripe Customer Portal

```typescript
<ManageSubscriptionButton className="flex-1">
  Manage Subscription
</ManageSubscriptionButton>

// ManageSubscriptionButton creates portal session via /api/subscriptions/portal-link
// and redirects user to Stripe Customer Portal
```

---

## Usage Dashboard

### Overview

The Usage Dashboard shows detailed calculator usage history and statistics. It accepts both `initialUsageStats` and `initialHistory` from the Server Component for faster initial render.

**Location:** `app/(customer)/(main)/account/components/usage-dashboard.tsx`

### Key Features

- **Usage Summary:** Total calculations this month with progress indicator
- **History Table:** Past calculations with timestamps (last 10 shown initially)
- **Export Options:** Download usage data (tier-dependent)
- **Visual Analytics:** Charts and graphs for usage trends
- **Server-Side Data:** Accepts `initialUsageStats` and `initialHistory` props

### Component Structure

```typescript
export function UsageDashboard({
  initialUsageStats,
  initialHistory,
}: UsageDashboardProps) {
  // Uses initial data from Server Component
  // Can fetch additional history on demand
}
```

### Usage History Table

```typescript
interface CalculatorUsageRecord {
  id: string;
  calculationType: string; // 'mortgage' | 'loan' | 'investment' | 'retirement'
  createdAt: Date;
  calculationTime: number; // milliseconds
}

// History is fetched server-side in AccountDataLoader (limit: 10)
const history = initialHistory || [];

<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Type</TableHead>
      <TableHead>Date</TableHead>
      <TableHead>Time</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    {history.map(record => (
      <TableRow key={record.id}>
        <TableCell className="capitalize">{record.calculationType}</TableCell>
        <TableCell>{new Date(record.createdAt).toLocaleDateString()}</TableCell>
        <TableCell>{record.calculationTime}ms</TableCell>
      </TableRow>
    ))}
  </TableBody>
</Table>
```

---

## Order History

### Overview

The Order History component displays past one-time purchases and order details. It accepts `initialOrders` from the Server Component for faster initial render.

**Location:** `app/(customer)/(main)/orders/components/orders-view.tsx`

**Used in:** Account page via `OrdersView` component

### Key Features

- **Order List:** Paginated list of past orders
- **Order Details:** View individual order information
- **Status Tracking:** Order status display (pending, completed, etc.)
- **Server-Side Data:** Accepts `initialOrders` prop (page 1, limit 20)

### Component Structure

```typescript
export function OrdersView({
  initialOrders,
}: OrdersViewProps) {
  // Uses initial data from Server Component
  // Can paginate to fetch more orders
}
```

### Order Data Structure

```typescript
interface OrdersData {
  orders: Array<{
    id: string;
    createdAt: Date;
    totalAmount: string | number;
    status: string;
  }>;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
  hasPrevious: boolean;
}

// Orders are fetched server-side in AccountDataLoader
const orders = initialOrders || null;
```

### Order Display

```typescript
{orders?.orders.map(order => (
  <Card key={order.id}>
    <CardHeader>
      <CardTitle>Order #{order.id.slice(0, 8)}</CardTitle>
      <CardDescription>
        {new Date(order.createdAt).toLocaleDateString()}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <div className="flex justify-between">
        <span>Total: ${order.totalAmount}</span>
        <Badge>{order.status}</Badge>
      </div>
    </CardContent>
  </Card>
))}
```

---

## Calculator Interface

### Overview

The Calculator Interface provides direct access to financial calculators from the account page, with feature gating based on subscription tier. This is the default tab when users visit the account page.

**Location:** `app/(customer)/(main)/account/components/calculator-interface.tsx`

### Key Features

- **Default Tab:** Calculator tab is the default view (`defaultValue="calculator"`)
- **Feature Gating:** Calculators are gated by subscription tier using permission system
- **Free Calculators:** Some calculators (like mortgage) are available to all users
- **Tier-Based Access:** Investment and retirement calculators require higher tiers

### Calculator Selection

The component uses the calculator permission system to determine access:

```typescript
import { isCalculatorFree, CALCULATOR_TIER_REQUIREMENTS } from '@/shared/utils/permissions/calculator-permissions';

// Calculators are displayed with tier-based access control
// Free calculators (mortgage) are available to all users
// Other calculators require appropriate subscription tier
```

### Component Structure

The calculator interface integrates with the main calculator route components and uses the same permission checking system as the dedicated calculator page.

**Note:** The actual calculator implementation may vary. Refer to the calculator system documentation for detailed calculator component structure.

---

## Best Practices

### 1. Use Server Components for Initial Data Fetching

```typescript
// ✅ CORRECT: Fetch initial data in Server Component
export default async function AccountPage() {
  return (
    <Suspense fallback={<LoadingPlaceholder />}>
      <AccountDataLoader>
        {(data) => (
          <AccountInteractive
            initialProfile={data.profile}
            initialUsageStats={data.usageStats}
            initialHistory={data.history}
            initialOrders={data.orders}
          />
        )}
      </AccountDataLoader>
    </Suspense>
  );
}

// ❌ WRONG: Fetch all data client-side
export default function AccountPage() {
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    fetchProfile().then(setProfile);
  }, []);
  // ...
}
```

### 2. Use Server Actions for Mutations

```typescript
// ✅ CORRECT: Use Server Actions for profile updates
const handleSave = async () => {
  const result = await updateProfileAction(formData);
  if (result.success) {
    toast.success('Profile updated successfully!');
    refreshProfile();
    router.refresh();
  }
};

// ❌ WRONG: Use API routes for mutations
const handleSave = async () => {
  await fetch('/api/customer/profile', {
    method: 'PUT',
    body: JSON.stringify(formData),
  });
};
```

### 3. Handle OAuth Users in Server Actions

```typescript
// ✅ CORRECT: Check OAuth status server-side
const firebaseUser = await adminAuth.getUser(uid);
const hasEmailProvider = firebaseUser.providerData.some(
  (provider) => provider.providerId === 'password'
);

if (!hasEmailProvider && email !== currentEmail) {
  return { success: false, error: 'Cannot change email for OAuth accounts' };
}

// ❌ WRONG: Only check OAuth client-side
if (isOAuthUser) {
  // Client-side check can be bypassed
}
```

### 4. Accept Initial Data Props

```typescript
// ✅ CORRECT: Accept initial data from Server Component
export function ProfileEditor({ initialProfile }: ProfileEditorProps) {
  const [formData, setFormData] = useState({
    name: initialProfile?.name || '',
    email: initialProfile?.email || '',
    // ...
  });
  
  // Use initialProfile to avoid loading state
}

// ❌ WRONG: Always fetch data client-side
export function ProfileEditor() {
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    fetchProfile().then(setProfile);
  }, []);
  // Shows loading state even when data is available server-side
}
```

### 5. Use Suspense Boundaries

```typescript
// ✅ CORRECT: Wrap async Server Components in Suspense
<Suspense fallback={<AccountLoadingPlaceholder />}>
  <AccountDataLoader>
    {(data) => <AccountInteractive {...data} />}
  </AccountDataLoader>
</Suspense>

// ❌ WRONG: No Suspense boundary
<AccountDataLoader>
  {(data) => <AccountInteractive {...data} />}
</AccountDataLoader>
```

### 6. Revalidate After Mutations

```typescript
// ✅ CORRECT: Revalidate path after server action
'use server';
export async function updateProfileAction(data: UpdateProfileInput) {
  await updateUserProfile(userId, data);
  revalidatePath('/account'); // Update cached data
  return { success: true };
}

// ❌ WRONG: Don't revalidate
export async function updateProfileAction(data: UpdateProfileInput) {
  await updateUserProfile(userId, data);
  return { success: true }; // Cache is stale
}
```

### 7. Provide Clear User Feedback

```typescript
// ✅ CORRECT: Toast notifications + inline success
const result = await updateProfileAction(formData);
if (result.success) {
  setSuccess(true);
  toast.success('Profile updated successfully!');
  setTimeout(() => setSuccess(false), 3000);
} else {
  setError(result.error);
  toast.error(result.error);
}

// ❌ WRONG: Silent update
await updateProfileAction(formData);
```

---

## Related Documentation

- [Authentication System](../core/authentication-system.md) - Firebase Auth and user management
- [Subscription Architecture](./subscription-architecture.md) - Subscription tiers and billing
- [Calculator System](./calculator-system.md) - Calculator implementation and permissions
- [Order System](./order-system.md) - Order management and history
- [API Architecture](../core/api-architecture.md) - API design patterns
- [Server Actions](../core/server-actions.md) - Server action patterns (if documented)

---

## Data Flow Summary

1. **Initial Load:**
   - Server Component (`AccountPage`) renders
   - `AccountDataLoader` fetches data in parallel (profile, usage, history, orders)
   - Data passed as props to `AccountInteractive` (client component)
   - No loading state for initial render

2. **Profile Update:**
   - User submits form in `ProfileEditor`
   - `updateProfileAction` (server action) validates and updates
   - Firebase Auth updated if email changed (non-OAuth users only)
   - Database updated via `updateUserProfile`
   - `revalidatePath('/account')` refreshes cache
   - Client refreshes context and router

3. **Subscription Management:**
   - Uses `useSubscription` hook for current tier
   - Displays `initialUsageStats` from Server Component
   - Stripe Portal accessed via `ManageSubscriptionButton`

4. **Usage & Orders:**
   - Initial data from Server Component
   - Can fetch additional pages client-side if needed

---

*Last Updated: January 2025*

