# Code Organization - Core Architecture

## Overview

Feature-based code organization using Next.js App Router with strict separation of concerns, modular features, and shared utilities. This structure promotes maintainability, scalability, and team collaboration.

**Key Principles:**
- **Feature-based modules** - Self-contained features with their own components, hooks, services
- **Route groups** - Organized by user type (public, customer, admin)
- **Shared utilities** - Reusable code across features
- **Clear boundaries** - Strict separation between features and shared code
- **Co-location** - Related code lives together

---

## Table of Contents

1. [Project Structure](#project-structure)
2. [App Directory Organization](#app-directory-organization)
3. [Feature Modules](#feature-modules)
4. [Shared Code Organization](#shared-code-organization)
5. [File Naming Conventions](#file-naming-conventions)
6. [Import Patterns](#import-patterns)
7. [Best Practices](#best-practices)

---

## Project Structure

### High-Level Overview

```
project/
├── app/                      # Next.js 15 App Router
│   ├── (public)/            # Public routes (no auth)
│   ├── (customer)/          # Customer routes (requires auth)
│   ├── admin/               # Admin routes (requires admin role)
│   └── api/                 # API routes (RESTful)
│
├── features/                # Feature modules (domain logic)
│   ├── auth/                # Authentication & authorization
│   ├── calculator/          # Financial calculators
│   ├── payments/            # Payment processing
│   ├── subscriptions/       # Subscription management
│   ├── orders/              # Order management
│   ├── account/             # User account features
│   ├── admin/               # Admin dashboard features
│   ├── contact/             # Contact form
│   ├── faq/                 # FAQ system
│   └── customers/           # Customer management
│
├── shared/                  # Shared code (used across features)
│   ├── components/          # Reusable UI components
│   ├── hooks/               # Custom React hooks
│   ├── services/            # Shared services (API, DB, etc.)
│   ├── utils/               # Utility functions
│   ├── types/               # TypeScript type definitions
│   ├── constants/           # App-wide constants
│   └── middleware/          # API middleware
│
├── infrastructure/          # Infrastructure & config
│   └── database/           
│       └── prisma/          # Prisma schema & migrations
│
├── public/                  # Static assets
│   ├── *.png, *.svg         # Images, icons
│   └── templates/           # Email templates
│
├── __tests__/              # Tests (mirrors project structure)
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
└── docs/                    # Documentation
    └── AI_Orchastrator/     # Architecture docs
```

---

## App Directory Organization

### Route Groups by User Type

The `app/` directory uses Next.js route groups to organize by authentication level:

```
app/
├── (public)/                    # Public routes (no authentication)
│   ├── page.tsx                # Landing page (/)
│   ├── about/page.tsx          # About page
│   ├── features/page.tsx       # Features showcase
│   ├── pricing/page.tsx        # Pricing tiers
│   ├── contact/page.tsx        # Contact form
│   ├── faq/page.tsx            # FAQ
│   ├── privacy/page.tsx        # Privacy policy
│   └── terms/page.tsx          # Terms of service
│
├── (customer)/                  # Customer routes (requires authentication)
│   ├── (auth)/                 # Auth pages (sign-in, sign-up)
│   │   ├── sign-in/page.tsx
│   │   ├── sign-up/page.tsx
│   │   └── layout.tsx          # Auth layout (centered form)
│   │
│   ├── (main)/                 # Main customer area
│   │   ├── account/page.tsx    # User profile & settings
│   │   ├── calculator/page.tsx # Calculator interface
│   │   ├── checkout/page.tsx   # Checkout flow
│   │   ├── payment/            
│   │   │   ├── success/page.tsx  # Payment success
│   │   │   ├── cancel/page.tsx   # Payment cancelled
│   │   │   └── page.tsx          # Payment status
│   │   └── layout.tsx          # Main layout (with AuthGuard)
│   │
│   └── layout.tsx              # Customer layout wrapper
│
├── admin/                       # Admin routes (requires admin role)
│   ├── dashboard/page.tsx      # Admin dashboard
│   ├── customers/page.tsx      # Customer management
│   ├── orders/page.tsx         # Order management
│   ├── subscriptions/page.tsx  # Subscription management
│   ├── contactmessages/page.tsx # Contact messages
│   ├── settings/page.tsx       # Admin settings
│   ├── developer/page.tsx      # Developer tools
│   └── layout.tsx              # Admin layout (DashboardLayout + AuthGuard)
│
└── api/                         # API routes
    ├── admin/                  # Admin API endpoints
    │   ├── analytics/route.ts
    │   ├── customers/route.ts
    │   ├── orders/route.ts
    │   ├── subscriptions/route.ts
    │   └── verify/route.ts     # Admin verification
    │
    ├── calculator/             # Calculator API
    │   ├── calculate/route.ts
    │   ├── export/route.ts
    │   ├── history/route.ts
    │   └── usage/route.ts
    │
    ├── customer/               # Customer API
    │   ├── profile/route.ts
    │   └── orders/route.ts
    │
    ├── subscriptions/          # Subscription API
    │   ├── checkout/route.ts
    │   └── portal-link/route.ts
    │
    ├── shared/                 # Shared API endpoints
    │   ├── contact-messages/route.ts
    │   ├── emails/route.ts
    │   └── upload/route.ts
    │
    ├── public/                 # Public API
    │   └── system/route.ts
    │
    ├── health/route.ts         # Health check
    ├── csrf/route.ts           # CSRF token
    └── users/route.ts          # User endpoints
```

### Why Route Groups?

```tsx
// Route groups don't affect URL structure
// (public)/about/page.tsx     → /about
// (customer)/account/page.tsx → /account
// admin/dashboard/page.tsx    → /admin/dashboard

// But they allow shared layouts:
// (public)/layout.tsx - Public layout (no auth)
// (customer)/layout.tsx - Customer layout (with AuthGuard)
// admin/layout.tsx - Admin layout (with admin verification)
```

---

## Feature Modules

### Feature Structure Pattern

Each feature follows a consistent structure:

```
features/[feature-name]/
├── components/          # Feature-specific components
│   ├── FeatureList.tsx
│   ├── FeatureDetail.tsx
│   └── FeatureForm.tsx
│
├── hooks/               # Feature-specific hooks
│   ├── use-feature.ts
│   └── use-feature-list.ts
│
├── services/            # Business logic & API calls
│   └── feature-service.ts
│
├── types/               # TypeScript types
│   └── feature.types.ts
│
└── utils/               # Feature utilities (optional)
    └── feature-helpers.ts
```

### Real Examples from Project

#### 1. Auth Feature

```
features/auth/
├── components/
│   ├── auth-guard.tsx          # Route protection component
│   ├── firebase-provider.tsx   # Auth context provider
│   └── user-button.tsx         # User menu dropdown
│
├── hooks/
│   └── use-authenticated-fetch.ts  # Fetch with auth token
│
├── services/
│   └── firebase-middleware.ts  # Server-side auth verification
│
└── types/
    └── auth.types.ts           # Auth-related types
```

**Usage:**
```tsx
// In app layouts
import { AuthGuard } from '@/features/auth/components/auth-guard'
import { FirebaseProvider } from '@/features/auth/components/firebase-provider'

// In API routes
import { requireAuth, requireAdmin } from '@/features/auth/services/firebase-middleware'
```

#### 2. Calculator Feature

```
features/calculator/
├── hooks/
│   └── use-calculator.ts       # Calculator logic hook
│
├── services/
│   └── calculator-service.ts   # Calculation algorithms
│
└── types/
    └── calculator.types.ts     # Calculator types
```

**Usage:**
```tsx
// In calculator pages
import { useCalculator } from '@/features/calculator/hooks/use-calculator'
import { CalculatorService } from '@/features/calculator/services/calculator-service'
```

#### 3. Payments Feature

```
features/payments/
├── components/
│   ├── checkout/
│   │   ├── order-checkout.tsx        # One-time order checkout
│   │   └── subscription-checkout.tsx # Subscription checkout
│   ├── success/
│   │   ├── order-success.tsx         # Order success UI
│   │   ├── order-creator.tsx         # Creates order from session
│   │   ├── subscription-success.tsx  # Subscription success UI
│   │   └── order-confirmation.tsx    # Order confirmation display
│   └── StripePaymentFallback.tsx     # Fallback UI
│
├── services/
│   ├── payment-service.ts      # Payment processing logic
│   └── stripe-checkout.ts      # Stripe checkout creation
│
└── types/
    └── payment.types.ts        # Payment-related types
```

#### 4. Admin Feature

```
features/admin/
└── components/
    ├── dashboard/
    │   ├── dashboard-layout.tsx    # Admin sidebar & header
    │   ├── dashboard-view.tsx      # Dashboard metrics
    │   └── HelpModal.tsx           # Help documentation modal
    │
    ├── customers/
    │   ├── customers-view.tsx      # Customer list page
    │   ├── customers-list.tsx      # Customer data table
    │   └── edit-customer-modal.tsx # Edit customer form
    │
    ├── orders/
    │   ├── orders-view.tsx         # Orders list page
    │   ├── orders-list.tsx         # Orders data table
    │   ├── order-form.tsx          # Create/edit order
    │   ├── recent-orders-list.tsx  # Recent orders widget
    │   └── helper/
    │       ├── order-products-modal.tsx
    │       └── order-products-button.tsx
    │
    └── subscriptions/
        ├── subscriptions-view.tsx     # Subscriptions page
        ├── subscriptions-list.tsx     # Subscriptions table
        └── subscription-analytics.tsx # Subscription metrics
```

---

## Shared Code Organization

### Components Directory

```
shared/components/
├── ui/                     # Base UI components (shadcn/ui)
│   ├── button.tsx
│   ├── input.tsx
│   ├── card.tsx
│   ├── dialog.tsx
│   ├── table.tsx
│   └── [40+ more components]
│
├── layout/                 # Layout components
│   ├── navbar.tsx         # Main navigation
│   ├── footer-custom.tsx  # Footer
│   ├── header.tsx         # Header
│   ├── sidebar.tsx        # Sidebar navigation
│   └── page-container.tsx # Page wrapper
│
├── calculator/             # Calculator UI components
│   ├── MortgageCalculator.tsx
│   ├── LoanCalculator.tsx
│   ├── InvestmentCalculator.tsx
│   ├── RetirementCalculator.tsx
│   └── calculator-display.tsx
│
├── saas/                   # SaaS-specific components
│   ├── PricingCard.tsx    # Pricing tier card
│   ├── UsageMeter.tsx     # Usage tracking display
│   ├── FeatureList.tsx    # Feature comparison
│   └── FeatureBadge.tsx   # Feature availability badge
│
├── subscriptions/          # Subscription components
│   ├── FeatureGate.tsx    # Feature access control
│   └── SubscriptionBadge.tsx  # Subscription tier badge
│
├── analytics/              # Analytics components
│   └── WebVitalsReporter.tsx
│
├── marketing/              # Marketing components
│   └── CTASection.tsx
│
└── navigation/             # Navigation components
    └── Breadcrumb.tsx
```

### Services Directory

```
shared/services/
├── api/                    # API utilities
│   ├── authenticated-fetch.ts   # Fetch with auth
│   └── api-client.ts            # Base API client
│
├── db/                     # Database services
│   ├── prisma.ts          # Prisma client
│   ├── redis.ts           # Redis client
│   └── init-db.ts         # DB initialization
│
├── firebase/               # Firebase services
│   ├── admin.ts           # Firebase Admin SDK
│   ├── config.ts          # Firebase client config
│   ├── firestore.ts       # Firestore utils
│   └── stripe-firestore-sync.ts
│
├── csrf/                   # CSRF protection
│   └── csrf-protection.ts
│
├── rate-limit/             # Rate limiting
│   ├── rate-limit-memory.ts
│   └── rate-limit-redis.ts
│
├── email/                  # Email service
│   └── resend-service.ts
│
├── session/                # Session management
│   └── session-manager.ts
│
├── storage/                # File storage
│   ├── file-storage.ts
│   └── upload-service.ts
│
├── seo/                    # SEO utilities
│   ├── metadata-generator.ts
│   └── structured-data.ts
│
└── timezone/               # Timezone utils
    └── timezone-service.ts
```

### Utils Directory

```
shared/utils/
├── config/                 # Configuration
│   ├── envUtil.ts         # Environment variables
│   ├── feature-flags.ts   # Feature toggles
│   └── app-config.ts      # App configuration
│
├── security/               # Security utilities
│   ├── encryption.ts
│   └── pii-sanitization.ts
│
├── validation/             # Validation schemas
│   ├── api-validation.ts
│   ├── auth-validation.ts
│   ├── calculator-validation.ts
│   ├── order-validation.ts
│   ├── profile-validation.ts
│   └── user-validation.ts
│
├── helpers/                # Helper functions
│   ├── utils.ts           # General utilities
│   ├── currency.ts        # Currency formatting
│   └── date-helpers.ts    # Date utilities
│
├── debug/                  # Debugging utilities
│   ├── index.ts           # debugLog export
│   └── logger.ts          # Structured logging
│
├── system/                 # System utilities
│   ├── health-check.ts
│   ├── db-health.ts
│   ├── monitoring.ts
│   └── metrics.ts
│
└── error-handling/         # Error utilities
    ├── error-classes.ts
    └── error-formatter.ts
```

---

## File Naming Conventions

### Component Files

```tsx
// ✅ PascalCase for components
Button.tsx
UserProfile.tsx
DashboardLayout.tsx

// ✅ kebab-case for component files (alternate)
button.tsx
user-profile.tsx
dashboard-layout.tsx

// Project uses kebab-case for most files
auth-guard.tsx
firebase-provider.tsx
```

### Non-Component Files

```typescript
// ✅ kebab-case for utilities, services, hooks
use-calculator.ts
calculator-service.ts
api-client.ts
session-manager.ts

// ✅ kebab-case for types
auth.types.ts
calculator.types.ts
```

### Special Files

```typescript
// ✅ Next.js special files
page.tsx          // Route page
layout.tsx        // Layout wrapper
loading.tsx       // Loading UI
error.tsx         // Error UI
not-found.tsx     // 404 page
route.ts          // API route
middleware.ts     // Middleware
```

---

## Import Patterns

### Path Aliases

```typescript
// tsconfig.json path aliases
{
  "@/*": ["./project/*"]
}

// Usage
import { Button } from '@/shared/components/ui/button'
import { useAuth } from '@/features/auth/components/firebase-provider'
import { requireAuth } from '@/features/auth/services/firebase-middleware'
import { prisma } from '@/shared/services/db/prisma'
```

### Import Order Convention

```typescript
// 1. External packages
import { useState, useEffect } from 'react'
import { NextRequest, NextResponse } from 'next/server'

// 2. Features
import { requireAuth } from '@/features/auth/services/firebase-middleware'
import { CalculatorService } from '@/features/calculator/services/calculator-service'

// 3. Shared
import { Button } from '@/shared/components/ui/button'
import { debugLog } from '@/shared/utils/debug'
import { prisma } from '@/shared/services/db/prisma'

// 4. Types
import type { User } from '@/shared/types'
import type { CalculatorType } from '@/features/calculator/types/calculator.types'

// 5. Relative imports (avoid when possible)
import { helperFunction } from './helper'
```

---

## Best Practices

### 1. Feature Isolation

```typescript
// ✅ CORRECT: Features are self-contained
features/calculator/
  components/  ← Only calculator components
  hooks/       ← Only calculator hooks
  services/    ← Only calculator logic

// ❌ WRONG: Features depend on each other
features/calculator/
  services/
    payment-logic.ts  ← Should be in payments feature
```

### 2. Shared Code Only for Reusable Items

```typescript
// ✅ CORRECT: Shared = used by multiple features
shared/components/ui/button.tsx  ← Used everywhere

// ❌ WRONG: Feature-specific in shared
shared/components/CalculatorGraph.tsx  ← Should be in calculator feature
```

### 3. API Routes Mirror Feature Structure

```typescript
// ✅ CORRECT: API organized by feature
app/api/
  calculator/        ← Calculator API
  subscriptions/     ← Subscription API
  orders/            ← Orders API

// Matches:
features/
  calculator/
  subscriptions/
  orders/
```

### 4. Co-locate Related Code

```typescript
// ✅ CORRECT: Component and its types together
features/calculator/
  components/
    Calculator.tsx
  types/
    calculator.types.ts  ← Close to component

// ❌ WRONG: Types far from components
types/
  all-app-types.ts  ← Hard to maintain
```

### 5. Use Barrel Exports Sparingly

```typescript
// ✅ CORRECT: Export from feature root when useful
features/calculator/
  index.ts  ← Exports main hooks/services

export { useCalculator } from './hooks/use-calculator'
export { CalculatorService } from './services/calculator-service'

// Usage
import { useCalculator, CalculatorService } from '@/features/calculator'

// ❌ WRONG: Deep barrel exports (hard to maintain)
features/calculator/components/index.ts
features/calculator/hooks/index.ts
```

---

## Migration Patterns

### Moving from Pages to App Router

This project uses App Router exclusively:

```
✅ Used: app/ directory
❌ Not used: pages/ directory

All routes in app/ with page.tsx files
API routes in app/api/ with route.ts files
```

### Feature Extraction

When a component becomes reusable:

```typescript
// Before: In single feature
features/calculator/components/Button.tsx

// After: Extract to shared
shared/components/ui/button.tsx

// Update imports
- import { Button } from '@/features/calculator/components/Button'
+ import { Button } from '@/shared/components/ui/button'
```

---

## Related Documentation

- [Directory Structure](./directory-structure.md) - Detailed directory descriptions
- [Component Architecture](./component-architecture.md) - Component patterns
- [TypeScript Patterns](./typescript-patterns.md) - Type organization

---

*Last Updated: December 2025*

