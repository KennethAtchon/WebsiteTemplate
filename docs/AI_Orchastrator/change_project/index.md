This will be a folder on how to make sweeping changes to the entire project.

## 1. UI Hierarchy Analysis ✅

**File:** [ui-hierarchy-analysis.md](./ui-hierarchy-analysis.md)

Complete analysis of all UI routes and components, identifying what needs to change when converting from a Calculator SaaS to a **new domain** (lead gen is just an example).

**Summary:**
- 🔴 **8 Major Changes** - Calculator-specific routes/components that need deletion/replacement
- 🟡 **11 Moderate Changes** - Components with calculator references needing content updates
- 🟢 **7 Minor Changes** - Components needing copy/text updates
- ⚪ **5 No Changes** - Generic/reusable components

**Key Findings:**
- `/calculator` route and all calculator components need complete replacement
- Calculator feature module (`features/calculator/`) needs to be replaced with lead gen module
- Usage tracking needs to change from "calculations" to "leads"
- Marketing pages (home, features, pricing) need content updates
- Admin analytics need to track lead metrics instead of calculator usage

---

## 2. Specific Business Routes

**File:** [specific-business-routes.md](./specific-business-routes.md)

Overview of the **calculator-domain-specific routes** (UI + actions + APIs), and how to map/replace them when converting to a **new domain** (lead gen is just an example).

**At a glance:**
- The current “core product” route is **`/calculator`** → becomes **`/forms`** and/or **`/leads`** (or `/dashboard`).
- Calculator “usage limits” become **lead/submission limits**.
- Admin analytics shift from **calculations** → **leads, conversion, sources, pipeline**.

---

## 3. Corresponding Documentation to Update

**File:** [documentation-to-update.md](./documentation-to-update.md)

Checklist of all `docs/AI_Orchastrator/*` pages that currently reference **CalcPro / calculators / calculations / usage limits**, and what to do when converting to a **new domain** (lead gen is just an example).

---

## 4. Data Model Changes

**File:** [data-model-changes.md](./data-model-changes.md)

What tables/models need to change when converting from **calculator usage** to a **new domain** (lead gen is just an example), including recommended Prisma model set, migration strategy, and how quotas/analytics map.

---

## 5. API Changes

**File:** [api-changes.md](./api-changes.md)

Inventory of **calculator-domain APIs** vs **reusable platform APIs**, and a mapping pattern for swapping the domain (lead gen is just an example) without breaking auth/subscriptions/admin/security.

---

## 6. Configuration & Constants

**File:** [configuration-and-constants.md](./configuration-and-constants.md)

List of code/config that is **domain-specific** today (calculator types, usage limits, permissions, pricing copy) vs **domain-agnostic** (auth, Stripe plumbing, security middleware), with guidance for adapting to a new domain (lead gen is just an example).
\
---
\
## 7. Execution Checklist (make it seamless)
\
**File:** [execution-checklist.md](./execution-checklist.md)
\
One-page runbook for another AI: required decisions, recommended migration order (keep builds passing), and a validation/test plan.