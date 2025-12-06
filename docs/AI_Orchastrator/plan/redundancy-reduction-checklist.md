# Redundancy Reduction Checklist

This document identifies areas where code redundancy can be reduced to improve maintainability, consistency, and reduce bugs.

## Status Legend
- ⬜ Not Started
- 🟡 In Progress
- ✅ Completed
- ❌ Not Applicable / Won't Do

---

## 1. API Route Patterns

### 1.1 Error Handling Pattern
**Issue**: Similar error handling code repeated across API routes
- `requireAuth` check pattern
- `try/catch` with `debugLog.error`
- `NextResponse.json` error responses
- Status code handling

**Files Affected**: ~50+ API route files
- `app/api/calculator/usage/route.ts`
- `app/api/calculator/history/route.ts`
- `app/api/subscriptions/current/route.ts`
- `app/api/customer/*/route.ts`
- `app/api/admin/*/route.ts`

**Solution**: 
- ✅ Already have `withGetProtection` and `withUserProtection` middleware
- ⬜ Create `createApiHandler` wrapper that standardizes error handling
- ⬜ Extract common error response patterns into utility functions

**Priority**: High

---

### 1.2 Authentication Pattern
**Issue**: `requireAuth` check pattern repeated in every route
```typescript
const authResult = await requireAuth(request);
if (authResult instanceof NextResponse) {
  return authResult;
}
```

**Files Affected**: All protected API routes

**Solution**: 
- ✅ Already handled by `withGetProtection` and `withUserProtection`
- ⬜ Verify all routes use protection middleware consistently
- ⬜ Document which routes should use which protection level

**Priority**: Medium

---

### 1.3 Response Formatting
**Issue**: Inconsistent response structures across similar endpoints
- Some return `{ data }`, others return direct objects
- Pagination structure varies
- Error message formats differ

**Files Affected**: 
- `app/api/calculator/history/route.ts` (has pagination)
- `app/api/admin/orders/route.ts` (different pagination)
- `app/api/customer/orders/route.ts` (different structure)

**Solution**:
- ⬜ Create standardized response utilities:
  - `createSuccessResponse(data, meta?)`
  - `createPaginatedResponse(data, page, limit, total)`
  - `createErrorResponse(message, status, code?)`

**Priority**: Medium

---

## 2. Component Patterns

### 2.1 Loading State Pattern
**Issue**: Similar loading state management repeated across components
```typescript
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);
const [data, setData] = useState<T | null>(null);
```

**Files Affected**: ~35 files
- `features/account/components/usage-dashboard.tsx`
- `features/account/components/subscription-management.tsx`
- `features/admin/components/*/subscriptions-list.tsx`
- `features/admin/components/*/customers-list.tsx`
- `features/admin/components/*/orders-list.tsx`

**Solution**:
- ⬜ Create `useAsyncData<T>` hook:
  ```typescript
  const { data, loading, error, refetch } = useAsyncData<T>(
    () => authenticatedFetchJson<T>(endpoint),
    [dependencies]
  );
  ```
- ⬜ Create `usePaginatedData<T>` hook for list components
- ⬜ Extract common loading/error UI patterns

**Priority**: High

---

### 2.2 Data Fetching Pattern
**Issue**: Similar `useEffect` + `authenticatedFetchJson` pattern repeated
- Mount/unmount cleanup
- Error handling
- Loading state management
- Dependency arrays

**Files Affected**: Same as 2.1

**Solution**:
- ⬜ Use `useAsyncData` hook (see 2.1)
- ⬜ Consider React Query or SWR for advanced caching (see docs/AI_Orchastrator/consider/api-data-caching-swr-react-query.md)

**Priority**: High

---

### 2.3 Empty State Pattern
**Issue**: Similar "no data" empty states repeated
```typescript
{data.length === 0 ? (
  <p className="py-8 text-center text-muted-foreground">
    No items found
  </p>
) : (
  // render data
)}
```

**Files Affected**: 
- List components
- Dashboard components
- History/usage components

**Solution**:
- ⬜ Create `<EmptyState>` component with props:
  - `icon`, `title`, `description`, `action?`
- ⬜ Standardize empty state messaging

**Priority**: Low

---

### 2.4 Error Display Pattern
**Issue**: Similar error alert patterns repeated
```typescript
{error && (
  <Alert variant="destructive">
    <AlertDescription>{error}</AlertDescription>
  </Alert>
)}
```

**Files Affected**: Most components with error states

**Solution**:
- ⬜ Create `<ErrorAlert>` component wrapper
- ⬜ Standardize error message formatting

**Priority**: Low

---

## 3. Page Structure Patterns

### 3.1 Page Layout Wrapper
**Issue**: Same page structure repeated across pages
```typescript
<div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
  <NavBar />
  <main className="flex-1">
    {/* content */}
  </main>
  <FooterCustom />
</div>
```

**Files Affected**: ~20 page files
- `app/(public)/about/page.tsx`
- `app/(public)/contact/page.tsx`
- `app/(public)/pricing/page.tsx`
- `app/(customer)/(main)/account/page.tsx`
- `app/(customer)/(main)/calculator/page.tsx`

**Solution**:
- ⬜ Create `<PageLayout>` component:
  ```typescript
  <PageLayout variant="public" | "customer" | "admin">
    {children}
  </PageLayout>
  ```
- ⬜ Handle NavBar/Footer automatically based on variant

**Priority**: Medium

---

### 3.2 Hero Section Pattern
**Issue**: Similar hero section structure repeated
```typescript
<section className="relative overflow-hidden border-b">
  <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-purple-500/5 to-blue-500/5" />
  <div className="container relative py-16 md:py-24">
    {/* content */}
  </div>
</section>
```

**Files Affected**: Public pages (about, contact, pricing, features)

**Solution**:
- ⬜ Create `<HeroSection>` component with props:
  - `badge?`, `title`, `description`, `gradient?`

**Priority**: Low

---

### 3.3 Metadata Pattern
**Issue**: Similar metadata generation pattern
```typescript
export const metadata: Metadata = generateBusinessMetadata({
  title: "...",
  description: "...",
  canonical: process.env.NEXT_PUBLIC_BASE_URL ? `${process.env.NEXT_PUBLIC_BASE_URL}/path` : "/path",
});
export const revalidate = 3600;
```

**Files Affected**: ~20 page files

**Solution**:
- ✅ Already using `generateBusinessMetadata` utility
- ⬜ Create helper: `createPageMetadata(title, description, path)`
  - Auto-generates canonical URL
  - Sets default revalidate
  - Handles base URL logic

**Priority**: Low

---

## 4. Calculator Components

### 4.1 Calculator Component Structure
**Issue**: Similar structure across calculator components
- Input validation
- Error handling
- Loading states
- Result display
- Usage limit checking

**Files Affected**:
- `shared/components/calculator/mortgage-calculator.tsx`
- `shared/components/calculator/loan-calculator.tsx`
- `shared/components/calculator/investment-calculator.tsx`
- `shared/components/calculator/retirement-calculator.tsx`

**Solution**:
- ✅ Already using `useCalculator` hook (reduces duplication)
- ✅ Already using `CalculatorInput` component
- ⬜ Consider base `<CalculatorBase>` component with common structure
- ⬜ Extract common validation patterns

**Priority**: Low (already well abstracted)

---

### 4.2 Feature Gate Fallback Pattern
**Issue**: Similar FeatureGate fallback cards repeated
```typescript
<FeatureGate
  requiredTier={tier}
  fallback={
    <Card>
      <CardHeader>
        <CardTitle>{tierName} Feature</CardTitle>
        <CardDescription>...</CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild>
          <Link href="/pricing">Upgrade to {tierName}</Link>
        </Button>
      </CardContent>
    </Card>
  }
>
```

**Files Affected**:
- `app/(customer)/(main)/calculator/calculator-interactive.tsx`
- `features/account/components/calculator-interface.tsx`

**Solution**:
- ✅ Already refactored to use dynamic pattern
- ⬜ Consider extracting fallback card into `<UpgradePrompt>` component
- ⬜ Standardize tier description logic

**Priority**: Low (recently improved)

---

## 5. Form Patterns

### 5.1 Form Validation Pattern
**Issue**: Similar validation logic patterns
- Field-level validation
- Error state management
- Submit handling

**Files Affected**:
- `features/account/components/profile-editor.tsx`
- `features/contact/components/ContactForm.tsx`
- `app/(customer)/(auth)/sign-up/page.tsx`
- `app/(customer)/(auth)/sign-in/page.tsx`

**Solution**:
- ✅ Using React Hook Form in some places
- ⬜ Standardize on React Hook Form + Zod validation
- ⬜ Create shared validation schemas
- ⬜ Extract common form field components

**Priority**: Medium

---

### 5.2 Form Error Display
**Issue**: Similar error display patterns
```typescript
{errors.fieldName && (
  <p className="text-sm text-destructive">{errors.fieldName.message}</p>
)}
```

**Files Affected**: All form components

**Solution**:
- ⬜ Create `<FormError>` component
- ⬜ Integrate with React Hook Form's error system

**Priority**: Low

---

## 6. UI Component Patterns

### 6.1 Card with Icon Pattern
**Issue**: Similar card structure with icon repeated
```typescript
<Card>
  <CardContent className="p-6">
    <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
      <Icon className="h-6 w-6 text-primary" />
    </div>
    <h3>{title}</h3>
    <p>{description}</p>
  </CardContent>
</Card>
```

**Files Affected**: 
- `app/(public)/about/page.tsx` (VALUES section)
- `app/(public)/contact/page.tsx` (contact info cards)
- Various feature cards

**Solution**:
- ⬜ Create `<FeatureCard>` component:
  ```typescript
  <FeatureCard icon={Icon} title={title} description={description} />
  ```

**Priority**: Low

---

### 6.2 Section Container Pattern
**Issue**: Similar section wrapper patterns
```typescript
<section className="container py-16 md:py-24">
  <div className="mx-auto max-w-4xl">
    {/* content */}
  </div>
</section>
```

**Files Affected**: Most pages

**Solution**:
- ⬜ Create `<Section>` component with props:
  - `maxWidth?`, `padding?`, `variant?`

**Priority**: Low

---

## 7. Admin Components

### 7.1 List Component Pattern
**Issue**: Similar list component structure
- Loading state
- Error state
- Empty state
- Data fetching
- Pagination (sometimes)

**Files Affected**:
- `features/admin/components/subscriptions/subscriptions-list.tsx`
- `features/admin/components/orders/orders-list.tsx`
- `features/admin/components/customers/customers-list.tsx`

**Solution**:
- ⬜ Create `<DataList<T>>` generic component
- ⬜ Use `usePaginatedData` hook (see 2.1)
- ⬜ Extract common list item patterns

**Priority**: Medium

---

### 7.2 Dashboard Metric Pattern
**Issue**: Similar metric card pattern in dashboard
```typescript
function useMetricData<T>(endpoint, serviceName, user, authLoading)
```

**Files Affected**:
- `features/admin/components/dashboard/dashboard-view.tsx`

**Solution**:
- ✅ Already extracted into `useMetricData` hook
- ⬜ Consider making it more generic/reusable
- ⬜ Extract metric card UI into component

**Priority**: Low

---

## 8. Type Definitions

### 8.1 API Response Types
**Issue**: Similar response type structures
- Pagination types
- Error response types
- Success response types

**Files Affected**: All API routes

**Solution**:
- ⬜ Create shared API response types:
  ```typescript
  type ApiResponse<T> = { data: T; meta?: Meta };
  type ApiError = { error: string; code?: string };
  type PaginatedResponse<T> = { data: T[]; pagination: Pagination };
  ```

**Priority**: Medium

---

### 8.2 Loading/Error State Types
**Issue**: Similar state type definitions
```typescript
interface State {
  data: T | null;
  loading: boolean;
  error: string | null;
}
```

**Files Affected**: Many components

**Solution**:
- ⬜ Create shared state types:
  ```typescript
  type AsyncState<T> = {
    data: T | null;
    loading: boolean;
    error: string | null;
  };
  ```

**Priority**: Low

---

## 9. Utility Functions

### 9.1 Date Formatting
**Issue**: Similar date formatting patterns
```typescript
new Date(date).toLocaleDateString("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
})
```

**Files Affected**: Multiple components

**Solution**:
- ⬜ Check if `shared/utils/helpers/date.ts` exists and is comprehensive
- ⬜ Add common date formatting utilities
- ⬜ Use consistent date formatting across app

**Priority**: Low

---

### 9.2 Tier Description Logic
**Issue**: Similar tier description logic repeated
```typescript
const tierDescription =
  requiredTier === "basic"
    ? "Basic and higher"
    : requiredTier === "pro"
      ? "Pro and Enterprise"
      : requiredTier === "enterprise"
        ? "Enterprise"
        : "";
```

**Files Affected**:
- `app/(customer)/(main)/calculator/calculator-interactive.tsx`
- `features/account/components/calculator-interface.tsx`

**Solution**:
- ⬜ Extract to utility: `getTierDescription(tier: SubscriptionTier)`
- ⬜ Add to `shared/constants/subscription.constants.ts`

**Priority**: Low

---

## 10. Constants and Configuration

### 10.1 Styling Constants
**Issue**: Repeated className strings
- Gradient backgrounds
- Container classes
- Spacing patterns

**Files Affected**: Many components

**Solution**:
- ⬜ Consider Tailwind CSS configuration for common patterns
- ⬜ Create component variants instead of repeated classes
- ⬜ Document common class combinations

**Priority**: Low

---

## Implementation Priority Summary

### High Priority (Do First)
1. ✅ API Route Error Handling (partially done with middleware)
2. ⬜ Loading State Hook (`useAsyncData`)
3. ⬜ Data Fetching Hook (`usePaginatedData`)

### Medium Priority (Do Next)
4. ⬜ API Response Formatting Utilities
5. ⬜ Page Layout Component
6. ⬜ Form Validation Standardization
7. ⬜ Admin List Component Pattern
8. ⬜ API Response Types

### Low Priority (Nice to Have)
9. ⬜ Empty State Component
10. ⬜ Error Alert Component
11. ⬜ Hero Section Component
12. ⬜ Feature Card Component
13. ⬜ Section Component
14. ⬜ Tier Description Utility
15. ⬜ Date Formatting Utilities

---

## Notes

- **Balance DRY with YAGNI**: Don't abstract prematurely. Wait until pattern appears 2-3 times.
- **Maintainability over Perfection**: Some duplication is acceptable if it improves readability.
- **Incremental Refactoring**: Address high-priority items first, then medium, then low.
- **Test After Refactoring**: Ensure refactored code maintains same functionality.

---

## Related Documentation

- `docs/AI_Orchastrator/architecture/core/code-organization.md`
- `docs/AI_Orchastrator/roles/code-organization-expert.md`
- `docs/AI_Orchastrator/consider/api-data-caching-swr-react-query.md`
