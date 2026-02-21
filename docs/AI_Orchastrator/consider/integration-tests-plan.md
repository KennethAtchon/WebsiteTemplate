# Integration Tests Plan

## Purpose

This document defines the plan for **API and middleware integration tests**: tests that invoke real route handlers with mocked dependencies (auth, DB, Redis, Stripe, etc.) to verify request/response behavior and protection layers.

**Related:** [Testing Implementation Plan](./testing-implementation-plan.md), [Testing Plan: 100% Coverage](./testing-100-coverage-plan.md), [Testing Checklist](../../checklists/testing.md).

---

## Scope

### In scope

- **API routes** (`app/api/**/route.ts`): Call exported `GET`/`POST`/`PUT`/`PATCH`/`DELETE` with `NextRequest`, assert status and body.
- **Root middleware** (`middleware.ts`): Already covered in `__tests__/integration/middleware.test.ts` and `00-middleware-production.test.ts`.
- **Cross-cutting behavior:** Auth (401/403), CSRF (403), rate limiting (429), validation (400), and success paths (200 + shape).

### Out of scope

- **E2E (Playwright):** Full browser flows; separate plan.
- **Unit tests:** Isolated modules; live under `__tests__/unit/`.
- **Real external services:** No live Firebase, Stripe, Redis, or Resend in integration tests; all mocked via preload or per-test.

---

## Current Integration Tests

> **Status: COMPLETE** — All 7 phases executed. 180 tests pass across 13 files (as of Feb 2026).

| File | Coverage |
|------|----------|
| `api-security.test.ts` | Auth (401/403), admin vs user, CSRF (403/200), rate limit (429), customer profile GET/PUT, admin customers GET. |
| `api-health-and-calculator.test.ts` | GET /api/live (200, 503 high memory), POST /api/calculator/calculate (401, 200 mortgage/loan/investment/retirement, 400 invalid, 403 tier/subscription). |
| `api-csrf.test.ts` | GET /api/csrf (401 unauthenticated, 200 with token). |
| `middleware.test.ts` | CORS preflight (403/200), security headers on GET. |
| `00-middleware-production.test.ts` | HSTS when `APP_ENV=production`. |
| `api-health-ready.test.ts` | GET /api/health, /api/ready, /api/metrics (bearer token, 200/401). |
| `api-calculator.test.ts` | GET /api/calculator/types, /history, /usage; POST /api/calculator/export. |
| `api-customer-orders.test.ts` | GET/POST /api/customer/orders, /orders/[id], /orders/create, /orders/total-revenue, /orders/by-session. |
| `api-subscriptions.test.ts` | GET /api/subscriptions/current, /portal-link, /trial-eligibility. |
| `api-admin.test.ts` | Full admin CRUD: orders, subscriptions, subscriptions/[id], analytics, sync-firebase, schema, database/health, verify. |
| `api-users.test.ts` | GET/PATCH/DELETE /api/users, /delete-account, /customers-count. |
| `api-shared.test.ts` | POST/DELETE /api/shared/upload; POST /api/shared/emails; GET/POST /api/shared/contact-messages. |
| `api-analytics.test.ts` | POST /api/analytics/web-vitals, /form-progress, /form-completion, /search-performance; GET /api/health/error-monitoring. |

**Runner:** Bun, with `--preload ./__tests__/setup/bun-preload.ts` (mocks for auth, CSRF, rate limit, prisma, adminAuth, etc.).

---

## API Routes Inventory

Routes are grouped by area. **Bold** = has some integration coverage; *italic* = dynamic segment.

### Health & readiness

| Route | Methods | Protection | Notes |
|-------|---------|------------|--------|
| `/api/live` | GET | Public | ✅ Covered (200, 503) |
| `/api/health` | GET | Public | DB/Redis checks |
| `/api/ready` | GET | Public | Readiness probe |
| `/api/metrics` | GET | Optional bearer | Prometheus scrape |

### Auth & CSRF

| Route | Methods | Protection | Notes |
|-------|---------|------------|--------|
| `/api/csrf` | GET | User | ✅ Covered (401, 200) |

### Calculator

| Route | Methods | Protection | Notes |
|-------|---------|------------|--------|
| `/api/calculator/calculate` | POST | User | ✅ Covered (auth, types, validation, 403) |
| `/api/calculator/types` | GET | Get | List types by tier |
| `/api/calculator/history` | GET | Get | User calculation history |
| `/api/calculator/usage` | GET | Get | Usage stats |
| `/api/calculator/export` | POST | User | Export PDF/Excel/CSV |

### Customer

| Route | Methods | Protection | Notes |
|-------|---------|------------|--------|
| `/api/customer/profile` | GET, PUT | User | ✅ Covered in api-security |
| `/api/customer/orders` | GET, POST | User | List/create orders |
| `/api/customer/orders/create` | POST | User | Create order |
| `/api/customer/orders/[orderId]` | GET | User | Single order |
| `/api/customer/orders/total-revenue` | GET | User | Revenue |
| `/api/customer/orders/by-session` | GET | User | By session |

### Admin

| Route | Methods | Protection | Notes |
|-------|---------|------------|--------|
| `/api/admin/customers` | GET | Admin | ✅ Covered (403, 200) |
| `/api/admin/verify` | GET, POST | User/Admin | Verify admin |
| `/api/admin/orders` | GET, POST, PUT, DELETE | Admin | CRUD orders |
| `/api/admin/orders/[id]` | GET | Admin | Single order |
| `/api/admin/subscriptions` | GET | Admin | List subscriptions |
| `/api/admin/subscriptions/[id]` | GET, PATCH | Admin | Subscription detail |
| `/api/admin/subscriptions/analytics` | GET | Admin | Subscription analytics |
| `/api/admin/analytics` | GET | Admin | Analytics |
| `/api/admin/sync-firebase` | GET, POST | Admin | Sync Firebase |
| `/api/admin/schema` | GET | Admin | Schema info |
| `/api/admin/database/health` | GET | Admin | DB health |

### Subscriptions

| Route | Methods | Protection | Notes |
|-------|---------|------------|--------|
| `/api/subscriptions/current` | GET | User | Current subscription |
| `/api/subscriptions/portal-link` | POST | User | Stripe portal link |
| `/api/subscriptions/trial-eligibility` | GET | User | Trial eligibility |

### Users

| Route | Methods | Protection | Notes |
|-------|---------|------------|--------|
| `/api/users` | GET, POST, PATCH, DELETE | Get/Mutation | User CRUD |
| `/api/users/delete-account` | DELETE | User | Delete account |
| `/api/users/customers-count` | GET | User | Count (e.g. admin) |

### Shared

| Route | Methods | Protection | Notes |
|-------|---------|------------|--------|
| `/api/shared/upload` | POST, DELETE | User | File upload |
| `/api/shared/emails` | POST | Mutation | Send email |
| `/api/shared/contact-messages` | GET, POST | Get/Mutation | Contact form |

### Analytics (public)

| Route | Methods | Protection | Notes |
|-------|---------|------------|--------|
| `/api/analytics/web-vitals` | POST | Public | Web vitals |
| `/api/analytics/form-progress` | POST | Public | Form progress |
| `/api/analytics/form-completion` | POST | Public | Form completion |
| `/api/analytics/search-performance` | POST | Public | Search metrics |

### Health (error monitoring)

| Route | Methods | Protection | Notes |
|-------|---------|------------|--------|
| `/api/health/error-monitoring` | GET | Public | Error monitoring |

---

## Phased Plan

### Phase 1: Health & readiness (extend existing)

**Goal:** One place for all health/readiness routes; cover success and failure branches where feasible.

| Route | Tests to add |
|-------|----------------|
| GET /api/health | 200 with mocked DB/Redis; 503 when DB down (mock prisma/Redis to fail). |
| GET /api/ready | 200 when dependencies ok; 503 when not (mock). |
| GET /api/metrics | 200 with optional bearer; 401 when METRICS_SECRET set and missing/wrong. |

**File:** Extend `api-health-and-calculator.test.ts` or add `api-health-ready.test.ts`.

---

### Phase 2: Calculator (extend)

**Goal:** Cover remaining calculator routes beyond `calculate`.

| Route | Tests to add |
|-------|----------------|
| GET /api/calculator/types | 200 with list of types; auth required. |
| GET /api/calculator/history | 200 with empty/list; mock prisma/featureUsage. |
| GET /api/calculator/usage | 200 with usage stats; mock prisma. |
| POST /api/calculator/export | 200/400 by format; mock export service if any. |

**File:** Add `api-calculator.test.ts` or extend `api-health-and-calculator.test.ts`.

---

### Phase 3: Customer (extend)

**Goal:** Cover customer profile (already partial) and customer orders.

| Route | Tests to add |
|-------|----------------|
| GET/PUT /api/customer/profile | Already in api-security; add PATCH/validation error cases if needed. |
| GET /api/customer/orders | 200 with list; mock prisma orders. |
| POST /api/customer/orders | 400 invalid body; 200 with mock. |
| GET /api/customer/orders/[orderId] | 200/404; mock params and prisma. |
| POST /api/customer/orders/create | 200/400; mock Stripe/session. |
| GET total-revenue, by-session | 200; mock prisma. |

**File:** Add `api-customer-orders.test.ts`; keep profile in api-security or move to customer-focused file.

---

### Phase 4: Subscriptions

**Goal:** Cover subscription routes with mocked Stripe/Firebase.

| Route | Tests to add |
|-------|----------------|
| GET /api/subscriptions/current | 200 with subscription or empty; mock Firebase/Stripe. |
| POST /api/subscriptions/portal-link | 200 with URL or 400; mock Stripe customer portal. |
| GET /api/subscriptions/trial-eligibility | 200 with eligibility; mock. |

**File:** `api-subscriptions.test.ts`.

---

### Phase 5: Admin (extend)

**Goal:** Cover admin routes beyond customers (orders, subscriptions, analytics, sync, schema, DB health).

| Route | Tests to add |
|-------|----------------|
| GET/POST/PUT/DELETE /api/admin/orders | 200/400/404; mock prisma. |
| GET /api/admin/orders/[id] | 200/404; mock params + prisma. |
| GET /api/admin/subscriptions | 200 + pagination; mock. |
| GET/PATCH /api/admin/subscriptions/[id] | 200/404; mock. |
| GET /api/admin/subscriptions/analytics | 200; mock. |
| GET /api/admin/analytics | 200; mock. |
| GET/POST /api/admin/sync-firebase | 200/400; mock Firebase. |
| GET /api/admin/schema | 200; mock or real schema. |
| GET /api/admin/database/health | 200; mock prisma. |
| GET/POST /api/admin/verify | 200/403; mock. |

**File:** Add `api-admin-orders.test.ts`, `api-admin-subscriptions.test.ts`, etc., or one `api-admin.test.ts` with describes per route.

---

### Phase 6: Users & shared

**Goal:** Users CRUD, delete-account, customers-count; shared upload, emails, contact-messages.

| Route | Tests to add |
|-------|----------------|
| GET/POST/PATCH/DELETE /api/users | 200/400/404; mock prisma. |
| DELETE /api/users/delete-account | 200/400; mock. |
| GET /api/users/customers-count | 200; mock. |
| POST/DELETE /api/shared/upload | 200/400; mock storage. |
| POST /api/shared/emails | 200/400; mock Resend. |
| GET/POST /api/shared/contact-messages | 200/400; mock. |

**Files:** `api-users.test.ts`, `api-shared.test.ts`.

---

### Phase 7: Analytics & metrics

**Goal:** Public analytics endpoints and metrics.

| Route | Tests to add |
|-------|----------------|
| POST /api/analytics/* | 200/400; minimal body validation. |
| GET /api/metrics | 200 (and 401 when METRICS_SECRET required). |

**File:** `api-analytics.test.ts` or fold into health file.

---

## Patterns and Conventions

### Request construction

- Use `NextRequest` with full URL: `new NextRequest("http://localhost:3000/api/...", { method, headers, body })`.
- Auth: `Authorization: "Bearer test-token"` and mock `requireAuth` / `requireAdmin` to resolve to a user or to a `NextResponse` (401/403).
- CSRF: For mutation routes, set `X-CSRF-Token` and mock `requireCSRFToken` to resolve to `true` (or use `skipCSRF` in route options).
- Body: `body: JSON.stringify({ ... })` and `Content-Type: application/json` for JSON.

### Mocks (preload)

- Auth: `requireAuth`, `requireAdmin` (from `@/features/auth/services/firebase-middleware`).
- CSRF: `requireCSRFToken`, `getCSRFTokenResponse`, `generateCSRFToken` (from `@/shared/services/csrf/csrf-protection`).
- Firebase: `adminAuth.verifyIdToken`, `adminAuth.getUser` (from `@/shared/services/firebase/admin`).
- Rate limit: `applyRateLimit`, `checkRateLimit` (or equivalent) so requests are allowed by default.
- DB: `prisma.*` (user, featureUsage, orders, etc.) — set `mockResolvedValue` / `mockRejectedValue` per test.

### Per-test overrides

- `beforeEach`: Clear or reset mocks; set default auth to success so tests that need failure override.
- For 401: `(requireAuth as any).mockResolvedValue(NextResponse.json({ error: "..." }, { status: 401 }))`.
- For 403 admin: `(requireAdmin as any).mockResolvedValue(NextResponse.json({ error: "Admin access required" }, { status: 403 }))`.
- For dynamic segments (e.g. `[orderId]`): Pass in request URL or context; if the framework supports it, set `request.nextUrl.pathname` or use a route that accepts query/params.

### Assertions

- Status: `expect(response.status).toBe(200 | 400 | 401 | 403 | 404 | 429 | 500)`.
- Body: `const data = await response.json(); expect(data.data).toBeDefined(); expect(data.error).toMatch(/.../);`.
- Headers: `expect(response.headers.get("...")).toBe(...)` when relevant (e.g. Cache-Control, CORS).

### File layout

- One file per area or one file per route group (e.g. `api-admin.test.ts` with describes per route).
- Name: `api-<area>.test.ts` or `api-<area>-<sub>.test.ts` (e.g. `api-customer-orders.test.ts`).
- Keep `api-security.test.ts` for cross-cutting security (auth, CSRF, rate limit) and optionally for one representative route per protection level.

---

## Priority Order (recommended)

1. **Phase 1** – Health/ready/metrics (stability and ops).
2. **Phase 2** – Calculator (already partially done; finish types, history, usage, export).
3. **Phase 3** – Customer orders (core user flows).
4. **Phase 4** – Subscriptions (paywall and portal).
5. **Phase 5** – Admin (orders, subscriptions, analytics, sync, DB health).
6. **Phase 6** – Users and shared (upload, emails, contact).
7. **Phase 7** – Analytics and metrics.

---

## Success Criteria

- Every `app/api/**/route.ts` handler has at least one integration test (happy path or main error path).
- Security behavior (401, 403, 429) is covered for protected routes.
- Validation (400) is covered where body/query validation exists.
- Tests run with `bun test __tests__/integration/**` and pass with the existing preload.
- No real external services; all external calls mocked.
- Plan and checklist updated as phases are completed.

---

## Maintenance

- When adding a new API route, add at least one integration test (or a TODO in this plan).
- When changing auth/CSRF/rate-limit behavior, run integration tests and update mocks if needed.
- Keep [Testing Checklist](../../checklists/testing.md) in sync with this plan (e.g. “Integration: health, calculator, customer, admin, subscriptions, users, shared, analytics”).
