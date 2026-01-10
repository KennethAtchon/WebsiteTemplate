# CalcPro Domain Architecture

## Overview

**CalcPro-specific** business logic and feature implementations for the financial calculator SaaS application. This documentation focuses on **what makes CalcPro unique** - the subscription tiers, calculator types, pricing model, and business rules.

**What's in Domain:**
- CalcPro's specific subscription tiers (Basic/Pro/Enterprise)
- Calculator types and their tier requirements
- Usage limits and pricing rules
- Admin and customer-facing features

**What's NOT in Domain:**
- Generic infrastructure (see `/core`)
- Firebase/Stripe implementation details (see `/core`)
- Deployment guides (see `/consider`)

---

## Domain Documentation

### 💰 Business Model

**[Business Model](./business-model.md)** - *CalcPro's subscription & payment model*
- Three subscription tiers (Free, Basic, Pro, Enterprise)
- Pricing and feature matrix
- Monthly usage limits (50/500/unlimited calculations)
- Calculator access rules (mortgage=free, loan=basic, investment=pro, retirement=enterprise)
- Payment flows (subscriptions vs one-time orders)
- Order system (one-time purchases)

### 🧮 Core Features

**[Calculator System](./calculator-system.md)** - *Financial calculator implementation*
- Calculator types (mortgage, loan, investment, retirement)
- Calculation algorithms and formulas
- Input validation and result formatting
- Tier-based access control
- Usage tracking integration

**[Account Management](./account-management.md)** - *Customer account features*
- Profile editor (name, email, phone, address)
- Subscription management (upgrade, downgrade, cancel)
- Usage dashboard (current usage vs limits)
- Calculator interface access
- Order history

**[Admin Dashboard](./admin-dashboard.md)** - *Admin management features*
- Metrics dashboard (MRR, ARPU, churn, conversion)
- Customer management (search, edit, view subscriptions)
- Order management (view, update, soft delete)
- Subscription analytics
- User role management

---

## Quick Reference

### File Count: 4 files (down from 11)

**Before consolidation:** 11 files, generic infrastructure mixed with app logic
**After consolidation:** 4 files, focused on CalcPro-specific features

### What Was Consolidated

| Old Files | New File |
|-----------|----------|
| subscription-architecture.md, feature-gating.md, usage-tracking.md, payment-flows.md, order-system.md | business-model.md |

### What Was Removed

Generic infrastructure (moved to core):
- `firebase-integration.md` → See [core/authentication.md](../core/authentication.md)
- `data-models.md` → See [core/database.md](../core/database.md)

---

## CalcPro Business Logic

### Subscription Tiers

```
Free        → Mortgage calculator (unlimited)
Basic $9    → + Loan calculator (50 calculations/month)
Pro $29     → + Investment calculator (500 calculations/month)  
Enterprise $99 → + Retirement calculator (unlimited)
```

### Calculator Access Rules

```typescript
// Single source of truth
CALCULATOR_TIER_REQUIREMENTS = {
  mortgage: null,        // FREE
  loan: 'basic',         // Requires Basic+
  investment: 'pro',     // Requires Pro+
  retirement: 'enterprise', // Requires Enterprise
}
```

### Usage Limits

- **Free:** Unlimited for free calculators (mortgage)
- **Basic:** 50 calculations/month for paid calculators
- **Pro:** 500 calculations/month
- **Enterprise:** Unlimited

Limits reset on the 1st of each month. Hard limit enforced - users blocked at 100%.

### Payment Model

**Subscriptions:**
- Stored in Firestore (Firebase Stripe Extension)
- Recurring monthly/yearly billing
- Automatic role updates via custom claims
- Managed through Stripe Customer Portal

**Orders:**
- Stored in Prisma/PostgreSQL
- One-time payments (no recurrence)
- Manual creation after Stripe payment
- Email confirmation sent

---

## How to Use This Documentation

### For New Engineers

Start with:
1. [Business Model](./business-model.md) - Understand subscription tiers, pricing, usage limits
2. [Calculator System](./calculator-system.md) - Understand calculator types and access rules
3. [Account Management](./account-management.md) - Understand customer features
4. [Admin Dashboard](./admin-dashboard.md) - Understand admin capabilities

### For Specific Features

- **Adding calculator type:** [Calculator System](./calculator-system.md)
- **Changing subscription tiers:** [Business Model](./business-model.md)
- **Modifying usage limits:** [Business Model](./business-model.md)
- **Adding admin feature:** [Admin Dashboard](./admin-dashboard.md)
- **Customer feature:** [Account Management](./account-management.md)

### For Business Logic Questions

- **What calculators does Pro tier get?** → [Business Model](./business-model.md)
- **How are usage limits enforced?** → [Business Model](./business-model.md)
- **How do subscriptions work?** → [Business Model](./business-model.md)
- **What can admins do?** → [Admin Dashboard](./admin-dashboard.md)
- **How does mortgage calculation work?** → [Calculator System](./calculator-system.md)

---

## Related Documentation

- [Core Architecture](../core/) - Generic infrastructure patterns
- [Implementation Plans](../../consider/) - Guides and strategies
- [Project Overview](../../overview.md) - High-level project info

---

*Last Updated: January 2026*
*Consolidation: Reduced from 11 files to 4 CalcPro-specific documents*