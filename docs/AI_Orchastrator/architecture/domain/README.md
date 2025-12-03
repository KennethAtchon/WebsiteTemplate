# Domain Architecture Documentation

This folder contains **project-specific architectural documentation** for the CalcPro financial calculator SaaS application. These documents describe the unique business logic, features, and domain-specific implementations.

## Contents

### Domain Features
- [Calculator System](./calculator-system.md) - Financial calculator implementation
- [Calculator Service](./calculator-service.md) - Calculation algorithms and logic
- [Calculator Types](./calculator-types.md) - Mortgage, loan, investment, retirement calculators

### Subscription Business Model
- [Subscription Architecture](./subscription-architecture.md) - Subscription tier system
- [Subscription vs Orders](./subscriptions-vs-orders.md) - Critical separation of concerns
- [Feature Gating](./feature-gating.md) - Tier-based feature access
- [Usage Tracking](./usage-tracking.md) - Usage limits and monitoring

### Order Management
- [Order System](./order-system.md) - One-time purchase management
- [Order Processing](./order-processing.md) - Order creation and tracking

### Payment Integration
- [Stripe Integration](./stripe-integration.md) - Stripe payment processing
- [Payment Flows](./payment-flows.md) - Subscription and order payment flows
- [Checkout Implementation](./checkout-implementation.md) - Checkout pages

### Firebase Integration
- [Firebase Integration](./firebase-integration.md) - Firebase Auth and Firestore
- [Firebase Stripe Extension](./firebase-stripe-extension.md) - Automated subscription sync
- [Custom Claims](./custom-claims.md) - Subscription tier claims

### User Features
- [Account Management](./account-management.md) - User account features
- [Profile Management](./profile-management.md) - User profile editing
- [Usage Dashboard](./usage-dashboard.md) - User usage statistics

### Admin Features
- [Admin Dashboard](./admin-dashboard.md) - Admin panel features
- [Customer Management](./customer-management.md) - Admin customer operations
- [Subscription Analytics](./subscription-analytics.md) - Subscription metrics
- [Order Analytics](./order-analytics.md) - Order reporting

### Public Features
- [Landing Page](./landing-page.md) - Marketing homepage
- [Pricing Page](./pricing-page.md) - Subscription pricing
- [FAQ System](./faq-system.md) - FAQ implementation
- [Contact System](./contact-system.md) - Contact form

### Data Models
- [User Model](./user-model.md) - User data structure
- [Order Model](./order-model.md) - Order data structure
- [Subscription Model](./subscription-model.md) - Subscription data structure
- [Calculator Usage Model](./calculator-usage-model.md) - Usage tracking data

---

## Context

These documents are specific to the **CalcPro financial calculator SaaS application** and describe:
- Business logic unique to this project
- Domain-specific features and workflows
- Integration details for this application's tech stack
- Custom implementations for this use case

For general architectural patterns that could apply to other projects, see the [Core Architecture](../core/) documentation.

