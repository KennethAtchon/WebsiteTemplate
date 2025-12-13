# Specific Business Routes (Calculator SaaS → Lead Gen SaaS)

This doc is the **deep dive** for Section 2 of `index.md`.

It enumerates the **calculator-domain “business routes”** (UI routes + supporting server actions + APIs) that define the current product, and provides a practical mapping for converting into a **Lead Gen SaaS**.

---

## 1) Customer “core product” route

### `/calculator`
**Path:** `project/app/(customer)/(main)/calculator/*`

- **What it is now**
  - Calculator type selection (mortgage/loan/investment/retirement)
  - Input forms → calculation results
  - Subscription gating + monthly usage limits (“calculations/month”)

- **Why it’s business-critical**
  - This is the primary value delivery surface of CalcPro.

- **Lead gen mapping (choose one core IA)**
  - **Option A: `/forms`** (form builder + publish/embed)
  - **Option B: `/leads`** (lead inbox + pipeline)
  - **Option C: `/dashboard`** (overview that links into `/forms` + `/leads`)

- **What you replace, concretely**
  - “Calculator type selector” → **Form list** or **Pipeline stages**
  - “Calculator inputs” → **Form schema editor** (field palette, validation, conditional logic)
  - “Calculation results” → **Lead submission detail** (fields, notes, status, assignment)
  - “Export calculation history” → **Export submissions/leads** (CSV, webhooks, CRM)

- **Files that typically change the most**
  - `project/app/(customer)/(main)/calculator/page.tsx`
  - `project/app/(customer)/(main)/calculator/components/*`
  - `project/app/(customer)/(main)/calculator/actions.ts`

---

## 2) Account route (calculator embedded in account)

### `/account`
**Path:** `project/app/(customer)/(main)/account/*`

- **What it is now**
  - Tabs include a **Calculator** tab and a **Usage** tab (calculation usage + history)

- **Lead gen mapping**
  - Replace Calculator tab with **Forms** or **Leads** (or remove the tab and link out)
  - Replace Usage tab with **Lead Analytics**

- **Typical replacements**
  - `CalculatorInterface` → `FormsOverview` or `LeadsOverview`
  - `UsageDashboard` (calculations) → `LeadAnalyticsDashboard` (submissions/leads)

---

## 3) Monetization routes (same plumbing, new value props)

These routes usually keep the Stripe plumbing but must be updated because they communicate and enforce the product’s entitlements.

### `/pricing`
**Path:** `project/app/(public)/pricing/*`

- **Now**: tiers describe calculator value (types + calculation limits)
- **Lead gen**: tiers describe lead-gen value (examples)
  - **Quota unit**: submissions/month or leads/month
  - **Entitlements**: #forms, seats, routing rules, integrations, webhooks, export

### `/checkout`
**Path:** `project/app/(customer)/(main)/checkout/*`

- **Now**: subscription purchase framed around calculators
- **Lead gen**: subscription purchase framed around lead-gen quotas + features

### `/payment/*`
**Path:** `project/app/(customer)/(main)/payment/*`

- **Now**: success copy implies “start calculating”
- **Lead gen**: success copy should drive activation
  - “Create your first form”
  - “Install the embed snippet”
  - “Connect your CRM / webhook”

---

## 4) Public marketing route that is calculator-domain specific

### `/features`
**Path:** `project/app/(public)/features/page.tsx`

- **Now**: markets calculator types and calculation platform features
- **Lead gen**: markets lead-gen capabilities
  - Form builder, embeds, conditional logic
  - Spam protection (honeypot, rate limiting, CAPTCHA optional)
  - Routing + assignment
  - Lead scoring + tagging
  - Analytics (conversion rate, sources)
  - Integrations (CRM, email, webhooks)

---

## 5) Admin routes (domain metrics shift)

These pages are “admin-generic” in structure, but **domain-specific in metrics**.

### `/admin/dashboard`, `/admin/subscriptions`, `/admin/customers`
**Path:** `project/app/admin/*`

- **Now**: calculator usage, calculation limits, calculation history, calculator type breakdowns
- **Lead gen**: submission and lead metrics
  - submissions, qualified leads, conversion rate
  - sources/UTM attribution
  - pipeline stage counts
  - per-customer quotas and overages

---

## 6) “Domain glue” endpoints (defines product workflow)

These are the most important to capture because they enforce the domain end-to-end.

### Calculator server actions
**Path:** `project/app/(customer)/(main)/calculator/actions.ts`

- **Now**: perform calculation, track usage, export calculation history
- **Lead gen**: becomes actions like
  - `createForm`, `updateForm`, `publishForm`
  - `submitLead`, `listLeads`, `updateLeadStatus`
  - `exportLeads`

### Calculator “API” (important nuance in THIS codebase)

Although it’s natural to expect `app/api/calculator/*` routes, **this repo currently implements the calculator workflow primarily via server actions + DB services**, not a dedicated `project/app/api/calculator/calculate/route.ts` file.

- **Now (calculator domain)**:
  - Server actions: `project/app/(customer)/(main)/calculator/actions.ts`
  - DB services: `project/shared/services/db/services/calculator-service.ts`
  - Storage: `CalculatorUsage` in Prisma/Postgres

- **Domain swap (example: lead gen)**:
  - You can keep the same “server actions first” approach, OR introduce explicit REST endpoints such as:
    - `POST /api/leads/submit` (public-ish intake; strict validation + anti-spam)
    - `GET /api/customer/leads` (authenticated inbox)
    - `GET /api/admin/analytics/*` (lead-focused analytics)

---

## 7) Quick route mapping cheat sheet

- `/calculator` → `/forms` and/or `/leads` (or `/dashboard` as hub)
- Calculator components (mortgage/loan/…) → form builder + lead views
- “calculations/month” → “submissions/leads per month”
- “calculation history/export” → “submission history/export”
