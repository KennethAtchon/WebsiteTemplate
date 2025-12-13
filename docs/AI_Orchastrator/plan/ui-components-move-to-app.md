# UI Components: Move non-shared UI into `app/**/components/`

**Status:** Planned (approved direction)  
**Owner:** Team  
**Last updated:** 2025-12

## Goal

Make UI easier to debug by **co-locating UI with the route that renders it**.

### Decision

- **Keep** truly reusable UI in `project/shared/components/**`
- **Move** all other UI components (currently in `project/features/**/components/**`) into `project/app/**/components/**`
- **Keep** `actions.ts` co-located in the route folder (server actions for Next.js)
- **Keep** domain logic in `project/features/**` (hooks, services, types, constants, data)

This intentionally shifts the project from **feature-first UI** to **route-first UI** while keeping business logic modular.

---

## Rules (new conventions)

### 1) What lives in `project/app/**`

- **Route/framework files only** at the route folder root:
  - `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
  - `route.ts` for API handlers
  - `sitemap.ts`, `robots.ts`, `manifest.ts`, `apple-icon.tsx`
  - **`actions.ts` stays here** (server actions), at the route folder root
- **All other UI** goes under **`components/`**

### 2) What lives in `project/shared/**`

- `shared/components/**` remains the **only** place for truly reusable UI primitives and shared layouts.
- `shared/services/**`, `shared/utils/**`, etc. remain the shared platform layer.

### 3) What remains in `project/features/**`

- `features/**/hooks/**`
- `features/**/services/**`
- `features/**/types/**`
- `features/**/constants/**`
- `features/**/data/**`

After this migration, **`features/**/components/**` should be empty or deleted**.

### 4) Import rules (to prevent circular dependencies)

- **Allowed**
  - `app/**` → `shared/**`
  - `app/**` → `features/**` (hooks/services/types/data only)
  - `shared/**` → `shared/**`
  - `features/**` → `shared/**`
- **Not allowed**
  - `features/**` → `app/**`
  - `shared/**` → `app/**`

### 5) Server Actions rule

- `app/**/actions.ts` must begin with **`"use server"`**
- Server actions may import server-only modules (DB, Firebase admin, `next/cache`, etc.)
- Client components must import server actions **only** via the action function reference (standard Next.js pattern).

---

## Inventory (repo research)

### A) UI-ish files currently inside `project/app/**` (move into local `components/`)

These are not route files and should live under route `components/`:

- `app/(customer)/(main)/account/account-interactive.tsx`
- `app/(customer)/(main)/account/account-data-loader.tsx`
- `app/(customer)/(main)/calculator/calculator-interactive.tsx`
- `app/(customer)/(main)/checkout/checkout-interactive.tsx`
- `app/(customer)/(main)/payment/success/payment-success-interactive.tsx`
- `app/(public)/pricing/pricing-interactive.tsx`
- `app/admin/contactmessages/contact-messages-interactive.tsx`
- `app/admin/settings/settings-interactive.tsx`
- `app/admin/developer/developer-interactive.tsx`

### B) UI components currently in `project/features/**/components/**` (move into `project/app/**/components/**`)

Below is a proposed mapping to route-first folders. If a component is used by multiple routes within the same area, place it under a **route-group shared folder**:

- **Customer group shared**: `app/(customer)/(main)/_components/**`
- **Admin group shared**: `app/admin/_components/**`
- **App global shared (but not “shared/components”)**: `app/_components/**` (rare; use only when used by both admin and customer)

#### Account (customer)

Move from `features/account/components/`:

- `calculator-interface.tsx` → `app/(customer)/(main)/account/components/calculator-interface.tsx`
- `profile-editor.tsx` → `app/(customer)/(main)/account/components/profile-editor.tsx`
- `subscription-management.tsx` → `app/(customer)/(main)/account/components/subscription-management.tsx`
- `usage-dashboard.tsx` → `app/(customer)/(main)/account/components/usage-dashboard.tsx`
- `orders-view.tsx` (used by `/account` + `/orders`) → `app/(customer)/(main)/_components/orders/orders-view.tsx`
- `order-detail-modal.tsx` (currently appears unused) → either:
  - delete if truly unused, or
  - `app/(customer)/(main)/orders/components/order-detail-modal.tsx` (if it becomes part of orders UX)

#### Admin

Move from `features/admin/components/`:

- Dashboard:
  - `dashboard/dashboard-layout.tsx` (used by `app/admin/layout.tsx`) → `app/admin/_components/dashboard/dashboard-layout.tsx`
  - `dashboard/dashboard-view.tsx` (used by `app/admin/dashboard/page.tsx`) → `app/admin/dashboard/components/dashboard-view.tsx`
  - `dashboard/help-modal.tsx` → `app/admin/_components/dashboard/help-modal.tsx`
- Customers:
  - `customers/customers-view.tsx` → `app/admin/customers/components/customers-view.tsx`
  - `customers/customers-list.tsx` → `app/admin/customers/components/customers-list.tsx`
  - `customers/edit-customer-modal.tsx` → `app/admin/customers/components/edit-customer-modal.tsx`
- Orders:
  - `orders/orders-view.tsx` → `app/admin/orders/components/orders-view.tsx`
  - `orders/orders-list.tsx` → `app/admin/orders/components/orders-list.tsx`
  - `orders/order-form.tsx` → `app/admin/orders/components/order-form.tsx`
  - `orders/recent-orders-list.tsx` (dashboard dependency) → `app/admin/_components/orders/recent-orders-list.tsx`
  - `orders/helper/order-products-button.tsx` → `app/admin/orders/components/helper/order-products-button.tsx`
  - `orders/helper/order-products-modal.tsx` → `app/admin/orders/components/helper/order-products-modal.tsx`
- Subscriptions:
  - `subscriptions/subscriptions-view.tsx` → `app/admin/subscriptions/components/subscriptions-view.tsx`
  - `subscriptions/subscriptions-list.tsx` → `app/admin/subscriptions/components/subscriptions-list.tsx`
  - `subscriptions/subscription-analytics.tsx` → `app/admin/subscriptions/components/subscription-analytics.tsx`

#### Auth (used by multiple route groups)

Move from `features/auth/components/`:

- `auth-guard.tsx` (used in customer main layout + admin layout) → `app/_components/auth/auth-guard.tsx`
- `user-button.tsx` (used by navbar + admin dashboard layout) → `app/_components/auth/user-button.tsx`

> Note: after moving, update imports in:
> - `app/(customer)/(main)/layout.tsx`
> - `app/admin/layout.tsx`
> - `shared/components/layout/navbar.tsx`
> - `app/admin/_components/dashboard/dashboard-layout.tsx` (once moved)

#### Calculator (customer)

Move from `features/calculator/components/`:

- `calculator-component-map.tsx` → `app/(customer)/(main)/_components/calculator/calculator-component-map.tsx`
- `calculator-input.tsx` → `app/(customer)/(main)/_components/calculator/calculator-input.tsx`
- `mortgage-calculator.tsx` → `app/(customer)/(main)/_components/calculator/mortgage-calculator.tsx`
- `loan-calculator.tsx` → `app/(customer)/(main)/_components/calculator/loan-calculator.tsx`
- `investment-calculator.tsx` → `app/(customer)/(main)/_components/calculator/investment-calculator.tsx`
- `retirement-calculator.tsx` → `app/(customer)/(main)/_components/calculator/retirement-calculator.tsx`

#### Subscriptions (customer)

Move from `features/subscriptions/components/`:

- `feature-gate.tsx` (used by calculator flows) → `app/(customer)/(main)/_components/subscriptions/feature-gate.tsx`
- `upgrade-prompt.tsx` → `app/(customer)/(main)/_components/subscriptions/upgrade-prompt.tsx`
- `manage-subscription-button.tsx` → `app/(customer)/(main)/account/components/manage-subscription-button.tsx` (or `.../_components/subscriptions/` if used elsewhere later)

#### Payments (customer)

Move from `features/payments/components/`:

- Checkout:
  - `checkout/subscription-checkout.tsx` → `app/(customer)/(main)/checkout/components/subscription-checkout.tsx`
  - `checkout/order-checkout.tsx` → `app/(customer)/(main)/checkout/components/order-checkout.tsx`
- Success:
  - `success/order-creator.tsx` → `app/(customer)/(main)/payment/success/components/order-creator.tsx`
  - `success/order-success.tsx` → `app/(customer)/(main)/payment/success/components/order-success.tsx`
  - `success/subscription-success.tsx` → `app/(customer)/(main)/payment/success/components/subscription-success.tsx`
  - `success/order-confirmation.tsx` → `app/(customer)/(main)/payment/success/components/order-confirmation.tsx`
- Other:
  - `stripe-payment-fallback.tsx` (currently appears unused) → either delete if unused, or place in `app/(customer)/(main)/payment/components/stripe-payment-fallback.tsx`

#### Contact (public)

Move from `features/contact/components/`:

- `contact-page-client.tsx` → `app/(public)/contact/components/contact-page-client.tsx`
- `contact-form.tsx` → `app/(public)/contact/components/contact-form.tsx`
- `contact-info.tsx` → `app/(public)/contact/components/contact-info.tsx`
- `thank-you-dialog.tsx` → `app/(public)/contact/components/thank-you-dialog.tsx`

#### FAQ (public)

Move from `features/faq/components/`:

- `faq-page-client.tsx` → `app/(public)/faq/components/faq-page-client.tsx`
- `faq-hero.tsx` → `app/(public)/faq/components/faq-hero.tsx`
- `faq-categories.tsx` → `app/(public)/faq/components/faq-categories.tsx`
- `faq-search.tsx` → `app/(public)/faq/components/faq-search.tsx`
- `faq-accordion.tsx` → `app/(public)/faq/components/faq-accordion.tsx`

> FAQ data (`features/faq/data/faq-data.ts`) is not UI; keep it as-is or move to `app/(public)/faq/data/` if you want full route co-location.

---

## Migration checklist (clean refactor)

### Phase 0 — Safety rails

- [ ] Confirm scope: **Only UI moves**; hooks/services/types stay in `features/`
- [ ] Confirm convention: **`actions.ts` stays in route folder**
- [ ] Confirm whether we will introduce route-group shared folders:
  - [ ] `app/(customer)/(main)/_components/`
  - [ ] `app/admin/_components/`
  - [ ] `app/_components/` (only if needed)

### Phase 1 — Create target folders

- [ ] Create `components/` folders per route (and `_components/` where needed)
- [ ] Do **not** move files yet

### Phase 2 — Migrate one surface at a time

Recommended order (lowest risk → higher):

1. [ ] Public pages (`/contact`, `/faq`, `/pricing`)
2. [ ] Customer pages (`/account`, `/orders`, `/calculator`, `/checkout`, `/payment/*`)
3. [ ] Admin pages (`/admin/*`)
4. [ ] Cross-area auth components (`AuthGuard`, `UserButton`)

For each surface:
- [ ] Move the component files to their new `app/**/components/**` destination
- [ ] Update imports in:
  - [ ] affected `page.tsx` / `layout.tsx`
  - [ ] affected sibling components
  - [ ] `shared/components/**` (e.g., navbar)
- [ ] Fix any broken relative imports (prefer `@/` aliases)
- [ ] Verify `"use client"` directives remain correct

### Phase 3 — Kill `features/**/components/**` (after last consumer is updated)

- [ ] Confirm no `project/app/**` imports from `features/**/components/**`
- [ ] Confirm no `project/shared/**` imports from `features/**/components/**`
- [ ] Delete emptied component folders under `features/`

### Phase 4 — Validation gates (must pass)

Run after each phase (and at the end):

- [ ] `pnpm lint`
- [ ] `pnpm format:check`
- [ ] `pnpm tsc --noEmit`
- [ ] `pnpm build:all`

### Phase 5 — Documentation updates

- [ ] Update this doc if mappings change during refactor
- [ ] Update any older architecture docs that still claim “feature components live in `features/**/components`”

---

## Notes / known follow-ups

- Some components appear currently unused (`OrderDetailModal`, `StripePaymentFallback`). Confirm usage before moving; consider deleting dead UI during the migration to reduce noise.
- This migration intentionally conflicts with older “feature-first UI” documentation; treat this as the new source of truth going forward.


