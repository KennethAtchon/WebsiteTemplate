# API Changes (Domain swap guide — lead gen is only an example)

This is the **deep dive** for Section 5 of `change_project/index.md`.

The goal is to separate:
- **Domain APIs** (calculator-specific today) that must be replaced when the product domain changes
- **Platform APIs** (auth, subscriptions, admin plumbing, security, system health) that usually stay

---

## 1) Current API surface (from `project/app/api/**/route.ts`)

### A) Platform / shared (usually keep)
- **Auth/session**
  - `POST /api/auth/session`
  - `POST /api/auth/logout`

- **CSRF**
  - `GET /api/csrf`

- **System / health / readiness**
  - `GET /api/health`
  - `GET /api/health/error-monitoring`
  - `GET /api/live`
  - `GET /api/ready`
  - `GET /api/public/system`

- **Shared services**
  - `POST /api/shared/contact-messages` (site “contact us”)
  - `POST/DELETE /api/shared/upload`
  - `POST /api/shared/emails`

- **Subscriptions (Stripe plumbing + Firestore)**
  - `POST /api/subscriptions/checkout`
  - `GET /api/subscriptions/current`

- **Customer profile (still valid cross-domain)**
  - `GET/PUT /api/customer/profile`
  - `POST /api/customer/fix-stripe-customer`

- **Admin**
  - `GET /api/admin/verify`
  - `GET /api/admin/database/health`
  - `GET /api/admin/orders`
  - `GET /api/admin/subscriptions`
  - `GET /api/admin/subscriptions/[id]`
  - `GET /api/admin/subscriptions/analytics`

### B) “Domain-ish” analytics beacons (currently no DB writes)
- `POST /api/analytics/form-progress`
- `POST /api/analytics/form-completion`
- `POST /api/analytics/search-performance`
- `POST /api/analytics/web-vitals`
- plus legacy/no-op collectors like `POST /api/analytics/booking-performance`

These are **not calculator APIs**, but they become important if you convert to a domain like lead gen, because you may want to start persisting form analytics.

---

## 2) What’s missing (important): calculator APIs are not implemented as API routes

The documentation mentions calculator endpoints like `/api/calculator/calculate`, but in this codebase the calculator workflow is primarily implemented via:
- **Server actions**: `project/app/(customer)/(main)/calculator/actions.ts`
- **DB services**: `project/shared/services/db/services/calculator-service.ts`
- **Prisma table**: `CalculatorUsage`

So the “API changes” for the calculator domain are mostly **server actions + DB services**, not `app/api/calculator/*` routes.

---

## 3) Domain swap mapping pattern (calculator → new domain)

When changing domain (lead gen is an example), you usually do this:

### A) Replace domain endpoints
- Replace calculator server actions with new-domain server actions.
  - Calculator today:
    - `getCalculatorUsageAction`
    - `performCalculationAction`
    - `exportCalculatorDataAction`
  - Lead gen example:
    - `createFormAction`, `updateFormAction`, `publishFormAction`
    - `submitLeadAction`, `listLeadsAction`, `updateLeadStatusAction`
    - `exportLeadsAction`

### B) Replace domain storage + queries
- Calculator: count `CalculatorUsage` per month
- Lead gen example: count `FormSubmission` per month

### C) Keep platform APIs stable
Keep these stable so you don’t break infrastructure:
- Auth/session endpoints
- CSRF endpoint
- Stripe subscription endpoints
- Admin verification and admin subscription analytics (MRR/ARR still valid)

### D) Decide what to do with analytics endpoints
Right now analytics endpoints are public and mostly “log-only”.
- If you start storing analytics, you need a clear stance on:
  - validation
  - PII handling
  - origin / anti-spam
  - retention

---

## 4) If you *do* want domain APIs as REST endpoints

If you later decide you want REST instead of (or in addition to) server actions, a common lead-gen set (example) is:
- `POST /api/leads/submit` (public-ish intake; strict validation + anti-spam)
- `GET /api/customer/leads` (authenticated inbox)
- `PATCH /api/customer/leads/[id]` (status/assignment)
- `POST /api/customer/forms` / `PATCH /api/customer/forms/[id]` / `POST /api/customer/forms/[id]/publish`

But that’s an architectural choice—this repo already uses server actions heavily.

---

## 5) “Do not break” list (security + correctness)

Regardless of domain:
- Keep using `withPublicProtection`, `withUserProtection`, `withAdminProtection`
- Preserve CSRF patterns (and document exceptions)
- Preserve rate limiting + payload size discipline (especially for public intake endpoints)
- Keep subscriptions in Firestore (Firebase Stripe Extension) and one-time orders in Prisma
