# Corresponding Documentation to Update (Calculator SaaS → Lead Gen SaaS)

This is the **deep dive** for Section 3 of `change_project/index.md`.

Goal: identify every doc under `docs/AI_Orchastrator/` that encodes **calculator-specific domain assumptions** (CalcPro, calculations, calculator usage limits, calculator types), and state whether it should be **replaced** (new lead-gen domain) or **edited** (keep architecture, change examples/terminology).

---

## A) High-impact docs to update first (project identity + domain)

### 1) `docs/AI_Orchastrator/overview.md` — **REPLACE / rewrite**
- **Why**: it defines the project as “professional financial calculators” and enumerates calculator features and calculator APIs.
- **Lead gen replacement direction**:
  - Update product description: “lead capture + lead management + analytics”
  - Replace “Calculator Engine” section with “Lead Gen Engine” (forms + submissions + routing + analytics)
  - Replace “Calculator APIs” list with lead-gen endpoints
  - Update “Database Architecture” section to remove/replace `CalculatorUsage` references

### 2) `docs/AI_Orchastrator/architecture/domain/README.md` — **EDIT**
- **Why**: index of domain docs; currently points to calculator system.
- **Lead gen update**:
  - Replace “Calculator System” bullet with lead-gen equivalents (Forms, Leads, Routing, Analytics)
  - Update descriptions to remove “financial calculator SaaS” phrasing

---

## B) Domain architecture docs (calculator-specific) — replace with lead-gen equivalents

These are the most “domain-locked” docs.

### 1) `docs/AI_Orchastrator/architecture/domain/calculator-system.md` — **REPLACE**
- **Why**: entire doc is the calculator system.
- **Replace with** (suggested): `leadgen-system.md` (new doc) or repurpose this file into a lead-gen system doc.
- **Lead gen topics to cover**:
  - Form definitions (schema), publishing, embeds
  - Submission ingestion (anti-spam, validation)
  - Lead enrichment/scoring (optional)
  - Routing/assignment, pipeline stages
  - Export + integrations (webhooks/CRM)

### 2) `docs/AI_Orchastrator/architecture/domain/usage-tracking.md` — **REPLACE**
- **Why**: defines usage as “calculations/month” with `CalculatorUsage` model.
- **Replace with**: lead usage tracking (e.g., submissions/leads/month)
- **Lead gen topics**:
  - Quota unit: submissions or leads
  - What counts (test submissions? spam blocked?)
  - Reset periods and reporting

### 3) `docs/AI_Orchastrator/architecture/domain/data-models.md` — **EDIT (likely significant)**
- **Why**: explicitly models `CalculatorUsage` and references calculations.
- **Lead gen update**:
  - Replace `CalculatorUsage` with lead-gen data models (common set):
    - `Form` (definition)
    - `FormField` (optional normalized)
    - `Submission` (raw submission)
    - `Lead` (normalized entity; optional if you treat submission==lead)
    - `LeadEvent` / `LeadStatusHistory` (optional)
  - Update ERD + example queries

### 4) `docs/AI_Orchastrator/architecture/domain/subscription-architecture.md` — **EDIT (domain entitlements)**
- **Why**: tier features are described as `maxCalculationsPerMonth`, `calculationTypes`, export formats.
- **Lead gen update**:
  - Rename entitlements to lead-gen units:
    - `maxSubmissionsPerMonth` or `maxLeadsPerMonth`
    - `maxForms`, `seats`, `integrations/webhooks`
  - Update tier comparison table (remove mortgage/loan/investment/retirement)

### 5) `docs/AI_Orchastrator/architecture/domain/account-management.md` — **EDIT**
- **Why**: account features include calculator access + usage dashboard.
- **Lead gen update**:
  - Replace “Calculator Interface” section with Forms/Leads overview
  - Replace “Usage Dashboard” section with Lead analytics

### 6) `docs/AI_Orchastrator/architecture/domain/feature-gating.md` — **EDIT**
- **Why**: examples often gate calculator types / calculator entitlements.
- **Lead gen update**:
  - Reframe examples around gating lead-gen features (routing rules, integrations, quotas)

---

## C) Domain docs that are mostly reusable (keep, but audit wording)

These likely remain valid as-is, but do a pass to remove CalcPro/calculator phrasing where it appears.

### 1) `docs/AI_Orchastrator/architecture/domain/payment-flows.md` — **AUDIT**
- **Keep**: Stripe + subscription/order flows
- **Update**: any copy that says “calculations”, “calculator tiers”, etc.

### 2) `docs/AI_Orchastrator/architecture/domain/order-system.md` — **AUDIT**
- **Keep** if you still sell one-time products (lead packs, add-ons)
- **Update** product language if calculator-specific

### 3) `docs/AI_Orchastrator/architecture/domain/admin-dashboard.md` — **AUDIT / EDIT**
- **Update** analytics language from calculations → leads/submissions/conversion

### 4) `docs/AI_Orchastrator/architecture/domain/firebase-integration.md` — **AUDIT**
- Mostly tech integration; only update product-specific references

---

## D) Navigation/index docs (tables of contents, structure) — update links + naming

### 1) `docs/AI_Orchastrator/index.md` — **EDIT**
- Ensure the hub doesn’t describe CalcPro/calculators as the product identity.

### 2) `docs/AI_Orchastrator/architecture/README.md` and `docs/AI_Orchastrator/STRUCTURE.md` — **EDIT (light)**
- Update “Domain (CalcPro-specific)” wording if the product name/domain changes.
- Update domain section names (Calculator System → Lead Gen System).

### 3) `docs/AI_Orchastrator/architecture-guide.md` — **AUDIT**
- Usually generic; update only if it references calculator-specific examples.

---

## E) Known doc hygiene issues to fix during conversion

### Broken/legacy links inside docs
`docs/AI_Orchastrator/overview.md` references these docs which do **not** exist in `architecture/domain/`:
- `landing-page.md`
- `pricing-page.md`
- `faq-system.md`
- `contact-system.md`
- `calculator-service.md`
- `calculator-types.md`

**During lead-gen conversion**, decide whether to:
- **Create new docs** for the new product domain (recommended), OR
- **Remove the links** and keep documentation lean.

---

## Quick checklist (what to change first)

- **Replace**: `architecture/domain/calculator-system.md`
- **Replace**: `architecture/domain/usage-tracking.md`
- **Edit heavily**: `architecture/domain/data-models.md`
- **Edit heavily**: `architecture/domain/subscription-architecture.md`
- **Edit**: `architecture/domain/account-management.md`
- **Rewrite**: `overview.md`
- **Edit**: `architecture/domain/README.md` + `AI_Orchastrator/index.md`
