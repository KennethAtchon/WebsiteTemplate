# Testing Checklist

**Review Frequency:** Before releases

**References:** [AI_Orchastrator overview](../AI_Orchastrator/overview.md) (testing section). API patterns — `project/shared/services/api/authenticated-fetch.ts`, `project/features/auth/`. **Plan for 100% coverage:** [Testing Plan: 100% Coverage](../AI_Orchastrator/consider/testing-100-coverage-plan.md). **Integration tests plan:** [Integration Tests Plan](../AI_Orchastrator/consider/integration-tests-plan.md).

## Unit Tests

- [x] Unit tests written for critical functions
- [x] Unit tests passing
- [x] Test coverage > 80% (or project standard) — ~84% lines (Bun coverage)
- [x] Edge cases tested
- [x] Error cases tested
- [x] Mocking implemented correctly
- [ ] Test utilities and helpers available

## Integration Tests

- [x] API endpoint tests written
- [x] All API routes covered per [Integration Tests Plan](../AI_Orchastrator/consider/integration-tests-plan.md) (phases 1–7)
  - [x] Phase 1: Health & readiness (`api-health-ready.test.ts`) — `/api/health`, `/api/ready`, `/api/metrics`
  - [x] Phase 2: Calculator (`api-calculator.test.ts`) — types, history, usage, export
  - [x] Phase 3: Customer orders (`api-customer-orders.test.ts`) — list, create, by-id, create, total-revenue, by-session
  - [x] Phase 4: Subscriptions (`api-subscriptions.test.ts`) — current, portal-link, trial-eligibility
  - [x] Phase 5: Admin (`api-admin.test.ts`) — orders CRUD, orders/[id], subscriptions, subscriptions/[id], subscriptions/analytics, analytics, sync-firebase, schema, database/health, verify
  - [x] Phase 6: Users & shared (`api-users.test.ts`, `api-shared.test.ts`) — users CRUD, delete-account, customers-count, upload, emails, contact-messages
  - [x] Phase 7: Analytics (`api-analytics.test.ts`) — web-vitals, form-progress, form-completion, search-performance, health/error-monitoring
- [ ] Database integration tests written
- [x] External service integration tests written (Firestore, Firebase Auth, Stripe portal — mocked)
- [x] Authentication flow tested
- [x] Authorization flow tested
- [x] Error handling tested
- [x] Integration tests passing

## End-to-End Tests

- [ ] Critical user flows tested
- [ ] Authentication flow tested
- [ ] Payment flow tested (if applicable)
- [ ] Form submissions tested
- [ ] Navigation tested
- [ ] E2E tests passing
- [ ] E2E tests stable (no flaky tests)

## Security Testing

- [x] Authentication tests written
- [x] Authorization tests written
- [x] CSRF protection tested
- [x] Rate limiting tested
- [x] Input validation tested
- [x] SQL injection prevention tested
- [x] XSS prevention tested
- [x] Security tests passing

## Performance Testing

- [ ] Load testing performed
- [ ] Stress testing performed
- [ ] Performance benchmarks established
- [ ] Performance regressions checked
- [ ] Memory leaks checked
- [ ] CPU usage checked

## Browser & Device Testing

- [ ] Chrome tested
- [ ] Firefox tested
- [ ] Safari tested
- [ ] Edge tested (if applicable)
- [ ] Mobile browsers tested
- [ ] Tablet browsers tested
- [ ] Responsive design tested
- [ ] Cross-browser compatibility verified

## Accessibility Testing

- [ ] Keyboard navigation tested
- [ ] Screen reader compatibility tested
- [ ] ARIA labels implemented
- [ ] Color contrast verified
- [ ] Focus indicators visible
- [ ] Alt text for images
- [ ] Form labels associated
- [ ] Accessibility audit performed (if applicable)

## Manual Testing

- [ ] Critical paths manually tested
- [ ] Edge cases manually tested
- [ ] Error scenarios manually tested
- [ ] User acceptance testing completed
- [ ] Stakeholder approval received

## Test Infrastructure

- [ ] CI/CD pipeline includes tests
- [ ] Tests run automatically on commits
- [ ] Test failures block deployment
- [ ] Test reports generated
- [ ] Test environment configured
- [ ] Test data management in place

## Test Documentation

- [ ] Test cases documented
- [ ] Test scenarios documented
- [ ] Known issues documented
- [ ] Test coverage reports available
- [ ] Testing procedures documented
