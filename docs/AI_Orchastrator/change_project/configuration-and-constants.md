# Configuration & Constants (Domain swap guide — lead gen is only an example)

This is the **deep dive** for Section 6 of `change_project/index.md`.

Goal: list the places where the current product domain is encoded as configuration/constants (calculator types, entitlements, permissions, marketing copy), versus platform configuration that you usually keep.

---

## 1) Domain-specific configuration (calculator today)

### A) Calculator “single source of truth”
- `project/features/calculator/constants/calculator.constants.ts`
  - `CALCULATOR_CONFIG` (mortgage/loan/investment/retirement metadata)
  - tier requirements per calculator
  - labels/descriptions/icons

**Domain swap impact**: this file becomes your new-domain config (or is replaced entirely).
- Lead gen example: `FORMS_CONFIG` / `PIPELINE_CONFIG` / “templates” metadata

### B) Permissions that depend on calculator constants
- `project/shared/utils/permissions/calculator-permissions.ts`
  - `CALCULATOR_TIER_REQUIREMENTS`
  - `hasCalculatorAccess`, `getAccessibleCalculators`

**Domain swap impact**: replace with new-domain permission checks.
- Lead gen example: `canCreateForm`, `canUseRoutingRules`, `hasIntegrationAccess`.

### C) Usage limits encoded in subscription constants
- `project/shared/constants/subscription.constants.ts`
  - `SubscriptionTierFeatures.maxCalculationsPerMonth`
  - `calculationTypes`
  - `exportFormats`

**Domain swap impact**: rename/replace entitlements.
- Lead gen example:
  - `maxSubmissionsPerMonth` or `maxLeadsPerMonth`
  - `maxForms`, `seats`
  - `integrations`, `webhooks`

### D) Copy/UI constants that embed the domain
Common hotspots:
- Navbar link labels include `/calculator`
  - `project/shared/components/layout/navbar.tsx`
- Marketing pages: homepage, features, pricing
  - `project/app/page.tsx`
  - `project/app/(public)/features/page.tsx`
  - `project/app/(public)/pricing/*`

**Domain swap impact**: update routes + i18n keys/copy.

---

## 2) Domain-specific data model constants (Prisma)

- `project/infrastructure/database/prisma/schema.prisma`
  - model `CalculatorUsage`

**Domain swap impact**: replace with new-domain models (see `data-model-changes.md`).

---

## 3) Platform configuration that usually stays (domain-agnostic)

These are typically reusable across domains:

### A) Auth & authorization scaffolding
- Firebase auth integration
- session endpoints (`/api/auth/*`)
- admin protection (`requireAdmin`, `withAdminProtection`)

### B) Stripe + subscription plumbing (domain-neutral)
- checkout session creation
- `stripeRole` custom claim usage
- Firestore subscriptions as source of truth

You keep the flow; you only change **what the tier unlocks**.

### C) Security configuration
- CSRF, CORS, rate limiting, request validation patterns
- public analytics collectors (but be careful if you start storing payloads)

### D) Generic shared UI components
- layout, cards, buttons, tables, etc.

---

## 4) “Domain swap checklist” (where to look first)

If you’re converting the product to *any* new domain (lead gen is an example):

- **Replace** calculator domain config:
  - `features/calculator/constants/calculator.constants.ts`
  - `shared/utils/permissions/calculator-permissions.ts`

- **Rewrite** subscription entitlements:
  - `shared/constants/subscription.constants.ts` (maxCalculationsPerMonth etc.)

- **Update** routes + nav + page copy:
  - navbar links
  - features/pricing/home copy

- **Update** translations/SEO keys (if you use next-intl across pages)
  - anywhere keys include `calculator_…` / `metadata_calculator_…`

- **Only then** refactor deeper logic (hooks, server actions, DB services)

---

## 5) Naming guidance (keep docs reusable)

To keep this repo adaptable, prefer neutral names in new code/docs:
- “domain module” instead of “calculator module”
- “usage units” instead of “calculations”
- “entitlements” instead of “calculator types”

When you need a concrete example, use lead gen as *one* example, not the only target.
