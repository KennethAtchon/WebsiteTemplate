# TypeScript Patterns - Core Architecture

## Overview

Comprehensive TypeScript patterns and best practices used throughout the CalcPro project, including strict type safety, discriminated unions, generics, and Zod integration for runtime validation.

**Key Features:**
- Strict mode enabled
- Path aliases for clean imports
- Zod for runtime validation + type inference
- Discriminated unions for type safety
- Generic utilities for reusability

---

## Table of Contents

1. [TypeScript Configuration](#typescript-configuration)
2. [Type vs Interface](#type-vs-interface)
3. [Union Types & Literals](#union-types--literals)
4. [Generics](#generics)
5. [Type Guards](#type-guards)
6. [Utility Types](#utility-types)
7. [Zod Integration](#zod-integration)
8. [Real Project Examples](#real-project-examples)
9. [Best Practices](#best-practices)

---

## TypeScript Configuration

### tsconfig.json (Project Configuration)

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,                    // ✅ Strict mode enabled
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "paths": {
      "@/*": ["./*"],                  // Root alias
      "@/shared/*": ["./shared/*"],    // Shared code
      "@/features/*": ["./features/*"], // Features
      "@/infrastructure/*": ["./infrastructure/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules", ".next", "**/__tests__/**/*"]
}
```

### Strict Mode Benefits

```typescript
// ✅ With strict: true
function greet(name: string) {
  console.log(`Hello ${name.toUpperCase()}`); // OK
}
greet(null); // ❌ Error: null not assignable to string

// ❌ Without strict mode
greet(null); // Compiles, runtime error!
```

---

## Type vs Interface

### When to Use Interface

```typescript
// ✅ Use interface for object shapes
interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

// ✅ Interfaces can be extended
interface AdminUser extends User {
  adminLevel: number;
  permissions: string[];
}

// ✅ Interfaces can be merged (declaration merging)
interface User {
  createdAt: Date; // Adds to existing User interface
}
```

### When to Use Type

```typescript
// ✅ Use type for unions
type UserRole = 'customer' | 'admin' | 'staff' | 'user';
type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

// ✅ Use type for primitives
type ID = string;
type Timestamp = number;

// ✅ Use type for complex unions
type ApiResponse<T> = 
  | { success: true; data: T }
  | { success: false; error: string };

// ✅ Use type for mapped types
type Nullable<T> = {
  [K in keyof T]: T[K] | null;
};
```

---

## Union Types & Literals

### Discriminated Unions (Real Examples)

```typescript
// features/calculator/types/calculator.types.ts
export type CalculationType = 
  | 'mortgage' 
  | 'loan' 
  | 'investment' 
  | 'retirement' 
  | 'custom';

// Discriminated union for inputs
type CalculatorInputs = 
  | { type: 'mortgage'; inputs: MortgageInputs }
  | { type: 'loan'; inputs: LoanInputs }
  | { type: 'investment'; inputs: InvestmentInputs }
  | { type: 'retirement'; inputs: RetirementInputs };

// Type narrowing with discriminant
function calculateResult(request: CalculatorInputs) {
  switch (request.type) {
    case 'mortgage':
      // TypeScript knows request.inputs is MortgageInputs
      return calculateMortgage(request.inputs);
    
    case 'loan':
      // TypeScript knows request.inputs is LoanInputs
      return calculateLoan(request.inputs);
    
    case 'investment':
      return calculateInvestment(request.inputs);
    
    case 'retirement':
      return calculateRetirement(request.inputs);
  }
}
```

### Literal Types (Real Examples)

```typescript
// features/orders/types/order.types.ts
export type OrderStatus = 
  | 'pending' 
  | 'confirmed' 
  | 'processing' 
  | 'completed' 
  | 'cancelled';

export type PaymentStatus = 
  | 'pending' 
  | 'paid' 
  | 'failed' 
  | 'refunded';

// features/payments/types/payment.types.ts
export type PaymentSuccessType = 'subscription' | 'order';

// features/auth/types/auth.types.ts
export type UserRole = 'customer' | 'admin' | 'staff' | 'user';
```

---

## Generics

### Generic Functions

```typescript
// Generic API response wrapper
interface ApiResponse<T> {
  data: T;
  total?: number;
  page?: number;
}

async function fetchData<T>(url: string): Promise<ApiResponse<T>> {
  const response = await fetch(url);
  return response.json();
}

// Usage with type inference
const users = await fetchData<User[]>('/api/users');
// users.data is User[]

const order = await fetchData<Order>('/api/orders/123');
// order.data is Order
```

### Generic Components

```typescript
// Generic list component
interface ListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  keyExtractor: (item: T) => string;
  emptyMessage?: string;
}

function List<T>({ items, renderItem, keyExtractor, emptyMessage }: ListProps<T>) {
  if (items.length === 0) {
    return <div>{emptyMessage || 'No items'}</div>;
  }
  
  return (
    <ul>
      {items.map((item, index) => (
        <li key={keyExtractor(item)}>
          {renderItem(item, index)}
        </li>
      ))}
    </ul>
  );
}

// Usage
<List<User>
  items={users}
  renderItem={(user) => <UserCard user={user} />}
  keyExtractor={(user) => user.id}
/>

<List<Order>
  items={orders}
  renderItem={(order) => <OrderRow order={order} />}
  keyExtractor={(order) => order.id}
/>
```

### Generic Hooks

```typescript
// Generic data fetching hook
function useData<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetch(url)
      .then(res => res.json())
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [url]);

  return { data, loading, error };
}

// Usage
const { data: user } = useData<User>('/api/users/me');
// user is User | null

const { data: orders } = useData<Order[]>('/api/orders');
// orders is Order[] | null
```

---

## Type Guards

Type guards provide runtime type checking and allow TypeScript to narrow types safely. They eliminate the need for unsafe type assertions (`as any`).

### Basic Type Guards

```typescript
// Primitive type guard
function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && !isNaN(value);
}

// Usage
if (isString(input)) {
  console.log(input.toUpperCase()); // TypeScript knows input is string
}
```

### Object Type Guards (Real Examples)

```typescript
// features/auth/types/auth.types.ts
interface DatabaseUser {
  id: string;
  firebaseUid: string;
  email: string;
  name: string;
  role: string;
}

function isDatabaseUser(obj: any): obj is DatabaseUser {
  return (
    obj &&
    typeof obj.id === 'string' &&
    typeof obj.firebaseUid === 'string' &&
    typeof obj.email === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.role === 'string'
  );
}

// Usage in middleware
const dbUser = await prisma.user.findUnique({...});

if (isDatabaseUser(dbUser)) {
  // TypeScript knows all fields are present
  return { user: dbUser };
}
```

### Enum/Const Type Guards (Real Project Example)

**Location:** `project/shared/utils/type-guards/subscription-type-guards.ts`

Instead of unsafe type assertions, use type guards for enum-like values:

```typescript
import { SUBSCRIPTION_TIERS, SubscriptionTier } from '@/shared/constants/subscription.constants';

/**
 * Type guard to check if a value is a valid SubscriptionTier
 */
export function isSubscriptionTier(value: unknown): value is SubscriptionTier {
  if (typeof value !== 'string') {
    return false;
  }
  return Object.values(SUBSCRIPTION_TIERS).includes(value as SubscriptionTier);
}

/**
 * Safely narrows a value to SubscriptionTier or returns null
 * Use this when you want to handle invalid values gracefully
 */
export function toSubscriptionTier(value: unknown): SubscriptionTier | null {
  return isSubscriptionTier(value) ? value : null;
}

/**
 * Validates and narrows a value to SubscriptionTier, throwing if invalid
 * Use this when invalid values should cause errors
 */
export function assertSubscriptionTier(
  value: unknown,
  context = 'subscription tier validation'
): SubscriptionTier {
  if (!isSubscriptionTier(value)) {
    throw new Error(
      `Invalid ${context}: expected one of ${Object.values(SUBSCRIPTION_TIERS).join(', ')}, got ${typeof value === 'string' ? value : String(value)}`
    );
  }
  return value;
}
```

**Usage Pattern:**

```typescript
// ❌ BEFORE: Unsafe type assertion
const stripeRole = authResult.firebaseUser.stripeRole as SubscriptionTier | null | undefined;
if (stripeRole && Object.values(SUBSCRIPTION_TIERS).includes(stripeRole as any)) {
  const tierConfig = getTierConfig(stripeRole as any);
}

// ✅ AFTER: Type-safe with type guard
const stripeRole = toSubscriptionTier(authResult.firebaseUser.stripeRole);
if (stripeRole) {
  const tierConfig = getTierConfig(stripeRole); // Type-safe, no "as any"
}
```

**Benefits:**
- ✅ Runtime validation catches invalid values
- ✅ TypeScript correctly narrows types
- ✅ No unsafe `as any` assertions
- ✅ Clear error messages when validation fails

### Discriminated Union Type Guards

```typescript
// Payment success types
type PaymentResult = 
  | { success: true; orderId: string; amount: number }
  | { success: false; error: string };

function isSuccessResult(result: PaymentResult): result is { success: true; orderId: string; amount: number } {
  return result.success === true;
}

// Usage
const result = await processPayment();

if (isSuccessResult(result)) {
  console.log(`Order ${result.orderId} paid ${result.amount}`);
} else {
  console.error(result.error);
}
```

---

## Utility Types

### Built-in Utility Types

```typescript
// Partial - Make all properties optional
interface User {
  id: string;
  email: string;
  name: string;
}

type UserUpdate = Partial<User>;
// { id?: string; email?: string; name?: string }

// Pick - Select specific properties
type UserPublic = Pick<User, 'id' | 'name'>;
// { id: string; name: string }

// Omit - Exclude specific properties
type UserWithoutId = Omit<User, 'id'>;
// { email: string; name: string }

// Record - Create object type
type UserRoles = Record<string, UserRole>;
// { [key: string]: UserRole }

// Required - Make all properties required
type RequiredUser = Required<Partial<User>>;
```

### Custom Utility Types (Project Examples)

```typescript
// Make specific fields nullable
type Nullable<T, K extends keyof T> = Omit<T, K> & {
  [P in K]: T[P] | null;
};

// User with nullable phone and address
type UserWithNullables = Nullable<User, 'phone' | 'address'>;

// Deep partial (recursive)
type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// API response wrapper
type ApiResponse<T> = {
  data: T;
  total?: number;
  page?: number;
  pageSize?: number;
};
```

---

## Zod Integration

### Schema Definition + Type Inference

```typescript
import { z } from 'zod';

// Define schema
const userSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  age: z.number().int().min(18).optional(),
  role: z.enum(['user', 'admin']).default('user'),
});

// Infer TypeScript type from schema
type User = z.infer<typeof userSchema>;
// {
//   email: string;
//   name: string;
//   age?: number;
//   role: 'user' | 'admin';
// }

// No need to define types twice!
```

### Real Project Example: Calculator Validation

**Location:** `project/features/calculator/types/calculator-validation.ts`

```typescript
import { z } from 'zod';

/**
 * Mortgage Calculator Input Schema
 * Includes business rules: downPayment < loanAmount
 */
export const mortgageInputSchema = z.object({
  loanAmount: z.number().positive().min(1, 'Loan amount must be at least $1'),
  interestRate: z.number().min(0, 'Interest rate cannot be negative').max(100, 'Interest rate cannot exceed 100%'),
  loanTerm: z.number().int().positive().min(1, 'Loan term must be at least 1 year').max(50, 'Loan term cannot exceed 50 years'),
  downPayment: z.number().nonnegative().optional(),
  propertyTax: z.number().nonnegative().optional(),
  homeInsurance: z.number().nonnegative().optional(),
  pmi: z.number().nonnegative().optional(),
}).refine(
  (data) => !data.downPayment || data.downPayment < data.loanAmount,
  { message: 'Down payment must be less than loan amount', path: ['downPayment'] }
);

// Type inference - types automatically match schema
export type MortgageInputs = z.infer<typeof mortgageInputSchema>;

/**
 * Type-safe validation function
 */
export function validateCalculatorInput<T extends z.ZodTypeAny>(
  schema: T,
  input: unknown
): { success: true; data: z.infer<T> } | { success: false; error: string; details: z.ZodError['errors'] } {
  const result = schema.safeParse(input);
  
  if (result.success) {
    return { success: true, data: result.data };
  }
  
  return {
    success: false,
    error: result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', '),
    details: result.error.errors,
  };
}

// API route validation
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { type, inputs } = body;
  
  // Validate based on calculation type
  let validatedInputs: MortgageInputs | LoanInputs | InvestmentInputs | RetirementInputs;
  
  switch (type) {
    case 'mortgage': {
      const validation = validateCalculatorInput(mortgageInputSchema, inputs);
      if (!validation.success) {
        return NextResponse.json(
          { error: 'Invalid mortgage inputs', details: validation.details },
          { status: 422 }
        );
      }
      validatedInputs = validation.data; // Type-safe: MortgageInputs
      break;
    }
    // ... other cases
  }
  
  // validatedInputs is now type-safe and validated
  const calculation = CalculatorService.performCalculation(type, validatedInputs);
  
  return NextResponse.json(calculation);
}
```

### Zod + TypeScript Pattern

```typescript
// ✅ BEST PRACTICE: Define schema, infer type
const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type FormData = z.infer<typeof schema>;

// ❌ BAD: Define types separately (can drift)
const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

interface FormData {
  email: string;
  password: string;
}
```

---

## Real Project Examples

### 1. Authentication Types

```typescript
// features/auth/types/auth.types.ts
export type UserRole = 'customer' | 'admin' | 'staff' | 'user';

export interface DatabaseUser {
  id: string;
  firebaseUid: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
}

export interface FirebaseDecodedToken {
  uid: string;
  email?: string;
  name?: string;
  role?: string;
  stripeRole?: string; // Custom claim from Firebase Stripe Extension
  [key: string]: any; // Allow other custom claims
}

export interface AuthResult {
  firebaseUser: FirebaseDecodedToken;
  userId: string;
  user: DatabaseUser;
}

export interface AdminAuthResult extends AuthResult {
  dbUserId: string;
  staffId: string;
}
```

### 2. Calculator Types

```typescript
// features/calculator/types/calculator.types.ts
export type CalculationType = 
  | 'mortgage' 
  | 'loan' 
  | 'investment' 
  | 'retirement' 
  | 'custom';

export interface MortgageInputs {
  loanAmount: number;
  interestRate: number;
  loanTerm: number;
  downPayment?: number;
  propertyTax?: number;
  homeInsurance?: number;
  pmi?: number;
}

export interface MortgageResult {
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
  monthlyPrincipalAndInterest: number;
  monthlyTaxesAndInsurance?: number;
  amortizationSchedule?: AmortizationScheduleEntry[];
}

export interface AmortizationScheduleEntry {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  remainingBalance: number;
}

// Generic calculation request
export interface CalculationRequest<T = unknown> {
  type: CalculationType;
  inputs: T;
}

// Type-safe calculation responses
export interface CalculationResponse<T = unknown> {
  type: CalculationType;
  inputs: Record<string, unknown>;
  results: T;
  calculationTime: number;
}
```

### 3. Payment Types

```typescript
// features/payments/types/payment.types.ts
export type PaymentMethod = 
  | 'credit_card' 
  | 'debit_card' 
  | 'bank_transfer' 
  | 'cash' 
  | 'digital_wallet';

export type PaymentStatus = 
  | 'pending' 
  | 'processing' 
  | 'completed' 
  | 'failed' 
  | 'cancelled' 
  | 'refunded';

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

### 4. Order Types

```typescript
// features/orders/types/order.types.ts
export type OrderStatus = 
  | 'pending' 
  | 'confirmed' 
  | 'processing' 
  | 'completed' 
  | 'cancelled';

export type PaymentStatus = 
  | 'pending' 
  | 'paid' 
  | 'failed' 
  | 'refunded';

export interface OrderItem {
  name: string;
  description: string;
  price: number;
  quantity: number;
  productId?: string;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}
```

### 5. Stripe Constants (Type-Safe Config)

```typescript
// shared/constants/stripe.constants.ts
export interface StripePriceConfig {
  priceId: string;
  amount: number;
}

export interface StripeTierConfig {
  productId: string;
  productName: string;
  gamma_hyperlink: string;
  prices: {
    monthly: StripePriceConfig;
    annual: StripePriceConfig;
  };
}

export interface StripeMap {
  tiers: {
    basic: StripeTierConfig;
    pro: StripeTierConfig;
    enterprise: StripeTierConfig;
  };
}

export type StripeTier = 'basic' | 'pro' | 'enterprise';
export type BillingCycle = 'monthly' | 'annual';

// Const assertion for immutability
export const STRIPE_MAP: StripeMap = {
  tiers: {
    basic: { /* ... */ },
    pro: { /* ... */ },
    enterprise: { /* ... */ },
  },
} as const;
```

---

## Best Practices

### 1. Use Strict Mode

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true
  }
}
```

### 2. Avoid `any`, Use `unknown`

```typescript
// ✅ CORRECT: Use unknown for uncertain types
function processData(data: unknown) {
  if (typeof data === 'string') {
    return data.toUpperCase();
  }
  if (typeof data === 'number') {
    return data * 2;
  }
  throw new Error('Unsupported type');
}

// ❌ WRONG: Using any bypasses type checking
function processData(data: any) {
  return data.toUpperCase(); // No error, but crashes if data is number!
}
```

### 3. Use Type Inference

```typescript
// ✅ CORRECT: Let TypeScript infer
const users = await prisma.user.findMany();
// TypeScript infers: User[]

const count = users.length;
// TypeScript infers: number

// ❌ UNNECESSARY: Explicit type when inference works
const users: User[] = await prisma.user.findMany();
const count: number = users.length;
```

### 4. Define Types for All API Responses

```typescript
// ✅ CORRECT: Typed API responses
interface UserResponse {
  data: User;
}

interface UsersListResponse {
  data: User[];
  total: number;
  page: number;
}

async function getUser(id: string): Promise<UserResponse> {
  const response = await fetch(`/api/users/${id}`);
  return response.json();
}

// ❌ WRONG: Untyped responses
async function getUser(id: string) {
  const response = await fetch(`/api/users/${id}`);
  return response.json(); // Returns 'any'
}
```

### 5. Use Const Assertions for Readonly

```typescript
// ✅ CORRECT: Const assertion for immutable config
export const SUBSCRIPTION_TIERS = {
  basic: { name: 'Basic', maxCalcs: 100 },
  pro: { name: 'Pro', maxCalcs: 1000 },
} as const;

// Type is: { readonly basic: { readonly name: "Basic"; readonly maxCalcs: 100 }; ... }

// ❌ WRONG: Mutable config
export const SUBSCRIPTION_TIERS = {
  basic: { name: 'Basic', maxCalcs: 100 },
};
// Type is: { basic: { name: string; maxCalcs: number } }
// Values can be changed at runtime
```

### 6. Use Branded Types for Distinct IDs

```typescript
// Prevent mixing different ID types
type UserId = string & { __brand: 'UserId' };
type OrderId = string & { __brand: 'OrderId' };

function getUser(id: UserId) { /* ... */ }
function getOrder(id: OrderId) { /* ... */ }

const userId = 'user-123' as UserId;
const orderId = 'order-456' as OrderId;

getUser(userId);     // ✅ OK
getUser(orderId);    // ❌ Error: OrderId not assignable to UserId
```

### 7. Use Template Literal Types

```typescript
// Type-safe string templates
type EmailDomain = 'gmail.com' | 'yahoo.com' | 'outlook.com';
type Email = `${string}@${EmailDomain}`;

const validEmail: Email = 'user@gmail.com';     // ✅ OK
const invalidEmail: Email = 'user@example.com'; // ❌ Error

// API route types
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';
type ApiRoute = `/api/${string}`;

const route: ApiRoute = '/api/users';        // ✅ OK
const invalid: ApiRoute = 'api/users';       // ❌ Error
```

---

## Advanced Patterns

### Conditional Types

```typescript
// Return type depends on input type
type AsyncReturnType<T> = T extends (...args: any[]) => Promise<infer R> ? R : never;

async function getUser() {
  return { id: '123', name: 'John' };
}

type User = AsyncReturnType<typeof getUser>;
// { id: string; name: string }
```

### Mapped Types

```typescript
// Make all fields readonly
type Readonly<T> = {
  readonly [P in keyof T]: T[P];
};

// Make specific fields optional
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

type UserWithOptionalEmail = Optional<User, 'email'>;
// { id: string; name: string; email?: string }
```

---

## Testing with TypeScript

```typescript
// Type-safe test data factories
function createMockUser(overrides?: Partial<User>): User {
  return {
    id: 'user-123',
    email: 'test@example.com',
    name: 'Test User',
    role: 'user',
    ...overrides,
  };
}

// Usage
const admin = createMockUser({ role: 'admin' });
const customEmail = createMockUser({ email: 'custom@example.com' });
```

---

## Related Documentation

- [Data Validation](./data-validation.md) - Zod validation patterns
- [API Architecture](./api-architecture.md) - Type-safe API responses
- [Code Organization](./code-organization.md) - Type file organization

---

*Last Updated: December 2025*

