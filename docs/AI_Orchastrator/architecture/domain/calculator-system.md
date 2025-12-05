# Calculator System - Domain Architecture

## Overview

The CalcPro Calculator System is the core feature of the application, providing financial calculation capabilities including mortgage, loan, investment, and retirement planning. The system integrates subscription-based access control, usage tracking, and comprehensive result visualization.

**Key Components:**
- **CalculatorService:** Pure calculation logic (mortgage, loan, investment, retirement)
- **useCalculator Hook:** React hook for client-side calculations with subscription validation
- **API Route:** Server-side calculation endpoint with authentication and usage tracking
- **Calculator Components:** UI components for each calculator type
- **Usage Tracking:** Monthly calculation limits based on subscription tier

---

## Table of Contents

1. [Calculator Types](#calculator-types)
2. [Calculation Service](#calculation-service)
3. [Client-Side Hook](#client-side-hook)
4. [API Endpoint](#api-endpoint)
5. [Access Control & Usage Limits](#access-control--usage-limits)
6. [Real Implementation Examples](#real-implementation-examples)
7. [Data Flow](#data-flow)

---

## Calculator Types

### Supported Calculators

```typescript
export type CalculationType = 
  | 'mortgage'    // Mortgage payment calculator
  | 'loan'        // Loan payment calculator
  | 'investment'  // Investment growth calculator
  | 'retirement'  // Retirement planning calculator
  | 'custom';     // Reserved for future use
```

### Mortgage Calculator

**Inputs:**

```typescript
interface MortgageInputs {
  loanAmount: number;           // Total loan amount
  interestRate: number;         // Annual percentage rate
  loanTerm: number;             // Years
  downPayment?: number;         // Optional down payment
  propertyTax?: number;         // Annual property tax
  homeInsurance?: number;       // Annual home insurance
  pmi?: number;                 // Private Mortgage Insurance (annual)
}
```

**Results:**

```typescript
interface MortgageResult {
  monthlyPayment: number;                      // Total monthly payment
  totalPayment: number;                        // Total paid over life of loan
  totalInterest: number;                       // Total interest paid
  monthlyPrincipalAndInterest: number;         // P&I portion
  monthlyTaxesAndInsurance?: number;           // Taxes + Insurance portion
  amortizationSchedule?: AmortizationScheduleEntry[]; // Full schedule
}
```

**Calculation Formula:**

```typescript
// Monthly payment calculation
const principal = loanAmount - downPayment;
const monthlyRate = interestRate / 100 / 12;
const numPayments = loanTerm * 12;

const monthlyPrincipalAndInterest = principal *
  (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
  (Math.pow(1 + monthlyRate, numPayments) - 1);

const monthlyTaxesAndInsurance = (propertyTax + homeInsurance + pmi) / 12;
const monthlyPayment = monthlyPrincipalAndInterest + monthlyTaxesAndInsurance;
```

### Loan Calculator

**Inputs:**

```typescript
interface LoanInputs {
  principal: number;      // Loan amount
  interestRate: number;   // Annual percentage rate
  term: number;           // Months
}
```

**Results:**

```typescript
interface LoanResult {
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
  amortizationSchedule?: AmortizationScheduleEntry[];
}
```

### Investment Calculator

**Inputs:**

```typescript
interface InvestmentInputs {
  initialInvestment: number;
  monthlyContribution?: number;
  annualInterestRate: number;       // Percentage
  years: number;
  compoundFrequency?: number;       // Default: 12 (monthly)
}
```

**Results:**

```typescript
interface InvestmentResult {
  futureValue: number;              // Total value at end
  totalContributions: number;       // Sum of all contributions
  totalInterest: number;            // Interest earned
  growthChart?: InvestmentGrowthEntry[]; // Yearly growth data
}
```

**Calculation Formula:**

```typescript
// Future value of initial investment
const futureValueOfInitial = initialInvestment *
  Math.pow(1 + monthlyRate, totalPeriods);

// Future value of monthly contributions
const futureValueOfContributions = monthlyContribution *
  ((Math.pow(1 + monthlyRate, totalPeriods) - 1) / monthlyRate);

const futureValue = futureValueOfInitial + futureValueOfContributions;
```

### Retirement Calculator

**Inputs:**

```typescript
interface RetirementInputs {
  currentAge: number;
  retirementAge: number;
  currentSavings: number;
  monthlyContribution: number;
  annualReturnRate: number;              // Percentage
  expectedRetirementSpending: number;    // Monthly
  lifeExpectancy?: number;               // Default: 85
}
```

**Results:**

```typescript
interface RetirementResult {
  retirementSavings: number;          // Total savings at retirement
  yearsInRetirement: number;          // Years of retirement
  monthlyRetirementIncome: number;    // Safe monthly withdrawal
  isOnTrack: boolean;                 // Meeting retirement goals?
  shortfall?: number;                 // Amount short (if not on track)
  surplus?: number;                   // Amount over (if on track)
  recommendations?: string[];         // Personalized recommendations
}
```

**Calculation Logic:**

```typescript
// Calculate savings at retirement
const yearsToRetirement = retirementAge - currentAge;
const monthlyRate = annualReturnRate / 100 / 12;
const totalMonths = yearsToRetirement * 12;

const futureValueOfCurrentSavings = currentSavings *
  Math.pow(1 + monthlyRate, totalMonths);

const futureValueOfContributions = monthlyContribution *
  ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate);

const retirementSavings = futureValueOfCurrentSavings + futureValueOfContributions;

// Apply 4% safe withdrawal rule
const safeWithdrawalRate = 0.04;
const requiredSavings = (expectedRetirementSpending * 12) / safeWithdrawalRate;

const isOnTrack = retirementSavings >= requiredSavings;
```

---

## Calculation Service

### CalculatorService Class

**Location:** `project/features/calculator/services/calculator-service.ts`

```typescript
export class CalculatorService {
  /**
   * Calculate mortgage payment
   */
  static calculateMortgage(inputs: MortgageInputs): MortgageResult {
    const startTime = Date.now();

    try {
      const { loanAmount, interestRate, loanTerm, downPayment = 0, propertyTax = 0, homeInsurance = 0, pmi = 0 } = inputs;

      const principal = loanAmount - downPayment;
      const monthlyRate = interestRate / 100 / 12;
      const numPayments = loanTerm * 12;

      // Calculate monthly principal and interest
      const monthlyPrincipalAndInterest = principal *
        (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
        (Math.pow(1 + monthlyRate, numPayments) - 1);

      const monthlyTaxesAndInsurance = (propertyTax + homeInsurance + pmi) / 12;
      const monthlyPayment = monthlyPrincipalAndInterest + monthlyTaxesAndInsurance;

      const totalPayment = monthlyPayment * numPayments;
      const totalInterest = totalPayment - principal;

      // Generate amortization schedule
      const amortizationSchedule = this.generateMortgageAmortizationSchedule(
        principal,
        monthlyRate,
        numPayments,
        monthlyPrincipalAndInterest
      );

      const calculationTime = Date.now() - startTime;

      debugLog.info('Mortgage calculation completed', {
        service: 'calculator-service',
        operation: 'calculateMortgage',
      }, {
        calculationTime: `${calculationTime}ms`,
      });

      return {
        monthlyPayment: Math.round(monthlyPayment * 100) / 100,
        totalPayment: Math.round(totalPayment * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
        monthlyPrincipalAndInterest: Math.round(monthlyPrincipalAndInterest * 100) / 100,
        monthlyTaxesAndInsurance: Math.round(monthlyTaxesAndInsurance * 100) / 100,
        amortizationSchedule,
      };
    } catch (error) {
      debugLog.error('Error calculating mortgage', {
        service: 'calculator-service',
        operation: 'calculateMortgage',
      }, error);
      throw new Error('Failed to calculate mortgage payment');
    }
  }

  /**
   * Perform calculation based on type
   */
  static performCalculation(
    type: CalculationType,
    inputs: MortgageInputs | LoanInputs | InvestmentInputs | RetirementInputs
  ): CalculationResponse {
    const startTime = Date.now();
    let results: MortgageResult | LoanResult | InvestmentResult | RetirementResult;

    switch (type) {
      case 'mortgage':
        results = this.calculateMortgage(inputs as MortgageInputs);
        break;
      case 'loan':
        results = this.calculateLoan(inputs as LoanInputs);
        break;
      case 'investment':
        results = this.calculateInvestment(inputs as InvestmentInputs);
        break;
      case 'retirement':
        results = this.calculateRetirement(inputs as RetirementInputs);
        break;
      default:
        throw new Error(`Unsupported calculation type: ${type}`);
    }

    return {
      type,
      inputs: inputs as unknown as Record<string, unknown>,
      results,
      calculationTime: Date.now() - startTime,
    };
  }
}
```

---

## Client-Side Hook

### useCalculator Hook

**Location:** `project/features/calculator/hooks/use-calculator.ts`

```typescript
export function useCalculator(): UseCalculatorResult {
  const { user } = useAuth();
  const { role, isLoading: subscriptionLoading } = useSubscription();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);

  const calculate = useCallback(
    async (type: CalculationType, inputs: CalculatorInputs): Promise<CalculationResponse | null> => {
      if (!user) {
        setError('You must be logged in to use the calculator');
        return null;
      }

      setIsLoading(true);
      setError(null);

      try {
        // Check subscription access
        if (!role) {
          setError('You need an active subscription to use the calculator');
          setIsLoading(false);
          return null;
        }

        // Check calculator access using centralized permission system
        if (!hasCalculatorAccess(role, type)) {
          setError(`This calculation type is not available in your ${role} plan. Please upgrade.`);
          setIsLoading(false);
          return null;
        }

        // Check usage limit via API
        const limitCheck = await authenticatedFetchJson<{ limitReached: boolean }>('/api/calculator/usage');
        if (limitCheck?.limitReached) {
          setError('You have reached your monthly calculation limit. Please upgrade your plan.');
          setIsLoading(false);
          return null;
        }

        // Perform calculation (client-side for instant results)
        const result = CalculatorService.performCalculation(type, inputs);

        // Track usage via API (async, don't block result)
        authenticatedFetchJson('/api/calculator/calculate', {
          method: 'POST',
          body: JSON.stringify({ type, inputs, results: result.results }),
        }).catch(err => {
          debugLog.error('Error tracking calculation usage', { service: 'use-calculator' }, err);
        });

        setIsLoading(false);
        return result;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An error occurred';
        setError(errorMessage);
        setIsLoading(false);
        return null;
      }
    },
    [user, role]
  );

  return {
    calculate,
    isLoading,
    error,
    canUseCalculator: user !== null,
    usageLimitReached: usageStats?.percentageUsed === 100,
    usageStats,
  };
}
```

---

## API Endpoint

### POST /api/calculator/calculate

**Location:** `project/app/api/calculator/calculate/route.ts`

```typescript
async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await request.json();
    const { type, inputs } = body;

    // 1. Validate calculation type
    const validTypes: CalculationType[] = ['mortgage', 'loan', 'investment', 'retirement'];
    if (!type || !validTypes.includes(type)) {
      return NextResponse.json({ error: 'Invalid calculation type' }, { status: 400 });
    }

    // 2. Check subscription tier (from Firebase custom claims)
    const stripeRole = authResult.firebaseUser.stripeRole as string | undefined;
    
    if (!stripeRole || !Object.values(SUBSCRIPTION_TIERS).includes(stripeRole as any)) {
      return NextResponse.json({ error: 'Active subscription required' }, { status: 403 });
    }

    // 3. Check calculator access using centralized permission system
    if (!hasCalculatorAccess(stripeRole as SubscriptionTier, type)) {
      const requiredTier = CALCULATOR_TIER_REQUIREMENTS[type];
      return NextResponse.json({
        error: `This calculation type requires ${requiredTier} tier or higher. Your current plan: ${stripeRole}.`
      }, { status: 403 });
    }

    // 4. Check usage limit - only count gated calculators (free calculators don't count)
    if (!isCalculatorFree(type)) {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const tierConfig = getTierConfig(stripeRole as SubscriptionTier);
      const usageLimit = tierConfig.features.maxCalculationsPerMonth === -1 ? null : tierConfig.features.maxCalculationsPerMonth;
      
      if (usageLimit !== null) {
        // Count only gated calculators (exclude free ones)
        const freeCalculators = (Object.keys(CALCULATOR_TIER_REQUIREMENTS) as Array<keyof typeof CALCULATOR_TIER_REQUIREMENTS>)
          .filter(calc => isCalculatorFree(calc));
        
        const usageCount = await prisma.calculatorUsage.count({
          where: {
            userId: authResult.user.id,
            calculationType: { notIn: freeCalculators },
            createdAt: { gte: startOfMonth },
          },
        });

        if (usageCount >= usageLimit) {
          return NextResponse.json({
            error: 'Monthly calculation limit reached. Please upgrade or wait for next billing cycle.'
          }, { status: 403 });
        }
      }
    }

    // 5. Perform calculation
    const result = CalculatorService.performCalculation(type, inputs);

    // 6. Save calculation history
    await prisma.calculatorUsage.create({
      data: {
        userId: authResult.user.id,
        calculationType: type,
        inputData: inputs,
        resultData: result.results,
        calculationTime: result.calculationTime,
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    debugLog.error('Error performing calculation', { service: 'calculator-api' }, error);
    return NextResponse.json({ error: 'Failed to perform calculation' }, { status: 500 });
  }
}

export const POST = withUserProtection(postHandler, { rateLimitType: 'customer' });
```

---

## Access Control & Usage Limits

### Centralized Permission System

**Location:** `project/shared/utils/permissions/calculator-permissions.ts`

All calculator access rules are defined in a single source of truth to prevent inconsistencies:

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

**Design Pattern:** Single Source of Truth
- All calculator permissions defined in one place
- Used by both frontend and backend
- No hardcoded calculator names in logic
- If `requiredTier === null`, calculator is free (not gated)

### Usage Tracking

```prisma
// infrastructure/database/prisma/schema.prisma

model CalculatorUsage {
  id              String   @id @default(cuid())
  userId          String
  calculationType String
  inputData       Json
  resultData      Json
  calculationTime Int      // milliseconds
  createdAt       DateTime @default(now())
  
  @@index([userId, createdAt])
  @@index([userId, calculationType, createdAt])
  @@map("calculator_usage")
}
```

---

## Data Flow

### Calculation Request Flow

```mermaid
sequenceDiagram
    participant User
    participant UI (useCalculator Hook)
    participant CalculatorService
    participant API (/api/calculator/calculate)
    participant Firebase
    participant Prisma
    
    User->>UI: Input calculation data
    UI->>UI: Check if user logged in
    UI->>UI: Check subscription tier (stripeRole)
    UI->>UI: Verify tier has access to calc type
    UI->>API: GET /api/calculator/usage (check limit)
    API->>Prisma: Count usage for current month
    Prisma-->>API: Usage count
    API-->>UI: { limitReached: false }
    
    UI->>CalculatorService: performCalculation(type, inputs)
    CalculatorService-->>UI: Calculation results (instant)
    UI->>User: Display results
    
    UI->>API: POST /api/calculator/calculate (track usage)
    API->>Firebase: Verify token, check stripeRole
    Firebase-->>API: Verified, stripeRole: 'pro'
    API->>CalculatorService: performCalculation() (server-side verification)
    CalculatorService-->>API: Results
    API->>Prisma: Create CalculatorUsage record
    Prisma-->>API: Created
    API-->>UI: Success
```

---

## Related Documentation

- [Subscription Architecture](./subscription-architecture.md)
- [Feature Gating](./feature-gating.md)
- [Usage Tracking](./usage-tracking.md)
- [Firebase Integration](./firebase-integration.md)
- [Calculator Permissions](../shared/utils/permissions/calculator-permissions.ts) - Centralized permission system

---

*Last Updated: December 2025*

