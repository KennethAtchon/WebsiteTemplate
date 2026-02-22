# Testing Checklist

**Review Frequency:** Before releases

**References:** [AI_Orchastrator overview](../AI_Orchastrator/overview.md) (testing section). API patterns — `project/shared/services/api/authenticated-fetch.ts`, `project/features/auth/`. **Plan for 100% coverage:** [Testing Plan: 100% Coverage](../AI_Orchastrator/consider/testing-100-coverage-plan.md). **Integration tests plan:** [Integration Tests Plan](../AI_Orchastrator/consider/integration-tests-plan.md). **E2E plan:** [E2E Testing Plan](../AI_Orchastrator/consider/e2e-testing-plan.md).

## Unit Tests

- [x] Unit tests written for critical functions — 50 unit test files across features, services, utils, hooks, validation
- [x] Unit tests passing
- [x] Test coverage > 80% (or project standard) — ~84% lines (Bun coverage)
- [x] Edge cases tested
- [x] Error cases tested
- [x] Mocking implemented correctly — `bun-preload.ts` provides global mocks; per-file mocks via `mock.module`
- [x] Test utilities and helpers available — `__tests__/setup/bun-preload.ts` (preload), `bunfig.toml` (config)

## Integration Tests

- [x] API endpoint tests written — 180 tests across 13 files
- [x] All API routes covered per [Integration Tests Plan](../AI_Orchastrator/consider/integration-tests-plan.md) (phases 1–7)
  - [x] Phase 1: Health & readiness (`api-health-ready.test.ts`) — `/api/health`, `/api/ready`, `/api/metrics`
  - [x] Phase 2: Calculator (`api-calculator.test.ts`) — types, history, usage, export
  - [x] Phase 3: Customer orders (`api-customer-orders.test.ts`) — list, create, by-id, create, total-revenue, by-session
  - [x] Phase 4: Subscriptions (`api-subscriptions.test.ts`) — current, portal-link, trial-eligibility
  - [x] Phase 5: Admin (`api-admin.test.ts`) — orders CRUD, orders/[id], subscriptions, subscriptions/[id], subscriptions/analytics, analytics, sync-firebase, schema, database/health, verify
  - [x] Phase 6: Users & shared (`api-users.test.ts`, `api-shared.test.ts`) — users CRUD, delete-account, customers-count, upload, emails, contact-messages
  - [x] Phase 7: Analytics (`api-analytics.test.ts`) — web-vitals, form-progress, form-completion, search-performance, health/error-monitoring
- [ ] Database integration tests written — not yet started; Prisma interactions are mocked in current tests
- [x] External service integration tests written (Firestore, Firebase Auth, Stripe portal — mocked)
- [x] Authentication flow tested
- [x] Authorization flow tested
- [x] Error handling tested
- [x] Integration tests passing — 180/180 pass

## End-to-End Tests

> Playwright fully configured. 102 E2E tests across 13 spec files (× 5 browsers = 510 total runs). Tests are written and discovered; **running them requires the app to be live and a real Firebase test account** (storageState not yet generated). See [E2E Testing Plan](../AI_Orchastrator/consider/e2e-testing-plan.md).

- [x] Critical user flows tested — specs written for all major flows
- [x] Authentication flow tested (sign-in, sign-up, sign-out, protected redirect)
- [x] Payment flow tested (pricing CTA, checkout, success/cancel pages)
- [x] Form submissions tested (contact form validation + success)
- [x] Navigation tested (public pages, auth-gated pages, mobile, 404)
- [x] Admin flows tested (dashboard, orders, subscriptions, customers)
- [ ] E2E tests passing — requires live app + Firebase test account to run
- [ ] E2E tests stable (no flaky tests) — not yet validated against live app
- [x] Global setup/teardown helpers created (`__tests__/helpers/global-setup.ts`, `global-teardown.ts`)
- [x] Auth fixtures created (`auth-helpers.ts`, `fixtures.ts` with `authenticatedPage`, `adminPage`)

## Security Testing

- [x] Authentication tests written — Firebase auth, Bearer tokens, 401/403 paths
- [x] Authorization tests written — admin vs user role checks, `withAdminProtection`, `withUserProtection`
- [x] CSRF protection tested — `requireCSRFToken`, header validation, 403 on missing token
- [x] Rate limiting tested — `applyRateLimit`, 429 response, Redis-backed (mocked)
- [x] Input validation tested — Zod schemas, 400/422 on invalid bodies and query params
- [x] SQL injection prevention tested — Prisma parameterized queries, `$queryRaw` safety
- [x] XSS prevention tested — suspicious content detection in contact-messages route
- [x] Security tests passing

## Performance Testing

> Lighthouse CI is installed (`@lhci/cli`). Scripts: `bun run lighthouse`, `bun run lighthouse:ci`.

- [ ] Load testing performed
- [ ] Stress testing performed
- [ ] Performance benchmarks established — Lighthouse CI configured but not yet run against production
- [ ] Performance regressions checked
- [ ] Memory leaks checked
- [ ] CPU usage checked

## Browser & Device Testing

> Playwright config covers Chromium, Firefox, WebKit, Mobile Chrome (Pixel 5), Mobile Safari (iPhone 12) — but no E2E tests exist yet to run across them.

- [ ] Chrome tested
- [ ] Firefox tested
- [ ] Safari tested
- [ ] Edge tested (if applicable)
- [ ] Mobile browsers tested
- [ ] Tablet browsers tested
- [ ] Responsive design tested
- [ ] Cross-browser compatibility verified

## Accessibility Testing

> ARIA attributes used throughout components. Lighthouse CI (`@lhci/cli`) is fully configured in `.lighthouserc.cjs` with an enforced accessibility score minimum of 0.9. No axe-core assertion-level testing configured yet.

- [ ] Keyboard navigation tested
- [ ] Screen reader compatibility tested
- [x] ARIA labels implemented — `aria-*` attributes present in components (button, sidebar, etc.)
- [ ] Color contrast verified
- [ ] Focus indicators visible
- [ ] Alt text for images
- [ ] Form labels associated
- [ ] Accessibility audit performed — Lighthouse CI configured (`bun run lighthouse`) but not yet run against production

## Manual Testing

- [ ] Critical paths manually tested
- [ ] Edge cases manually tested
- [ ] Error scenarios manually tested
- [ ] User acceptance testing completed
- [ ] Stakeholder approval received

## Test Infrastructure

> Runner: Bun. Config: `bunfig.toml` (preload, coverage reporters, timeout, e2e excluded). Scripts in `package.json`: `test`, `test:unit`, `test:watch`, `test:coverage`, `test:ci`, `test:e2e`. **Note:** Run unit and integration tests separately (`bun test __tests__/unit && bun test __tests__/integration`) due to [Bun mock isolation bug](https://github.com/oven-sh/bun/issues/25712). `test:ci` handles this automatically.

- [x] CI/CD pipeline includes tests — `.github/workflows/ci.yml` created; runs unit + integration + build + security audit
- [x] Tests run automatically on commits — CI triggers on push/PR to master, main, develop
- [x] Test failures block deployment — lint, unit-tests, and integration-tests jobs must pass before build job runs
- [x] Test reports generated — Bun coverage (text + lcov), Playwright HTML + JSON reporters configured
- [x] Test environment configured — `bunfig.toml`, `bun-preload.ts`, env vars set in preload
- [ ] Test data management in place — test fixtures are inline; no shared seed/factory layer yet

## Test Documentation

- [x] Test cases documented — `__tests__/integration/README.md`, inline JSDoc in test files
- [x] Test scenarios documented — [Integration Tests Plan](../AI_Orchastrator/consider/integration-tests-plan.md), [Testing Implementation Plan](../AI_Orchastrator/consider/testing-implementation-plan.md)
- [x] Known issues documented — Bun `mock.module` isolation bug (oven-sh/bun#25712): running unit+integration in a single `bun test` invocation causes mock bleed; `test:ci` runs them separately to avoid this
- [x] Test coverage reports available — `bun test --coverage` generates `coverage/` (lcov + text)
- [x] Testing procedures documented — [Testing Plan: 100% Coverage](../AI_Orchastrator/consider/testing-100-coverage-plan.md)
