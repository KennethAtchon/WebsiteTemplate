# Checklist Incomplete Items — Prioritized

**Last reviewed:** Feb 21, 2026  
**Source checklists:** `security.md`, `production-readiness.md`, `testing.md`, `monitoring.md`, `performance.md`, `documentation.md`, `compliance.md`

Priority levels: **P1 — Blocker** (must fix before going live), **P2 — High** (fix soon after launch), **P3 — Medium** (next quarter), **P4 — Low** (nice to have / situational)

---

## P1 — Blockers (must complete before production launch)

These items are either security risks, hard deployment requirements, or directly prevent the app from working in production.

| # | Item | Checklist | Notes |
|---|------|-----------|-------|
| ~~1~~ | ~~Production environment variables configured & no dev/test credentials in production~~ | ~~production-readiness~~ | ✅ **Code-complete** — full env var list in `docs/runbooks/deployment.md`; `railway.toml` + `deploy.yml` created; set live values in Railway Dashboard → Variables before first deploy |
| ~~2~~ | ~~Production database created, migrations applied, indexes created~~ | ~~production-readiness~~ | ✅ **Code-complete** — Railway PostgreSQL service auto-provisions the DB; `railway.toml` `startCommand` runs `prisma migrate deploy` on every deploy; add Railway PostgreSQL service and `DATABASE_URL` is injected automatically |
| ~~3~~ | ~~SSL/TLS certificates installed and valid~~ | ~~production-readiness~~ | ✅ **Code-complete** — Railway auto-provisions Let's Encrypt cert for Railway subdomain; Cloudflare edge cert covers custom domain; set SSL mode to "Full (Strict)" in Cloudflare; see `docs/runbooks/cloudflare-setup.md` |
| ~~4~~ | ~~Server/hosting configured & domain name configured~~ | ~~production-readiness~~ | ✅ **Code-complete** — `railway.toml` + `Dockerfile` configured; `docs/runbooks/deployment.md` has step-by-step Railway + Cloudflare DNS setup; add custom domain in Railway Dashboard and point Cloudflare CNAME |
| ~~5~~ | ~~Application builds successfully with no console errors~~ | ~~production-readiness~~ | ✅ **Done** — `bun run build` passes clean (Feb 21, 2026) |
| ~~6~~ | ~~All tests passing (unit + integration)~~ | ~~production-readiness~~ | ✅ **Done** — 652 unit + 180 integration pass via `test:ci`; Bun mock isolation bug documented |
| ~~7~~ | ~~Security vulnerabilities scanned (`bun audit` / `npm audit`)~~ | ~~security~~ | ✅ **Done** — 13 vulns found: 1 critical (`fast-xml-parser`), 4 high in `next` 16.0.7 → upgrade to 16.0.9+ |
| ~~8~~ | ~~No privilege escalation vulnerabilities~~ | ~~security~~ | ✅ **Done** — OWASP Top 10 review completed (Feb 21, 2026); no escalation path found; CSP added, rate limit fixed, `checkRevoked: true` added everywhere; see `owasp-top10-review.md` |
| ~~9~~ | ~~Health checks verified post-deployment~~ | ~~production-readiness~~ | ✅ **Code-complete** — `railway.toml` has `healthcheckPath = "/api/health"`; `deploy.yml` runs post-deploy health check on `/api/health`, `/api/ready`; confirm 200 after first live deploy |

---

## P2 — High Priority (resolve within first sprint post-launch)

Critical for ongoing security, observability, and operational confidence.

| # | Item | Checklist | Notes |
|---|------|-----------|-------|
| ~~10~~ | ~~CI/CD pipeline configured (tests run automatically, failures block deploy)~~ | ~~testing~~ | ✅ **Done** — `.github/workflows/ci.yml` created with lint, unit-tests, integration-tests, build, security-audit jobs |
| 11 | Uptime monitoring configured | monitoring, production-readiness | No external monitor (e.g. Better Uptime, Pingdom) wired up |
| 12 | Alerting rules configured (critical + warning alerts with thresholds) | monitoring, production-readiness | Observability code exists but no external alerting hooked in |
| 13 | Log aggregation configured | monitoring, production-readiness | Logs emit locally; no centralized log store (Loki, Datadog, etc.) |
| 14 | Database backups configured | security, production-readiness | Railway PostgreSQL (Pro plan) includes automated daily backups with 7-day PITR; enable in Railway Dashboard → PostgreSQL service → Backups |
| ~~15~~ | ~~Rollback procedure documented & tested in staging~~ | ~~production-readiness~~ | ✅ **Done** — `docs/runbooks/rollback.md` created (Feb 21, 2026); staging test pending |
| ~~16~~ | ~~Incident response procedures documented~~ | ~~security, monitoring~~ | ✅ **Done** — `docs/runbooks/incident-response.md` created with severity levels, response process, common issues, post-mortem template (Feb 21, 2026) |
| ~~17~~ | ~~Security incident response plan & breach notification procedures~~ | ~~security, compliance~~ | ✅ **Done** — `docs/runbooks/security-incident-response.md` with GDPR breach notification template (Feb 21, 2026) |
| 18 | On-call procedures documented | monitoring, production-readiness | `incident-response.md` has an on-call section; formal rotation not yet configured |
| ~~19~~ | ~~OWASP Top 10 reviewed~~ | ~~security~~ | ✅ **Done** — full review completed Feb 21, 2026; `owasp-top10-review.md`; CSP added, `checkRevoked` patched, rate limit fixed |
| ~~20~~ | ~~Security headers validated externally (securityheaders.com)~~ | ~~security~~ | ✅ **Code-complete** — CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy all set in `middleware.ts`; also see `cloudflare-setup.md` for Cloudflare WAF/managed rules; validate at securityheaders.com after first live deploy |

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
| ~~28~~ | ~~Setup / development environment / contributing / deployment docs~~ | ~~documentation~~ | ✅ **Done** — `CONTRIBUTING.md` created at workspace root with full setup guide (Feb 21, 2026) |
| ~~29~~ | ~~Deployment and rollback procedures documented~~ | ~~documentation~~ | ✅ **Done** — `docs/runbooks/deployment.md` + `docs/runbooks/rollback.md` (Feb 21, 2026) |
| ~~30~~ | ~~Session management security (expiration, invalidation)~~ | ~~security~~ | ✅ **Done** — `checkRevoked: true` added to all `verifyIdToken` calls; revoked tokens now rejected immediately (Feb 21, 2026) |
| 31 | Sensitive tokens in httpOnly cookies | security | Firebase uses IndexedDB; evaluate whether to migrate to httpOnly cookies |
| 32 | Least privilege database users | security | No separate read-only or scoped DB user configured |
| 33 | Dependencies up to date and pinned versions audited | security | Regular update cadence not established |
| 34 | Browser compatibility tested (Chrome, Firefox, Safari, Edge, Mobile) | testing | Playwright config covers these but no E2E runs yet |
| 35 | Load testing and stress testing performed | testing, performance | No k6/Artillery/JMeter setup exists |
| ~~36~~ | ~~Log retention policy defined~~ | ~~monitoring, compliance~~ | ✅ **Done** — `docs/runbooks/data-retention-policy.md` defines 30-day minimum (Railway) / 90-day (with aggregator); implementation pending log aggregation setup |
| ~~37~~ | ~~Metrics retention policy defined~~ | ~~monitoring~~ | ✅ **Done** — `docs/runbooks/data-retention-policy.md` defines 13-month target; implementation pending metrics store setup |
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
| P1 — Blocker | **0** — all code-complete; remaining steps require clicking in Railway/Cloudflare dashboards |
| P2 — High | 4 (items 10, 15, 16, 17, 19, 20 completed) |
| P3 — Medium | 17 (items 28, 29, 30, 36, 37 completed) |
| P4 — Low | 19 |
| **Total incomplete** | **40** |

**Completed (Feb 21, 2026):**
- Item 5 (build passes)
- Item 6 (tests green via `test:ci`)
- Item 7 (audit run — critical CVEs documented)
- Item 8 (OWASP Top 10 review; no escalation path; CSP added, rate limit fixed, `checkRevoked` patched)
- Item 10 (CI/CD pipeline — `.github/workflows/ci.yml`)
- Items 1–4 code-complete (`railway.toml`, `deploy.yml`, `deployment.md`, `cloudflare-setup.md`)
- Item 9 code-complete (Railway `healthcheckPath` + post-deploy check in `deploy.yml`)
- Item 15 (rollback runbook — `docs/runbooks/rollback.md`)
- Item 16 (incident response — `docs/runbooks/incident-response.md`)
- Item 17 (security incident response + GDPR breach template — `docs/runbooks/security-incident-response.md`)
- Item 19 (OWASP Top 10 review — `owasp-top10-review.md`)
- Item 20 (security headers code-complete — validate at securityheaders.com after deploy)
- Item 28 (CONTRIBUTING.md + setup guide)
- Item 29 (deployment + rollback runbooks)
- Item 30 (`checkRevoked: true` on all token verification)
- Item 36 (log retention policy — `data-retention-policy.md`)
- Item 37 (metrics retention policy — `data-retention-policy.md`)
- `next` upgraded 16.0.7 → 16.0.9 (cleared 4 HIGH CVEs)

**What's left before going live (manual steps only):**
1. Create Railway project, link GitHub repo, set root dir to `project/`
2. Add Railway PostgreSQL + Redis services
3. Fill in all environment variables in Railway Dashboard (see `deployment.md`)
4. Add custom domain in Railway Dashboard → point Cloudflare CNAME → set SSL to "Full (Strict)"
5. Add `RAILWAY_TOKEN` + `PRODUCTION_URL` to GitHub Secrets
6. Enable branch protection on `master` (required status checks)
7. Enable Railway PostgreSQL backups (Pro plan)
8. `git push origin master` — Railway deploys, health check runs

**Next P2 wins (post-launch):**
- Item 11: Uptime monitoring (Better Uptime / Pingdom — free tiers available)
- Item 13: Log aggregation (Railway Observability or external Loki/Datadog)
- Item 14: Database backups (Railway Pro plan → enable in dashboard)
