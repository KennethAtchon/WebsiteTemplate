# Domain Architecture Documentation

This folder contains **project-specific architectural documentation** for the CalcPro financial calculator SaaS application. These documents describe the unique business logic, features, and domain-specific implementations.

## Contents

### Domain Features
- [Calculator System](./calculator-system.md) - Financial calculator implementation (includes calculation algorithms and types)

### Subscription Business Model
- [Subscription Architecture](./subscription-architecture.md) - Subscription tier system
- [Feature Gating](./feature-gating.md) - Tier-based feature access
- [Usage Tracking](./usage-tracking.md) - Usage limits and monitoring

### Marketing / Public UX Notes
- **Pricing page personalization**: `/pricing` is a public (server-rendered) page, so it may not receive auth headers on navigation. Personalization (e.g., greying out the current plan and showing Upgrade/Downgrade CTAs) is implemented by fetching the current subscription client-side from `/api/subscriptions/current` via `authenticatedFetchJson` after Firebase Auth is ready.

### Order Management
- [Order System](./order-system.md) - One-time purchase management (includes order creation and tracking)

### Payment Integration
- [Payment Flows](./payment-flows.md) - Subscription and order payment flows (includes Stripe integration details)

### Firebase Integration
- [Firebase Integration](./firebase-integration.md) - Firebase Auth and Firestore (includes Stripe Extension and custom claims)

### User Features
- [Account Management](./account-management.md) - User account features (includes profile editing and usage dashboard)

### Admin Features
- [Admin Dashboard](./admin-dashboard.md) - Admin panel features (includes customer management and analytics)

### Data Models
- [Data Models](./data-models.md) - Complete data structure documentation (includes User, Order, Subscription, and Calculator Usage models)

---

## Context

These documents are specific to the **CalcPro financial calculator SaaS application** and describe:
- Business logic unique to this project
- Domain-specific features and workflows
- Integration details for this application's tech stack
- Custom implementations for this use case

For general architectural patterns that could apply to other projects, see the [Core Architecture](../core/) documentation.

