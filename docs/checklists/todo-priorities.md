# Checklist Incomplete Items — Prioritized

**Last reviewed:** Feb 21, 2026  
**Source checklists:** `security.md`, `production-readiness.md`, `testing.md`, `monitoring.md`, `performance.md`, `documentation.md`, `compliance.md`

Priority levels: **P1 — Blocker** (must fix before going live), **P2 — High** (fix soon after launch), **P3 — Medium** (next quarter), **P4 — Low** (nice to have / situational)

---

## P1 — Blockers (must complete before production launch)

These items are either security risks, hard deployment requirements, or directly prevent the app from working in production.

| # | Item | Checklist | Notes |
|---|------|-----------|-------|
| 1 | Production environment variables configured & no dev/test credentials in production | production-readiness | Verify all `.env` values are live keys before deploy |
| 2 | Production database created, migrations applied, indexes created | production-readiness | Schema exists; needs a live DB with migrations run |
| 3 | SSL/TLS certificates installed and valid | production-readiness | Required for HTTPS; depends on hosting provider |
| 4 | Server/hosting configured & domain name configured | production-readiness | Deployment target not yet set up |
| 5 | Application builds successfully with no console errors | production-readiness | Run `bun run build` and verify clean output |
| 6 | All tests passing (unit + integration) | production-readiness | Unit and integration suites must be green before deploy |
| 7 | Security vulnerabilities scanned (`bun audit` / `npm audit`) | security | Dependencies not audited; no known-CVE check in place |
| 8 | No privilege escalation vulnerabilities | security | Needs manual review of auth/role logic |
| 9 | Health checks verified post-deployment | production-readiness | `/api/health`, `/api/ready`, `/api/live` must respond 200 |

---

## P2 — High Priority (resolve within first sprint post-launch)

Critical for ongoing security, observability, and operational confidence.

| # | Item | Checklist | Notes |
|---|------|-----------|-------|
| 10 | CI/CD pipeline configured (tests run automatically, failures block deploy) | testing | No `.github/workflows/` or equivalent exists at all |
| 11 | Uptime monitoring configured | monitoring, production-readiness | No external monitor (e.g. Better Uptime, Pingdom) wired up |
| 12 | Alerting rules configured (critical + warning alerts with thresholds) | monitoring, production-readiness | Observability code exists but no external alerting hooked in |
| 13 | Log aggregation configured | monitoring, production-readiness | Logs emit locally; no centralized log store (Loki, Datadog, etc.) |
| 14 | Database backups configured | security, production-readiness | No backup strategy defined or automated |
| 15 | Rollback procedure documented & tested in staging | production-readiness | No rollback plan exists |
| 16 | Incident response procedures documented | security, monitoring | No plan for what to do when things go wrong |
| 17 | Security incident response plan & breach notification procedures | security, compliance | No documented response plan or notification workflow |
| 18 | On-call procedures documented | monitoring, production-readiness | No on-call runbook |
| 19 | OWASP Top 10 reviewed | security | No evidence this has been walked through |
| 20 | Security headers validated externally (securityheaders.com) | security | Headers are configured in code but not externally verified |

---

## P3 — Medium Priority (address within next quarter)

Important for quality, compliance, and developer experience but not immediate blockers.

| # | Item | Checklist | Notes |
|---|------|-----------|-------|
| 21 | E2E tests passing and stable | testing | Requires live app + Firebase test account; not yet validated |
| 22 | Lighthouse CI / Accessibility audit run against production | testing | Configured (`bun run lighthouse`) but never executed |
| 23 | Performance benchmarks established (LCP < 2.5s, FCP < 1.8s, CLS < 0.1) | performance, testing | Lighthouse CI configured; benchmarks not yet measured |
| 24 | Performance budgets defined and alerts configured | performance, monitoring | Metrics tracked but no budget thresholds set |
| 25 | Database queries optimized, indexes reviewed, slow query log monitored | performance | Prisma in use; no query analysis done yet |
| 26 | Bundle size optimized and unused code/dependencies removed | performance | No bundle analysis run |
| 27 | API documentation complete | documentation | Placeholder page exists at `/api-documentation`; needs real content |
| 28 | Setup / development environment / contributing / deployment docs | documentation | Developer onboarding docs missing (no CONTRIBUTING.md, no setup guide) |
| 29 | Deployment and rollback procedures documented | documentation | Operations runbooks do not exist |
| 30 | Session management security (expiration, invalidation) | security | Firebase handles session expiry; needs explicit verification |
| 31 | Sensitive tokens in httpOnly cookies | security | Firebase uses IndexedDB; evaluate whether to migrate to httpOnly cookies |
| 32 | Least privilege database users | security | No separate read-only or scoped DB user configured |
| 33 | Dependencies up to date and pinned versions audited | security | Regular update cadence not established |
| 34 | Browser compatibility tested (Chrome, Firefox, Safari, Edge, Mobile) | testing | Playwright config covers these but no E2E runs yet |
| 35 | Load testing and stress testing performed | testing, performance | No k6/Artillery/JMeter setup exists |
| 36 | Log retention policy defined | monitoring, compliance | No policy documented |
| 37 | Metrics retention policy defined | monitoring | No policy documented |
| 38 | Error grouping/deduplication and error notifications configured | monitoring | Error tracking is set up but no notification routing |
| 39 | Business metrics dashboard (user activity, conversions, revenue) | monitoring | `custom business events tracked` ✓ but no dashboard consuming them |
| 40 | Failed login attempts and unusual access pattern monitoring | monitoring | No external alerting on security signals |
| 41 | Intrusion detection configured | security, monitoring | Not set up |

---

## P4 — Low Priority (situational / nice-to-have)

Valuable but low urgency; schedule when bandwidth allows.

| # | Item | Checklist | Notes |
|---|------|-----------|-------|
| 42 | GDPR compliance — right to data portability, right to object, DPA with vendors | compliance | Right to erasure ✓; remaining GDPR rights not yet implemented |
| 43 | GDPR Data Protection Impact Assessment (DPIA) completed | compliance | Required if processing high-risk personal data |
| 44 | Cookie policy page and cookie consent banner | compliance | No cookie route or consent UI exists |
| 45 | Automated data deletion and backup retention policy | compliance | Deletion procedure exists; automation not configured |
| 46 | Accessibility — keyboard navigation, screen reader, color contrast, focus indicators | testing, compliance | Lighthouse CI enforces score 0.9 min; no manual/axe-level testing |
| 47 | WCAG compliance statement and accessibility statement page | compliance | No statement page exists |
| 48 | Changelog maintained | documentation | No `CHANGELOG.md` exists |
| 49 | Architecture Decision Records (ADRs) | documentation | Decisions are captured informally in `docs/AI_Orchastrator/`; no formal ADR structure |
| 50 | System architecture diagram | documentation | Described in prose; no visual diagram |
| 51 | Data flow diagram | documentation | Not documented visually |
| 52 | User guide / getting started / FAQ / troubleshooting | documentation | `/support` page exists but content is empty |
| 53 | CDN configured, Gzip/Brotli compression, HTTP/2 enabled | performance | Depends on hosting setup; not configured yet |
| 54 | Service worker / PWA support | performance | Not applicable unless PWA is planned |
| 55 | Auto-scaling configured and tested | production-readiness | Depends on hosting provider decision |
| 56 | Infrastructure monitoring (CPU, memory, disk, network, Redis) | monitoring | No server-level metrics collected |
| 57 | Financial compliance (PCI DSS, tax, audit trail) | compliance | Stripe handles PCI; verify scope with billing team |
| 58 | Industry-specific compliance (HIPAA, FERPA, SOX) | compliance | N/A unless product pivots to healthcare/education/finance |
| 59 | Third-party vendor compliance (DPAs signed, SLAs, security assessments) | compliance | Stripe, Firebase, Redis — formal DPAs not verified |
| 60 | Legal review of privacy policy and terms of service | compliance | Pages exist; legal review not documented |

---

## Summary

| Priority | Count |
|----------|-------|
| P1 — Blocker | 9 |
| P2 — High | 11 |
| P3 — Medium | 21 |
| P4 — Low | 19 |
| **Total incomplete** | **60** |

**Quickest wins to unblock launch:** Items 5 (build check), 6 (test suite green), 7 (dependency audit), and 10 (CI/CD pipeline) require the least infrastructure investment and close multiple checklist items at once.
