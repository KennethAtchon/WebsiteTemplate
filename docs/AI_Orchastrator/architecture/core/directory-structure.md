# Directory Structure - Core Architecture

## Overview

Detailed explanation of the CalcPro project directory structure, organized using feature-based architecture with clear separation between app routing, feature modules, shared code, and infrastructure.

See [Code Organization](./code-organization.md) for organizational patterns and principles.

---

## Table of Contents

1. [Root Structure](#root-structure)
2. [App Directory (Next.js Routes)](#app-directory-nextjs-routes)
3. [Features Directory (Modular)](#features-directory-modular)
4. [Shared Directory (Reusable)](#shared-directory-reusable)
5. [Infrastructure Directory](#infrastructure-directory)
6. [Configuration Files](#configuration-files)

---

## Root Structure

```
project/
├── app/                  # Next.js 15 App Router (routes & layouts)
├── features/             # Feature modules (auth, calculator, payments, etc.)
├── shared/               # Shared/reusable code (components, utils, services)
├── infrastructure/       # Infrastructure code (database, external services)
├── public/               # Static assets (images, fonts, icons)
├── __tests__/           # Tests (unit, integration, e2e)
├── docs/                 # Documentation
├── .env.example          # Example environment variables
├── .gitignore            # Git ignore rules
├── next.config.ts        # Next.js configuration
├── tsconfig.json         # TypeScript configuration
├── tailwind.config.ts    # Tailwind CSS configuration
├── package.json          # Dependencies and scripts
└── README.md             # Project overview
```

---

## App Directory (Next.js Routes)

### Route Groups & Layouts

```
app/
├── (public)/            # Public routes (no auth required)
│   ├── page.tsx         # Landing page (/)
│   ├── features/
│   │   └── page.tsx     # /features
│   ├── pricing/
│   │   └── page.tsx     # /pricing
│   ├── contact/
│   │   └── page.tsx     # /contact
│   └── faq/
│       └── page.tsx     # /faq
│
├── (customer)/          # Customer routes (auth required)
│   ├── layout.tsx       # AuthGuard wrapper
│   └── (main)/
│       ├── account/
│       │   └── page.tsx # /account
│       ├── calculator/
│       │   └── page.tsx # /calculator
│       ├── checkout/
│       │   └── page.tsx # /checkout
│       └── payment/
│           ├── checkout/
│           │   └── page.tsx # /payment/checkout
│           └── success/
│               └── page.tsx # /payment/success
│
├── admin/               # Admin routes (admin role required)
│   ├── layout.tsx       # Admin layout with sidebar
│   ├── dashboard/
│   │   └── page.tsx     # /admin/dashboard
│   ├── customers/
│   │   └── page.tsx     # /admin/customers
│   ├── orders/
│   │   └── page.tsx     # /admin/orders
│   └── subscriptions/
│       └── page.tsx     # /admin/subscriptions
│
├── api/                 # API routes (Next.js serverless functions)
│   ├── admin/
│   │   ├── analytics/
│   │   │   └── route.ts # GET /api/admin/analytics
│   │   ├── subscriptions/
│   │   │   └── analytics/
│   │   │       └── route.ts # GET /api/admin/subscriptions/analytics
│   │   └── verify/
│   │       └── route.ts # GET /api/admin/verify
│   ├── calculator/
│   │   └── calculate/
│   │       └── route.ts # POST /api/calculator/calculate
│   ├── customer/
│   │   ├── orders/
│   │   │   ├── route.ts # GET /api/customer/orders
│   │   │   ├── total-revenue/
│   │   │   │   └── route.ts
│   │   │   └── [orderId]/
│   │   │       └── route.ts
│   │   └── profile/
│   │       └── route.ts # GET/PUT /api/customer/profile
│   ├── subscriptions/
│   │   ├── checkout/
│   │   │   └── route.ts # POST /api/subscriptions/checkout
│   │   └── manage/
│   │       └── route.ts # POST /api/subscriptions/manage
│   ├── csrf/
│   │   └── token/
│   │       └── route.ts # GET /api/csrf/token
│   ├── health/
│   │   └── route.ts     # GET /api/health
│   └── public/
│       └── contact/
│           └── route.ts # POST /api/public/contact
│
├── layout.tsx           # Root layout (providers, global CSS, metadata)
├── globals.css          # Global CSS styles
├── manifest.ts          # PWA manifest configuration
└── error.tsx            # Global error boundary
```

### Route Group Explanation

- **(public):** Routes accessible without authentication (landing, pricing, contact, FAQ)
- **(customer):** Routes requiring user authentication (account, calculator, checkout, payments)
- **(customer)/(main):** Additional nesting for layout inheritance
- **admin:** Routes requiring admin role (dashboard, management interfaces)
- **api:** Server-side API endpoints (Next.js serverless functions)

---

## Features Directory (Modular)

### Feature-Based Organization

```
features/
├── auth/                # Authentication feature
│   ├── components/
│   │   ├── auth-guard.tsx
│   │   ├── firebase-provider.tsx
│   │   ├── sign-in-form.tsx
│   │   └── sign-up-form.tsx
│   ├── hooks/
│   │   └── use-authenticated-fetch.ts
│   ├── services/
│   │   └── auth-service.ts
│   └── types/
│       └── auth.types.ts
│
├── calculator/          # Calculator feature
│   ├── components/
│   │   ├── mortgage-calculator.tsx
│   │   ├── loan-calculator.tsx
│   │   ├── investment-calculator.tsx
│   │   └── retirement-calculator.tsx
│   ├── hooks/
│   │   └── use-calculator.ts
│   ├── services/
│   │   └── calculator-service.ts
│   └── types/
│       └── calculator.types.ts
│
├── payments/            # Payment feature
│   ├── components/
│   │   ├── checkout/
│   │   │   ├── order-checkout.tsx
│   │   │   └── subscription-checkout.tsx
│   │   └── success/
│   │       ├── order-success.tsx
│   │       ├── subscription-success.tsx
│   │       └── order-creator.tsx
│   ├── services/
│   │   ├── payment-service.ts
│   │   └── stripe-checkout.ts
│   └── types/
│       └── payment.types.ts
│
├── orders/              # Orders feature
│   ├── components/
│   │   └── order-list.tsx
│   ├── services/
│   │   └── order-service.ts
│   └── types/
│       └── order.types.ts
│
├── subscriptions/       # Subscriptions feature
│   ├── components/
│   │   ├── subscription-card.tsx
│   │   └── subscription-status.tsx
│   ├── hooks/
│   │   └── use-subscription.ts
│   ├── services/
│   │   └── subscription-service.ts
│   └── types/
│       └── subscription.types.ts
│
├── admin/               # Admin feature
│   ├── components/
│   │   ├── dashboard/
│   │   │   ├── dashboard-layout.tsx
│   │   │   ├── dashboard-view.tsx
│   │   │   └── HelpModal.tsx
│   │   ├── customers/
│   │   │   ├── customers-list.tsx
│   │   │   └── customers-view.tsx
│   │   ├── orders/
│   │   │   ├── orders-list.tsx
│   │   │   ├── orders-view.tsx
│   │   │   └── order-form.tsx
│   │   └── subscriptions/
│   │       ├── subscriptions-list.tsx
│   │       └── subscriptions-view.tsx
│   └── services/
│       └── admin-service.ts
│
├── account/             # User account feature
│   └── components/
│       ├── calculator-interface.tsx
│       ├── profile-editor.tsx
│       ├── subscription-management.tsx
│       └── usage-dashboard.tsx
│
├── contact/             # Contact feature
│   └── components/
│       ├── ContactForm.tsx
│       ├── ContactInfo.tsx
│       └── ThankYouDialog.tsx
│
└── faq/                 # FAQ feature
    ├── data/
    │   └── faq-data.ts
    └── components/
        ├── FAQAccordion.tsx
        ├── FAQCategories.tsx
        └── FAQSearch.tsx
```

### Feature Module Structure

Each feature follows a consistent structure:

```
feature-name/
├── components/     # React components specific to this feature
├── hooks/          # Custom React hooks for this feature
├── services/       # Business logic and API calls
├── types/          # TypeScript type definitions
├── utils/          # Utility functions (optional)
└── constants/      # Feature-specific constants (optional)
```

---

## Shared Directory (Reusable)

### Cross-Feature Shared Code

```
shared/
├── components/          # Reusable UI components
│   ├── ui/             # Base components (shadcn/ui)
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── tabs.tsx
│   │   └── ...
│   ├── layout/         # Layout components
│   │   ├── navbar.tsx
│   │   ├── footer-custom.tsx
│   │   ├── theme-provider-wrapper.tsx
│   │   └── error-boundary.tsx
│   ├── forms/          # Form components
│   │   └── FormField.tsx
│   ├── calculator/     # Shared calculator components
│   │   ├── CalculatorLayout.tsx
│   │   ├── MortgageCalculator.tsx
│   │   ├── LoanCalculator.tsx
│   │   └── ...
│   ├── marketing/      # Marketing components
│   │   └── structured-data.tsx
│   ├── analytics/      # Analytics components
│   │   └── web-vitals-reporter.tsx
│   ├── saas/           # SaaS-specific components
│   │   ├── PricingCard.tsx
│   │   └── UsageMeter.tsx
│   └── subscriptions/  # Subscription components
│       └── FeatureGate.tsx
│
├── constants/           # App-wide constants
│   ├── order.constants.ts
│   ├── stripe.constants.ts
│   └── subscription.constants.ts
│
├── hooks/               # Shared custom hooks
│   ├── use-toast.tsx
│   ├── use-theme.ts
│   └── use-debounce.ts
│
├── middleware/          # Reusable middleware
│   └── auth-middleware.ts
│
├── services/            # Shared services
│   ├── api/
│   │   └── authenticated-fetch.ts
│   ├── db/
│   │   ├── prisma.ts
│   │   └── redis.ts
│   ├── firebase/
│   │   ├── config.ts      # Client-side Firebase
│   │   └── admin.ts       # Server-side Firebase Admin
│   ├── security/
│   │   ├── csrf-service.ts
│   │   └── rate-limit-service.ts
│   ├── session/
│   │   └── session-service.ts
│   ├── seo/
│   │   ├── metadata.ts
│   │   └── structured-data.ts
│   ├── email/
│   │   └── email-service.ts
│   └── storage/
│       └── storage-service.ts
│
├── types/               # Shared TypeScript types
│   └── index.ts
│
└── utils/               # Utility functions
    ├── debug/
    │   └── debug.ts
    ├── security/
    │   └── pii-sanitization.ts
    ├── validation/
    │   └── api-validation.ts
    ├── config/
    │   ├── envUtil.ts
    │   └── mock.ts
    ├── system/
    │   ├── app-initialization.ts
    │   └── system-logger.ts
    └── helpers/
        └── utils.ts
```

---

## Infrastructure Directory

### Database & External Services

```
infrastructure/
└── database/
    └── prisma/
        ├── schema.prisma      # Prisma schema definition
        └── migrations/        # Database migrations
            ├── 20231201_init/
            ├── 20231210_add_orders/
            └── ...
```

---

## Configuration Files

### Root Configuration Files

| File | Purpose |
|------|---------|
| `next.config.ts` | Next.js configuration (images, CORS, headers, etc.) |
| `tsconfig.json` | TypeScript compiler configuration |
| `tailwind.config.ts` | Tailwind CSS configuration (colors, fonts, plugins) |
| `postcss.config.js` | PostCSS configuration (Tailwind processing) |
| `package.json` | Dependencies, scripts, project metadata |
| `.env.example` | Example environment variables |
| `.gitignore` | Git ignore rules |
| `README.md` | Project documentation |
| `vitest.config.ts` | Vitest testing configuration |
| `playwright.config.ts` | Playwright E2E testing configuration |

---

## File Naming Conventions

### React Components

```typescript
// PascalCase for components
Button.tsx
UserProfile.tsx
DashboardLayout.tsx

// kebab-case for component files (alternative)
user-profile.tsx
dashboard-layout.tsx
```

### Utilities & Services

```typescript
// kebab-case
auth-service.ts
api-validation.ts
pii-sanitization.ts

// camelCase for functions
calculateMortgage()
getUserProfile()
```

### Types

```typescript
// kebab-case with .types.ts suffix
auth.types.ts
calculator.types.ts
payment.types.ts

// PascalCase for type names
export interface User {}
export type OrderStatus = 'pending' | 'completed';
```

---

## Related Documentation

- [Code Organization](./code-organization.md)
- [Component Architecture](./component-architecture.md)
- [TypeScript Patterns](./typescript-patterns.md)

---

*Last Updated: December 2025*
