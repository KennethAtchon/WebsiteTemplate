# Testing Plan: 100% Coverage

## Goal

Achieve **100% test coverage** (lines, statements, branches, functions) for all in-scope application code, with a clear order of work and sustainable maintenance.

**Related:** [Testing Implementation Plan](./testing-implementation-plan.md) (phased 70% plan), [Testing Checklist](../../checklists/testing.md).

---

## Scope: What Counts Toward 100%

### In scope (must reach 100%)

- **`shared/`** – Utils, services, middleware, hooks, lib (excluding UI components below)
- **`features/`** – Business logic, services, hooks, components (excluding thin wrappers)
- **`app/`** – API route handlers, server actions, `layout.tsx`/`page.tsx` where they contain logic

### Explicitly excluded (do not require 100%)

| Path / type | Reason |
|-------------|--------|
| `shared/components/ui/**` | Third-party-style UI primitives; already excluded in `jest.config.mjs` |
| `**/*.d.ts` | Type declarations only |
| `next.config.*`, `tailwind.config.*`, `playwright.config.*` | Config; not app logic |
| Re-exports that only do `export X from "..."` | No logic to cover |
| Next.js entry files that only delegate (e.g. some `layout.tsx` / `page.tsx`) | Cover via integration/E2E if needed |

### Coverage thresholds (when we hit 100%)

Update `jest.config.mjs` to enforce 100% on in-scope code:

```javascript
coverageThreshold: {
  global: {
    branches: 100,
    functions: 100,
    lines: 100,
    statements: 100,
  },
},
```

Raise thresholds gradually (e.g. 80 → 90 → 100) as each phase is completed so CI stays green.

---

## Current State

- **Overall coverage:** ~84% lines, ~77% functions (Bun coverage); thresholds optional in `bunfig.toml`.
- **Existing tests:** 19 suites (18 unit, 1 integration), 314 tests.
- **Phase 0 (done):** Fixed failing tests in `api-route-protection.test.ts`; test runner is Bun (`bun test --coverage`).
- **Phase 1 (done):** Unit tests for: `date.ts`, `pagination.ts`, `subscription-type-guards.ts`, `add-timezone-header.ts`, `response-helpers.ts`, `encryption.ts`; coverage 92–100%.
- **Phase 2 (done):** Validation and permissions at high coverage: `api-validation.ts` (100% lines), `auth-validation.ts`, `checkout-validation.ts`, `contact-validation.ts`, `search-validation.ts` (100% lines), `file-validation.ts`, `data-validation.ts` (100% funcs); `calculator-permissions.ts` and `core-feature-permissions.ts` at 100%.
- **Coverage config:** Bun `bunfig.toml` defines `coverageDir`, `coveragePathIgnorePatterns`; optional `coverageThreshold` to enforce gates.

---

## Phase 0: Stabilize and prepare (do first)

1. **Fix failing tests** in `__tests__/unit/middleware/api-route-protection.test.ts`  
   - Align mocks (e.g. `requireCSRFToken`, `requireAuth`) so CSRF and “all protection layers” cases return 200 when they should.
2. **Run and enforce coverage in CI**  
   - Ensure `test:ci` (or equivalent) runs `jest --coverage` and that the pipeline fails when thresholds are not met.
3. **Add coverage reporting**  
   - Keep existing Jest coverage output; optionally add a script to fail on regression (e.g. “coverage must not decrease”).
4. **Optional: per-directory thresholds**  
   - If 100% globally is too strict at first, add per-path thresholds in Jest so critical areas (e.g. `shared/services/csrf`, `shared/middleware`) hit 100% first, then raise others.

---

## Phase 1: Pure utilities and helpers (fastest wins)

Target: **100% coverage** for small, side-effect-free modules. No (or minimal) mocks.

| Priority | Path / area | Notes |
|----------|-------------|--------|
| 1 | `shared/utils/helpers/utils.ts` | Already 100%; keep tests and add any new helpers under test |
| 2 | `shared/utils/helpers/date.ts` | Pure date helpers |
| 3 | `shared/utils/helpers/pagination.ts` | Pure pagination logic |
| 4 | `shared/constants/*.ts` | Constants; test any functions or derived values only |
| 5 | `shared/utils/type-guards/subscription-type-guards.ts` | Type guards |
| 6 | `shared/utils/security/encryption.ts` | Encrypt/decrypt with mocked or test keys |
| 7 | `shared/utils/api/response-helpers.ts` | Response builders; already partially covered |
| 8 | `shared/utils/api/add-timezone-header.ts` | Small utility |
| 9 | `shared/utils/helpers` (any remaining) | Finish to 100% |

**Test location:** `__tests__/unit/utils/` and `__tests__/unit/helpers/` mirroring source.

---

## Phase 2: Validation and permissions ✅ (done)

Target: **100%** for all validation and permission modules.

| Priority | Path / area | Notes |
|----------|-------------|--------|
| 1 | `shared/utils/validation/input-validation.ts` | Already tested; extend to 100% branches/lines |
| 2 | `shared/utils/validation/api-validation.ts` | ✅ `api-validation.test.ts` – 100% lines |
| 3 | `shared/utils/validation/auth-validation.ts` | ✅ `auth-validation.test.ts` |
| 4 | `shared/utils/validation/checkout-validation.ts` | ✅ `checkout-validation.test.ts` |
| 5 | `shared/utils/validation/contact-validation.ts` | ✅ `contact-validation.test.ts` |
| 6 | `shared/utils/validation/data-validation.ts` | ✅ `data-validation.test.ts` (under `unit/utils/`) |
| 7 | `shared/utils/validation/file-validation.ts` | ✅ `file-validation.test.ts` |
| 8 | `shared/utils/validation/search-validation.ts` | ✅ `search-validation.test.ts` – 100% lines |
| 9 | `shared/utils/permissions/calculator-permissions.ts` | ✅ `calculator-permissions.test.ts` – 100% |
| 10 | `shared/utils/permissions/core-feature-permissions.ts` | ✅ `core-feature-permissions.test.ts` – 100% |

**Test location:** `__tests__/unit/validation/`, `__tests__/unit/permissions/`, `__tests__/unit/utils/data-validation.test.ts`.

---

## Phase 3: Config, env, and safe wrappers

Target: **100%** for config and env usage (with mocks for `process.env` and side effects).

| Priority | Path / area | Notes |
|----------|-------------|--------|
| 1 | `shared/utils/config/envUtil.ts` | Mock env; cover every branch (e.g. missing vars, defaults) |
| 2 | `shared/utils/config/mock.ts` | Test/mock config used in tests |
| 3 | `shared/utils/config/index.ts` | Re-exports; cover if they add logic |
| 4 | `shared/utils/stripe-map-loader.ts` | Loader logic; mock Stripe if needed |

---

## Phase 4: Security and rate limiting

Target: **100%** for CSRF, rate limiting, and request identity.

| Priority | Path / area | Notes |
|----------|-------------|--------|
| 1 | `shared/services/csrf/csrf-protection.ts` | Token gen/validation, expiry, signatures |
| 2 | `shared/services/rate-limit/comprehensive-rate-limiter.ts` | Already partially covered; add missing branches |
| 3 | `shared/services/rate-limit/rate-limit-redis.ts` | Mock Redis; cover all code paths |
| 4 | `shared/services/rate-limit/rate-limit.config.ts` | Config and any logic |
| 5 | `shared/services/request-identity/request-identity.ts` + `index.ts` | Headers, IP, identity resolution |
| 6 | `shared/middleware/api-route-protection.ts` | Already tested; fix failing tests and reach 100% |
| 7 | `shared/middleware/helper.ts` | Matchers, route helpers used by middleware |

**Test location:** `__tests__/unit/middleware/`, `__tests__/unit/services/csrf/`, `__tests__/unit/services/rate-limit/`, etc.

---

## Phase 5: Core services (DB, API, auth, email)

Target: **100%** with heavy mocking of external deps (Prisma, Redis, Resend, Firebase).

| Priority | Path / area | Notes |
|----------|-------------|--------|
| 1 | `shared/services/db/prisma.ts` | Singleton and error handling |
| 2 | `shared/services/db/redis.ts` | Connect/read/write; mock Redis client |
| 3 | `shared/services/db/performance-monitor.ts` | Query timing and reporting |
| 4 | `shared/services/api/authenticated-fetch.ts` | Auth headers, retries, errors |
| 5 | `shared/services/api/safe-fetch.ts` | Wrapper and error mapping |
| 6 | `shared/services/firebase/admin.ts` | Already high; finish remaining branches |
| 7 | `shared/services/firebase/config.ts`, `stripe-payments.ts`, `sync.ts` | Mock Firebase/Stripe |
| 8 | `shared/services/email/resend.ts` | Mock Resend; all branches |
| 9 | `shared/services/request-identity` (if not 100% in Phase 4) | Finish remaining paths |

---

## Phase 6: Error handling, logging, observability

Target: **100%** for error handlers and logging (mock logger and env).

| Priority | Path / area | Notes |
|----------|-------------|--------|
| 1 | `shared/utils/error-handling/api-error-wrapper.ts` | All error codes and responses |
| 2 | `shared/utils/error-handling/auth-error-handler.ts` | Auth-specific errors |
| 3 | `shared/utils/error-handling/global-error-handler.ts` | Client/global handler paths |
| 4 | `shared/utils/debug/debug.ts` + `index.ts` | Conditional logging; mock env |
| 5 | `shared/utils/system/system-logger.ts` | Log levels and formatting |
| 6 | `shared/services/observability/metrics.ts` | Metric recording (mock backend) |
| 7 | `shared/services/observability/firebase-logging.ts` | Mock Firebase |
| 8 | `shared/utils/system/web-vitals.ts` | Mock `window`/perf API |
| 9 | `shared/utils/system/app-initialization.ts` | Init branches |
| 10 | `shared/utils/system/prisma-introspection.ts` | Introspection; mock Prisma |

---

## Phase 7: Business logic (calculator, subscriptions, payments)

Target: **100%** for services and pure business logic.

| Priority | Path / area | Notes |
|----------|-------------|--------|
| 1 | `features/calculator/services/calculator-service.ts` | All calculator types and edge cases |
| 2 | `features/calculator/constants/calculator.constants.ts` | Any computed constants |
| 3 | `features/calculator/types/calculator-validation.ts` | Validation and types |
| 4 | `shared/utils/permissions/calculator-permissions.ts` | If not 100% in Phase 2 |
| 5 | `features/subscriptions/hooks/use-subscription.ts` | Subscription state and tier logic (mock API) |
| 6 | `features/payments/services/payment-service.ts` | Payment flows; mock Stripe |
| 7 | `features/payments/services/stripe-checkout.ts` | Checkout session creation |
| 8 | `features/auth/services/firebase-middleware.ts` | Token verification and user resolution |
| 9 | `features/auth/hooks/use-authenticated-fetch.ts` | Auth fetch behavior |
| 10 | `features/calculator/hooks/use-calculator.ts` | Calculator state; mock service |

**Test location:** `__tests__/unit/business/`, `__tests__/unit/features/calculator/`, etc., mirroring `features/`.

---

## Phase 8: Shared hooks and lib

Target: **100%** for shared hooks and query/API helpers.

| Priority | Path / area | Notes |
|----------|-------------|--------|
| 1 | `shared/hooks/use-query-fetcher.ts` | Fetcher with mock QueryClient |
| 2 | `shared/hooks/use-paginated-data.ts` | Pagination state and fetch |
| 3 | `shared/hooks/use-portal-link.ts` | Stripe portal; mock API |
| 4 | `shared/lib/query-keys.ts` | Key builders (pure) |
| 5 | `shared/lib/query-client.ts` | Client creation; mock if needed |

---

## Phase 9: API routes (integration-style)

Target: **100%** for every API route handler (app route handlers).

- Use **integration tests** that call the route with mocked auth, DB, and external services.
- Group by domain: auth, admin, calculator, customer, subscriptions, analytics, health, etc.
- One test file per route or per small group of routes (e.g. `__tests__/integration/api/calculator/calculate.test.ts`).

**Existing:** `__tests__/integration/api-security.test.ts` already covers several auth/admin flows; extend the same patterns to:

- `app/api/calculator/**`
- `app/api/subscriptions/**`
- `app/api/customer/**`
- `app/api/admin/**` (remaining routes)
- `app/api/health/**`, `app/api/ready/**`, `app/api/live/**`
- `app/api/csrf/route.ts`
- `app/api/analytics/**`
- `app/api/shared/**`
- Remaining `app/api/**` routes

---

## Phase 10: Remaining shared services and SEO/storage

Target: **100%** for everything left under `shared/`.

| Priority | Path / area | Notes |
|----------|-------------|--------|
| 1 | `shared/services/seo/metadata.ts`, `page-metadata.ts`, `structured-data.ts` | Mock Next metadata API |
| 2 | `shared/services/storage/r2.ts` + `index.ts` | Mock S3/R2 client |
| 3 | `shared/services/timezone/TimeService.ts` | Timezone logic; mock system time if needed |
| 4 | `shared/utils/security/pii-sanitization.ts` | All sanitization branches |
| 5 | `shared/types/index.ts` | Only if it contains logic, not just re-exports |

---

## Phase 11: React components and feature UI

Target: **100%** for in-scope components (excluding `shared/components/ui/**`).

- Use **React Testing Library** and **jest.mock** for next/navigation, next/image, and any data hooks.
- Prefer testing behavior (user actions, rendered output) over implementation details.
- Order:
  1. Shared layout and providers: `shared/components/layout/*`, `shared/providers/*`, `shared/contexts/*`
  2. Feature components that contain non-trivial logic: e.g. forms, dashboards, calculators
  3. Thin presentational components last (or exclude if they only forward props)

**Test location:** `__tests__/unit/components/` and/or colocated `*.test.tsx` under features.

---

## Phase 12: App router pages and middleware

Target: **100%** for any remaining logic in `app/` and root middleware.

- **Middleware** (`middleware.ts`): Test with mock request/response and next(); cover redirects and matchers.
- **Layouts/pages:** Only the parts that contain conditionals, data loading, or error handling; many can be covered indirectly via E2E.

---

## Maintenance and quality

- **New code:** Require tests for new modules (enforced by review and/or CI).
- **Coverage gates:** Once at 100%, keep `coverageThreshold` at 100% so regressions fail CI.
- **E2E:** Playwright remains for critical user flows; 100% unit/integration coverage does not replace E2E.
- **Docs:** Update [Testing Checklist](../../checklists/testing.md) and [Testing Implementation Plan](./testing-implementation-plan.md) as phases are completed.

---

## Summary order

| Phase | Focus | Approx. effort |
|-------|--------|-----------------|
| 0 | Fix failing tests, CI, thresholds | Small |
| 1 | Pure utils and helpers | Small |
| 2 | Validation and permissions | Medium |
| 3 | Config and env | Small |
| 4 | Security and rate limiting | Medium |
| 5 | Core services (DB, API, auth, email) | Large |
| 6 | Error handling, logging, observability | Medium |
| 7 | Business logic (calculator, subscriptions, payments) | Large |
| 8 | Shared hooks and lib | Small |
| 9 | API routes | Large |
| 10 | SEO, storage, timezone, PII | Medium |
| 11 | React components | Large |
| 12 | Middleware and app router | Medium |

Work in order; after each phase, run `bun run test:coverage` and raise `coverageThreshold` toward 100% so the project moves to full coverage without big bang failures.

---

## Related documentation

- [Testing Implementation Plan](./testing-implementation-plan.md) – Phased 70% plan and service priorities
- [Testing Checklist](../../checklists/testing.md) – Pre-release checklist
- [Production Readiness](./production-readiness.md) – Testing section
- Jest config: `project/jest.config.mjs`
- Test setup: `project/jest.setup.js`
