# Data Model Changes (Calculator SaaS → Lead Gen SaaS)

This is the **deep dive** for Section 4 of `change_project/index.md`.

The current Prisma/Postgres domain model is centered around **calculator usage**:
- `User`
- `Order`
- `ContactMessage`
- `CalculatorUsage`

Lead gen replaces `CalculatorUsage` with **Forms + Submissions/Leads + (optional) events/analytics**.

---

## 1) Current state (what exists today)

### Prisma models (Postgres)
From `project/infrastructure/database/prisma/schema.prisma`:
- **`User`**: profile + admin role + references
- **`Order`**: one-time purchases only
- **`ContactMessage`**: contact form submissions
- **`CalculatorUsage`**: stores calculation type + inputs + results + timing + timestamps

**Key observation:** there are **no existing** Prisma models named `Lead`, `Form`, or `Submission` today.

---

## 2) Target model set for a Lead Gen SaaS

There are two common shapes. Pick one and stick to it.

### Option A (recommended): Submission-first model (simpler)
Treat “a lead” as a submission. Later you can add a normalized Lead table if needed.

**Core tables:**
- **`Form`**
  - belongs to a customer (owner user)
  - stores schema/config (JSON)
  - status: draft/published
  - publish settings: allowed origins, slug, etc.

- **`FormSubmission`**
  - references `Form`
  - stores payload (JSON) + metadata (ip, user agent, referrer, utm)
  - status pipeline fields (new/qualified/disqualified/contacted/won/lost)
  - optional assignment (assignee user id) if you support teams

**Optional tables (add only if needed):**
- **`SubmissionEvent`** (timeline/history of status changes)
- **`SpamDecision`** (if you do scoring/anti-spam)

Why it fits this repo well:
- It mirrors the current “append-only event record” style of `CalculatorUsage`.
- It makes quotas easy: **submissions/month**.

### Option B: Normalized Lead model (more complex)
Use `Submission` as raw intake, but also maintain a `Lead` record that can merge multiple submissions.

**Core tables:**
- `Form`
- `Submission`
- `Lead`

This is better if:
- you need deduplication across forms
- you want a canonical “Lead” with a stable lifecycle and multiple touchpoints

---

## 3) What to do with existing models

### Keep: `User`
- Still the anchor entity for authentication, ownership, admin views.

### Keep: `Order`
- Still useful if you sell one-time add-ons (lead packs, concierge setup, etc.).

### Keep (but reconsider product semantics): `ContactMessage`
You have two choices:
- **Keep ContactMessage as “site contact us” only** (recommended)
- Or **fold it into lead submissions** by treating `/contact` as just another `Form`

### Replace: `CalculatorUsage`
This becomes lead-gen intake/usage.

Two migration strategies:
- **Strategy 1 (clean break):** add new lead-gen tables; keep `CalculatorUsage` temporarily; stop writing to it; later delete.
- **Strategy 2 (rename):** rename `calculator_usage` table and columns → risky/annoying because semantics differ (input/results ≠ submission payload).

Recommended: **Strategy 1 (clean break)**.

---

## 4) Quotas / “usage tracking” mapping

Current quota unit: **calculations/month**.

Lead gen quota units (choose one):
- **submissions/month** (simplest)
- **qualified leads/month** (harder; depends on your scoring rules)

Mapping:
- `CalculatorUsage.createdAt` monthly counting → `FormSubmission.createdAt` monthly counting
- “free calculator” concept disappears; instead you might have:
  - free plan allows N submissions/month
  - paid plans raise limits and unlock integrations/routing

---

## 5) Analytics data model (important: you already have analytics endpoints)

You already have public analytics endpoints like:
- `POST /api/analytics/form-progress`
- `POST /api/analytics/form-completion`

Right now they log payloads (no DB writes). For a real lead-gen product, you’ll probably want persisted analytics.

Two options:
- **Persist raw analytics events** (append-only) in a table like `AnalyticsEvent`.
- **Compute analytics from submissions** (often enough at first): conversion = submissions / visits (but you’ll need visit tracking somewhere).

Security note: analytics endpoints are public and skip CSRF in some cases; storing payloads means you must be strict about:
- PII handling
- origin validation
- rate limiting
- payload size limits

---

## 6) Suggested Prisma model sketch (high-level)

Not code (just shape):
- `Form`: ownerId, name, slug, status, schemaJson, settingsJson, createdAt, updatedAt
- `FormSubmission`: formId, payloadJson, metadataJson, status, createdAt, updatedAt

If you need teams:
- `Workspace`, `WorkspaceMember`, `Form.workspaceId`, assignments, etc.

---

## 7) Migration plan (practical)

- Add new Prisma models (`Form`, `FormSubmission`) and migrate
- Build minimal UI:
  - `/forms` create/publish
  - `/leads` list submissions
- Swap quota enforcement:
  - from counting `CalculatorUsage` → counting `FormSubmission`
- Only after the app is stable:
  - remove calculator-only tables/features
  - drop `CalculatorUsage`
