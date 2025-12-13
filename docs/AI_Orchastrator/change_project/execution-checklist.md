# Execution Checklist (Domain swap runbook — lead gen is only an example)

This is the **deep dive** for Section 7 of `change_project/index.md`.

Use this as the “do not guess” checklist so an AI can execute a domain swap with minimal churn while keeping the app working end-to-end.

---

## 1) Decision record (must be filled before coding)

### A) New product domain (one sentence)
- **Replace “financial calculators” with:** `<your domain>`

### B) New core route (choose ONE)
The current core product route is `/calculator`. Decide what it becomes:
- Option 1: `/dashboard`
- Option 2: `/forms`
- Option 3: `/leads`
- Option 4: `<other>`

### C) Quota unit (choose ONE)
The current quota unit is “calculations/month”. Decide the new unit:
- Option 1: `events/month` (generic)
- Option 2: `submissions/month` (lead gen example)
- Option 3: `<other>`

### D) Keep or delete legacy calculator features?
- Option 1: **Hard delete** (remove UI + actions + DB table)
- Option 2: **Deprecate** (keep code behind flags / hidden routes temporarily)

---

## 2) Migration order (keeps builds passing)

### Phase 0 — Inventory + baseline
- Confirm what is truly implemented via server actions vs API routes.
- Confirm Prisma models used by the domain (currently includes `CalculatorUsage`).

### Phase 1 — Rebrand + navigation safety
Goal: the site can still run while you swap the domain.
- Update navbar routes/labels (remove `/calculator` link if the new core route differs)
- Update public marketing copy (home/features/pricing) *without* breaking imports
- Keep auth + checkout working

### Phase 2 — New domain “vertical slice” (minimal working product)
Goal: ship one end-to-end path for the new domain.
- Add new domain models (Prisma) using **clean-break** strategy (don’t rename `CalculatorUsage`)
- Add new domain server actions (mirror `calculator/actions.ts` structure)
- Add minimal UI route for the new core path (list + detail)

### Phase 3 — Swap quotas + entitlements
Goal: subscription tiers enforce new-domain limits.
- Update `shared/constants/subscription.constants.ts` entitlements
  - replace `maxCalculationsPerMonth` etc.
- Replace usage counting logic (CalculatorUsage count → new domain model count)
- Update UI usage meters and upgrade prompts

### Phase 4 — Remove calculator domain
Goal: no dead code and no confusing docs.
- Remove calculator UI routes/components
- Remove calculator server actions and DB services
- Remove calculator-specific constants/permissions
- Remove `CalculatorUsage` model only after everything uses the new domain model

---

## 3) Validation / test plan (what “seamless” means)

### A) Public UX
- `/` loads and matches new domain messaging
- `/pricing`, `/features`, `/faq`, `/contact` load without broken links

### B) Auth
- Sign-up and sign-in still work
- Navbar changes based on auth state still work

### C) Subscriptions / checkout
- `/checkout` creates a Stripe session
- `/payment/success` shows correct post-purchase next steps for the new domain
- Tier gating still works (FeatureGate / UpgradePrompt)

### D) New core product flow (must exist)
- New core route loads (e.g. `/dashboard` or `/forms` or `/leads`)
- User can create/submit/do the primary domain action
- Usage/quota updates as expected

### E) Admin
- Admin login/verify works
- Admin dashboard loads
- Admin subscription analytics loads (MRR/ARR should still be valid)

### F) Data
- Prisma migrations apply cleanly
- No code path still assumes `CalculatorUsage` for quotas

---

## 4) “Don’t break” invariants (platform constraints)

- Keep Firestore as the source of truth for subscriptions (Firebase Stripe Extension)
- Keep one-time orders in Prisma (`Order`)
- Keep rate limiting + CSRF patterns intact (be extra careful with any public intake endpoints)
- Keep PII handling discipline if you start persisting analytics payloads
