# Usage Tracking - Domain Architecture

## Overview

CalcPro tracks calculator usage per user with monthly limits based on subscription tiers. The system uses Prisma/PostgreSQL for usage storage, automatic limit enforcement, and provides real-time usage statistics to users and admins.

**Key Features:**
- **Monthly Limits:** 50 (Basic), 500 (Pro), Unlimited (Enterprise)
- **Automatic Tracking:** Every calculation is logged
- **Real-Time Stats:** Current usage, limit, percentage used
- **Monthly Reset:** Usage resets on the 1st of each month
- **Usage History:** Full calculation history with inputs/results

---

## Table of Contents

1. [CalculatorUsage Model](#calculatorusage-model)
2. [Usage Tracking Flow](#usage-tracking-flow)
3. [Usage Statistics API](#usage-statistics-api)
4. [Limit Enforcement](#limit-enforcement)
5. [Usage Dashboard](#usage-dashboard)
6. [Best Practices](#best-practices)

---

## CalculatorUsage Model

### Prisma Schema

**Location:** `project/infrastructure/database/prisma/schema.prisma`

```prisma
model CalculatorUsage {
  id                String    @id @default(uuid())
  userId            String    @map("user_id")
  user              User      @relation(fields: [userId], references: [id])
  
  // Usage details
  calculationType   String    @map("calculation_type") // "mortgage", "loan", "investment", "retirement"
  inputData         Json      @map("input_data")       // Store calculation inputs
  resultData        Json      @map("result_data")      // Store calculation results
  calculationTime   Int       @map("calculation_time") // milliseconds
  
  createdAt         DateTime  @default(now()) @map("created_at")
  
  // Indexes for efficient querying
  @@index([userId, createdAt])
  @@index([userId, calculationType, createdAt])
  @@map("calculator_usage")
}
```

### TypeScript Interface

```typescript
interface CalculatorUsageRecord {
  id: string;
  userId: string;
  calculationType: 'mortgage' | 'loan' | 'investment' | 'retirement';
  inputData: Record<string, any>;
  resultData: Record<string, any>;
  calculationTime: number;  // milliseconds
  createdAt: Date;
}
```

### Example Record

```json
{
  "id": "usage_abc123",
  "userId": "user_xyz789",
  "calculationType": "mortgage",
  "inputData": {
    "loanAmount": 300000,
    "interestRate": 3.5,
    "loanTerm": 30,
    "downPayment": 60000
  },
  "resultData": {
    "monthlyPayment": 1347.13,
    "totalPayment": 485000.75,
    "totalInterest": 245000.75
  },
  "calculationTime": 125,
  "createdAt": "2025-12-03T10:30:45.123Z"
}
```

---

## Usage Tracking Flow

### Calculation with Tracking

```mermaid
sequenceDiagram
    participant User
    participant Client (Hook)
    participant API (/api/calculator/calculate)
    participant Prisma
    participant CalculatorUsage Table
    
    User->>Client: Input calculation data
    Client->>API: POST with type + inputs
    API->>API: Verify authentication
    API->>API: Check subscription tier
    API->>API: Verify tier has access to calc type
    
    API->>Prisma: Count usage for current month
    Prisma->>CalculatorUsage Table: SELECT COUNT(*) WHERE userId AND createdAt >= startOfMonth
    CalculatorUsage Table-->>Prisma: Usage count
    Prisma-->>API: currentUsage: 45
    
    API->>API: Check if limit reached (45 < 50 = OK)
    API->>API: Perform calculation
    
    API->>Prisma: Create usage record
    Prisma->>CalculatorUsage Table: INSERT calculation + results
    CalculatorUsage Table-->>Prisma: Created
    Prisma-->>API: Success
    
    API-->>Client: Return results
    Client-->>User: Display results
```

---

## Usage Statistics API

### GET /api/calculator/usage

**Location:** `project/app/api/calculator/usage/route.ts`

```typescript
async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    // Get subscription tier from Firebase custom claims
    const stripeRole = authResult.firebaseUser.stripeRole as string | undefined;
    
    if (!stripeRole || !Object.values(SUBSCRIPTION_TIERS).includes(stripeRole as any)) {
      return NextResponse.json({
        currentUsage: 0,
        usageLimit: null,
        percentageUsed: 0,
        limitReached: false,
      });
    }

    const tierConfig = SUBSCRIPTION_TIER_CONFIG[stripeRole];
    const usageLimit = tierConfig.features.maxCalculationsPerMonth === -1 
      ? null   // Unlimited
      : tierConfig.features.maxCalculationsPerMonth;

    // Count calculations for current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const currentUsage = await prisma.calculatorUsage.count({
      where: {
        userId: authResult.user.id,
        createdAt: {
          gte: startOfMonth,
        },
      },
    });

    const percentageUsed = usageLimit === null ? 0 : Math.min(100, (currentUsage / usageLimit) * 100);
    const limitReached = usageLimit !== null && currentUsage >= usageLimit;

    // Calculate reset date (start of next month)
    const resetDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    return NextResponse.json({
      currentUsage,
      usageLimit,
      percentageUsed: Math.round(percentageUsed * 100) / 100,
      limitReached,
      resetDate: resetDate.toISOString(),
    });
  } catch (error) {
    debugLog.error('Error fetching usage stats', {
      service: 'calculator-api',
      operation: 'GET',
    }, error);

    return NextResponse.json(
      { error: 'Failed to fetch usage statistics' },
      { status: 500 }
    );
  }
}
```

### Response Format

```typescript
interface UsageStatsResponse {
  currentUsage: number;       // Number of calculations this month
  usageLimit: number | null;  // Monthly limit (null = unlimited)
  percentageUsed: number;     // Percentage of limit used (0-100)
  limitReached: boolean;      // Whether limit is reached
  resetDate: string;          // ISO date of next reset
}
```

### Example Responses

**Pro User (45 of 500 used):**

```json
{
  "currentUsage": 45,
  "usageLimit": 500,
  "percentageUsed": 9.0,
  "limitReached": false,
  "resetDate": "2026-01-01T00:00:00.000Z"
}
```

**Basic User (50 of 50 used - Limit Reached):**

```json
{
  "currentUsage": 50,
  "usageLimit": 50,
  "percentageUsed": 100.0,
  "limitReached": true,
  "resetDate": "2026-01-01T00:00:00.000Z"
}
```

**Enterprise User (Unlimited):**

```json
{
  "currentUsage": 1250,
  "usageLimit": null,
  "percentageUsed": 0,
  "limitReached": false,
  "resetDate": "2026-01-01T00:00:00.000Z"
}
```

---

## Limit Enforcement

### Server-Side Enforcement

**Location:** `project/app/api/calculator/calculate/route.ts`

```typescript
// Check usage limit BEFORE performing calculation
const now = new Date();
const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
const tierConfig = SUBSCRIPTION_TIER_CONFIG[stripeRole];
const usageLimit = tierConfig.features.maxCalculationsPerMonth === -1 
  ? null 
  : tierConfig.features.maxCalculationsPerMonth;

if (usageLimit !== null) {
  const usageCount = await prisma.calculatorUsage.count({
    where: {
      userId: authResult.user.id,
      createdAt: {
        gte: startOfMonth,
      },
    },
  });

  if (usageCount >= usageLimit) {
    return NextResponse.json({
      error: 'Monthly calculation limit reached. Please upgrade your plan or wait for the next billing cycle.',
      currentUsage: usageCount,
      usageLimit: usageLimit,
      resetDate: new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString(),
    }, { status: 403 });
  }
}

// Proceed with calculation...
```

### Client-Side Check (UX)

```typescript
// useCalculator hook
const calculate = useCallback(async (type, inputs) => {
  // Check usage limit via API first
  try {
    const limitCheck = await authenticatedFetchJson<{ limitReached: boolean }>('/api/calculator/usage');
    if (limitCheck?.limitReached) {
      setError('You have reached your monthly calculation limit. Please upgrade your plan or wait for the next billing cycle.');
      setIsLoading(false);
      return null;
    }
  } catch (limitError) {
    // If limit check fails, allow calculation to proceed (server will enforce)
    debugLog.warn('Could not check usage limit', {}, limitError);
  }

  // Perform calculation...
}, [user, role]);
```

---

## Usage Dashboard

### Usage Meter Component

```typescript
interface UsageMeterProps {
  currentUsage: number;
  usageLimit: number | null;
  resetDate: string;
}

export function UsageMeter({ currentUsage, usageLimit, resetDate }: UsageMeterProps) {
  const isUnlimited = usageLimit === null;
  const percentageUsed = isUnlimited ? 0 : Math.min(100, (currentUsage / usageLimit) * 100);
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Calculator Usage</CardTitle>
        <CardDescription>
          {isUnlimited 
            ? `${currentUsage} calculations this month (Unlimited)`
            : `${currentUsage} of ${usageLimit} calculations used`
          }
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {!isUnlimited && (
          <div className="space-y-2">
            <Progress value={percentageUsed} className="h-2" />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{Math.round(percentageUsed)}% used</span>
              <span>Resets {formatDate(resetDate)}</span>
            </div>
          </div>
        )}
        
        {percentageUsed >= 90 && !isUnlimited && (
          <Alert variant="warning" className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You're approaching your monthly limit. Consider upgrading to Pro for 500 calculations/month.
            </AlertDescription>
          </Alert>
        )}
        
        {percentageUsed >= 100 && !isUnlimited && (
          <Alert variant="destructive" className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You've reached your monthly limit. <Link href="/pricing" className="underline">Upgrade now</Link> or wait until {formatDate(resetDate)}.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
```

### Usage History

```typescript
async function getUsageHistory(userId: string, limit: number = 10) {
  return await prisma.calculatorUsage.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      id: true,
      calculationType: true,
      createdAt: true,
      calculationTime: true,
      // Optionally include inputData and resultData for detailed history
    },
  });
}
```

---

## Monthly Reset Logic

### How Reset Works

The system uses **calendar months** for usage periods:
- **Period Start:** 1st day of the month at 00:00:00 UTC
- **Period End:** Last day of the month at 23:59:59 UTC
- **Reset:** Automatic on the 1st of next month (no cron needed)

### Query Logic

```typescript
// Always query from start of current month
const now = new Date();
const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

const currentUsage = await prisma.calculatorUsage.count({
  where: {
    userId: user.id,
    createdAt: {
      gte: startOfMonth,  // Only count records from this month
    },
  },
});
```

### Why This Works

- **No deletion needed:** Old records remain for history
- **Automatic reset:** Query naturally excludes previous months
- **Performance:** Index on `[userId, createdAt]` makes queries fast
- **Timezone-agnostic:** Uses UTC timestamps consistently

---

## Best Practices

### 1. Always Check Limits on Server

```typescript
// ✅ CORRECT: Server enforces limits
// Even if client bypasses checks, server will reject

// Client (UX feedback)
if (limitReached) {
  return <UpgradePrompt />;
}

// Server (security)
if (usageCount >= usageLimit) {
  return NextResponse.json({ error: 'Limit reached' }, { status: 403 });
}
```

### 2. Store Full Calculation Details

```typescript
// ✅ CORRECT: Store inputs and results for audit/history
await prisma.calculatorUsage.create({
  data: {
    userId: user.id,
    calculationType: 'mortgage',
    inputData: { loanAmount: 300000, interestRate: 3.5, ... },
    resultData: { monthlyPayment: 1347.13, ... },
    calculationTime: 125,
  },
});

// ❌ WRONG: Only increment counter (no history)
await prisma.calculatorUsage.update({
  where: { userId: user.id },
  data: { count: { increment: 1 } },
});
```

### 3. Handle Failed Tracking Gracefully

```typescript
// ✅ CORRECT: Don't fail calculation if tracking fails
try {
  await prisma.calculatorUsage.create({ data: usageData });
} catch (error) {
  debugLog.warn('Failed to save calculation history', {}, error);
  // Don't throw - return results anyway
}

return NextResponse.json({ results });
```

### 4. Provide Clear Upgrade Paths

```typescript
// ✅ CORRECT: Show specific benefits of upgrading
if (percentageUsed >= 90) {
  return (
    <Alert>
      You're at {Math.round(percentageUsed)}% of your {usageLimit} calculation limit.
      Upgrade to Pro for 500 calculations/month (10x more!).
      <Button href="/pricing">Upgrade Now</Button>
    </Alert>
  );
}
```

---

## Related Documentation

- [Calculator System](./calculator-system.md)
- [Subscription Architecture](./subscription-architecture.md)
- [Feature Gating](./feature-gating.md)
- [Data Models](./data-models.md)

---

*Last Updated: December 2025*

