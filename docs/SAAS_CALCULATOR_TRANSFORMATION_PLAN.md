# SaaS Calculator App Transformation Plan

## Executive Summary

This document outlines the comprehensive plan to transform the current website template into a SaaS calculator application with a subscription-based model featuring 3 tiers (Basic, Pro, Enterprise). The transformation focuses on maintaining reusable SaaS-like UI components while only requiring content changes for future customization.

---

## Table of Contents

1. [Database Schema Changes](#1-database-schema-changes)
2. [Subscription Management System](#2-subscription-management-system)
3. [Calculator Application Core](#3-calculator-application-core)
4. [Pricing & Checkout Flow](#4-pricing--checkout-flow)
5. [User Dashboard & Account Management](#5-user-dashboard--account-management)
6. [Admin Dashboard Enhancements](#6-admin-dashboard-enhancements)
7. [UI/UX SaaS Design Updates](#7-uiux-saas-design-updates)
8. [Content & Branding Updates](#8-content--branding-updates)
9. [API Routes & Services](#9-api-routes--services)
10. [Feature Access Control](#10-feature-access-control)
11. [Testing & Quality Assurance](#11-testing--quality-assurance)
12. [Migration Strategy](#12-migration-strategy)

---

## 1. Database Schema Changes

### 1.1 Prisma Schema Updates

**File:** `project/infrastructure/database/prisma/schema.prisma`

#### Add Subscription Model
```prisma
model Subscription {
  id                String    @id @default(uuid())
  userId            String    @map("user_id")
  user              User      @relation(fields: [userId], references: [id])
  
  // Subscription details
  tier              String    // "basic", "pro", "enterprise"
  status            String    // "active", "canceled", "past_due", "trialing", "incomplete"
  stripeCustomerId  String?   @unique @map("stripe_customer_id")
  stripeSubscriptionId String? @unique @map("stripe_subscription_id")
  stripePriceId     String?   @map("stripe_price_id")
  
  // Billing
  currentPeriodStart DateTime? @map("current_period_start")
  currentPeriodEnd   DateTime? @map("current_period_end")
  cancelAtPeriodEnd  Boolean   @default(false) @map("cancel_at_period_end")
  canceledAt         DateTime? @map("canceled_at")
  
  // Trial
  trialStart         DateTime? @map("trial_start")
  trialEnd           DateTime? @map("trial_end")
  
  // Usage tracking
  usageCount         Int      @default(0) @map("usage_count")
  usageLimit         Int?     @map("usage_limit") // null = unlimited
  
  // Soft delete
  isDeleted          Boolean  @default(false) @map("is_deleted")
  deletedAt          DateTime? @map("deleted_at")
  
  createdAt          DateTime @default(now()) @map("created_at")
  updatedAt          DateTime @updatedAt @map("updated_at")
  
  @@index([userId, status])
  @@index([stripeSubscriptionId])
  @@index([tier, status])
  @@map("subscription")
}

model CalculatorUsage {
  id                String    @id @default(uuid())
  userId            String    @map("user_id")
  user              User      @relation(fields: [userId], references: [id])
  subscriptionId   String?   @map("subscription_id")
  subscription     Subscription? @relation(fields: [subscriptionId], references: [id])
  
  // Usage details
  calculationType   String    @map("calculation_type") // e.g., "mortgage", "investment", "loan"
  inputData         Json      @map("input_data") // Store calculation inputs
  resultData        Json      @map("result_data") // Store calculation results
  calculationTime   Int       @map("calculation_time") // milliseconds
  
  createdAt         DateTime  @default(now()) @map("created_at")
  
  @@index([userId, createdAt])
  @@index([subscriptionId, createdAt])
  @@map("calculator_usage")
}
```

#### Update User Model
```prisma
model User {
  // ... existing fields ...
  
  // Add subscription relationship
  Subscription      Subscription?
  CalculatorUsages  CalculatorUsage[]
  
  // ... rest of existing fields ...
}
```

#### Update Order Model (for subscription purchases)
```prisma
model Order {
  // ... existing fields ...
  
  // Add subscription relationship
  subscriptionId    String?   @map("subscription_id")
  subscription      Subscription? @relation(fields: [subscriptionId], references: [id])
  orderType         String    @default("one_time") @map("order_type") // "one_time" | "subscription"
  
  // ... rest of existing fields ...
}
```

### 1.2 Migration Steps

1. Create migration: `pnpm db:migrate --name add_subscription_model`
2. Generate Prisma client: `pnpm db:generate`
3. Update TypeScript types throughout codebase

---

## 2. Subscription Management System

### 2.1 Subscription Tier Definitions

**File:** `project/shared/constants/subscription.constants.ts` (NEW)

```typescript
export const SUBSCRIPTION_TIERS = {
  BASIC: 'basic',
  PRO: 'pro',
  ENTERPRISE: 'enterprise',
} as const;

export type SubscriptionTier = typeof SUBSCRIPTION_TIERS[keyof typeof SUBSCRIPTION_TIERS];

export const SUBSCRIPTION_TIER_CONFIG = {
  [SUBSCRIPTION_TIERS.BASIC]: {
    name: 'Basic',
    price: 9.99,
    billingCycle: 'monthly',
    features: {
      maxCalculationsPerMonth: 50,
      calculationTypes: ['mortgage', 'loan'],
      exportFormats: ['pdf'],
      supportLevel: 'email',
      apiAccess: false,
      customBranding: false,
    },
    stripePriceId: process.env.STRIPE_PRICE_ID_BASIC || '',
  },
  [SUBSCRIPTION_TIERS.PRO]: {
    name: 'Pro',
    price: 29.99,
    billingCycle: 'monthly',
    features: {
      maxCalculationsPerMonth: 500,
      calculationTypes: ['mortgage', 'loan', 'investment', 'retirement'],
      exportFormats: ['pdf', 'excel', 'csv'],
      supportLevel: 'priority',
      apiAccess: true,
      customBranding: false,
    },
    stripePriceId: process.env.STRIPE_PRICE_ID_PRO || '',
  },
  [SUBSCRIPTION_TIERS.ENTERPRISE]: {
    name: 'Enterprise',
    price: 99.99,
    billingCycle: 'monthly',
    features: {
      maxCalculationsPerMonth: -1, // unlimited
      calculationTypes: ['mortgage', 'loan', 'investment', 'retirement', 'custom'],
      exportFormats: ['pdf', 'excel', 'csv', 'api'],
      supportLevel: 'dedicated',
      apiAccess: true,
      customBranding: true,
    },
    stripePriceId: process.env.STRIPE_PRICE_ID_ENTERPRISE || '',
  },
} as const;
```

### 2.2 Subscription Service

**File:** `project/features/subscriptions/services/subscription-service.ts` (NEW)

```typescript
// Service for managing subscriptions
// - Create subscription
// - Update subscription tier
// - Cancel subscription
// - Check usage limits
// - Handle Stripe webhooks
```

**Key Functions:**
- `createSubscription(userId, tier, paymentMethodId)`
- `updateSubscriptionTier(subscriptionId, newTier)`
- `cancelSubscription(subscriptionId, cancelAtPeriodEnd)`
- `checkUsageLimit(userId, subscriptionId)`
- `incrementUsage(userId, subscriptionId)`
- `getSubscriptionStatus(userId)`

### 2.3 Subscription Types

**File:** `project/features/subscriptions/types/subscription.types.ts` (NEW)

```typescript
export interface Subscription {
  id: string;
  userId: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  usageCount: number;
  usageLimit: number | null;
  // ... other fields
}

export type SubscriptionStatus = 
  | 'active' 
  | 'canceled' 
  | 'past_due' 
  | 'trialing' 
  | 'incomplete' 
  | 'incomplete_expired';
```

---

## 3. Calculator Application Core

### 3.1 Calculator Component Structure

**File:** `project/app/(customer)/(main)/calculator/page.tsx` (NEW)

Main calculator page with:
- Calculator selection interface
- Input forms based on calculation type
- Results display
- Usage limit warnings
- Export functionality (based on tier)

### 3.2 Calculator Types

**File:** `project/shared/components/calculator/` (NEW DIRECTORY)

Create reusable calculator components:

1. **Mortgage Calculator** (`mortgage-calculator.tsx`)
   - Loan amount, interest rate, term
   - Monthly payment calculation
   - Amortization schedule

2. **Loan Calculator** (`loan-calculator.tsx`)
   - Principal, rate, term
   - Payment calculation

3. **Investment Calculator** (`investment-calculator.tsx`)
   - Initial investment, contributions, rate, time
   - Future value calculation

4. **Retirement Calculator** (`retirement-calculator.tsx`)
   - Current savings, contributions, retirement age
   - Retirement readiness analysis

5. **Custom Calculator** (`custom-calculator.tsx`) - Enterprise only
   - Configurable formula builder

### 3.3 Calculator Service

**File:** `project/features/calculator/services/calculator-service.ts` (NEW)

```typescript
// Calculation logic
// - Perform calculations
// - Validate inputs
// - Format results
// - Track usage
```

**Key Functions:**
- `calculateMortgage(inputs)`
- `calculateLoan(inputs)`
- `calculateInvestment(inputs)`
- `calculateRetirement(inputs)`
- `trackUsage(userId, calculationType, inputs, results)`

### 3.4 Usage Tracking

**File:** `project/features/calculator/hooks/use-calculator.ts` (NEW)

React hook that:
- Checks subscription status
- Validates usage limits
- Performs calculations
- Tracks usage
- Handles tier-based feature access

---

## 4. Pricing & Checkout Flow

### 4.1 Pricing Page

**File:** `project/app/(public)/pricing/page.tsx` (NEW)

Features:
- Display all 3 tiers side-by-side
- Feature comparison table
- "Most Popular" badge (Pro tier)
- CTA buttons for each tier
- FAQ section about pricing
- Testimonials/social proof

**Design:**
- Modern SaaS pricing page layout
- Responsive card-based design
- Clear feature differentiation
- Prominent upgrade CTAs

### 4.2 Pricing Components

**File:** `project/app/(public)/pricing/_components/` (NEW DIRECTORY)

1. **PricingCard.tsx** - Individual tier card
2. **FeatureComparison.tsx** - Comparison table
3. **TierSelector.tsx** - Monthly/Annual toggle
4. **PricingFAQ.tsx** - Pricing-related FAQs

### 4.3 Checkout Flow Updates

**File:** `project/app/(customer)/(main)/checkout/page.tsx` (UPDATE)

Modify to handle:
- Subscription checkout (not just one-time orders)
- Tier selection confirmation
- Trial period information
- Billing cycle selection (monthly/annual)
- Payment method setup for recurring billing

### 4.4 Stripe Integration Updates

**File:** `project/features/payments/services/stripe-checkout.ts` (UPDATE)

Add subscription checkout support:
- Create subscription checkout session
- Handle subscription mode (not just payment mode)
- Support trial periods
- Handle subscription webhooks

**File:** `project/app/api/webhooks/stripe/route.ts` (NEW)

Handle Stripe webhooks:
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_succeeded`
- `invoice.payment_failed`

---

## 5. User Dashboard & Account Management

### 5.1 Account Page Updates

**File:** `project/app/(customer)/(main)/account/page.tsx` (UPDATE)

Add new tabs:
1. **Calculator** (default) - Main calculator interface
2. **Subscription** - Manage subscription
3. **Usage** - View usage statistics
4. **Orders** - Existing orders tab
5. **Profile** - Existing profile tab

### 5.2 Subscription Management Tab

**File:** `project/app/(customer)/(main)/account/_components/SubscriptionManagement.tsx` (NEW)

Features:
- Current tier display
- Usage statistics (X/Y calculations used)
- Upgrade/downgrade options
- Cancel subscription option
- Billing history
- Payment method management
- Next billing date

### 5.3 Usage Dashboard

**File:** `project/app/(customer)/(main)/account/_components/UsageDashboard.tsx` (NEW)

Features:
- Usage chart (calculations over time)
- Calculation history
- Export usage data
- Usage limit warnings
- Reset period countdown

### 5.4 Calculator Tab

**File:** `project/app/(customer)/(main)/account/_components/CalculatorInterface.tsx` (NEW)

Main calculator interface:
- Calculator type selector
- Input forms
- Results display
- Save calculations (Pro+)
- Export results (tier-based)
- Calculation history

---

## 6. Admin Dashboard Enhancements

### 6.1 Subscription Management

**File:** `project/app/admin/subscriptions/page.tsx` (NEW)

Admin view for:
- All active subscriptions
- Subscription analytics
- Revenue by tier
- Churn analysis
- Subscription status overview

### 6.2 Subscription Components

**File:** `project/app/admin/subscriptions/_components/` (NEW DIRECTORY)

1. **SubscriptionsList.tsx** - List all subscriptions
2. **SubscriptionDetails.tsx** - Individual subscription details
3. **SubscriptionAnalytics.tsx** - Charts and metrics
4. **TierManagement.tsx** - Manage tier configurations

### 6.3 Dashboard Updates

**File:** `project/app/admin/dashboard/_components/dashboard-view.tsx` (UPDATE)

Add metrics:
- Active subscriptions count
- Monthly Recurring Revenue (MRR)
- Churn rate
- Average Revenue Per User (ARPU)
- Subscription tier distribution

### 6.4 Customer View Updates

**File:** `project/app/admin/customers/_components/customers-view.tsx` (UPDATE)

Add subscription information:
- Current subscription tier
- Subscription status
- Usage statistics
- Subscription history

---

## 7. UI/UX SaaS Design Updates

### 7.1 Design System Updates

**File:** `project/app/globals.css` (UPDATE)

Add SaaS-specific styles:
- Modern gradient backgrounds
- Glassmorphism effects
- Smooth animations
- Professional color scheme
- Consistent spacing system

### 7.2 Component Library Enhancements

**File:** `project/shared/components/ui/` (UPDATE EXISTING)

Enhance existing components:
- Add badge variants for tier indicators
- Update card components for pricing display
- Add progress bars for usage tracking
- Add tooltip components for feature explanations

### 7.3 New SaaS Components

**File:** `project/shared/components/saas/` (NEW DIRECTORY)

1. **TierBadge.tsx** - Display subscription tier
2. **UsageMeter.tsx** - Visual usage indicator
3. **FeatureGate.tsx** - Conditional feature rendering
4. **UpgradePrompt.tsx** - Upgrade CTA component
5. **PricingCard.tsx** - Reusable pricing card
6. **CalculatorInput.tsx** - Standardized input component
7. **ResultDisplay.tsx** - Formatted result display

### 7.4 Navigation Updates

**File:** `project/shared/components/layout/navbar.tsx` (UPDATE)

Add:
- "Pricing" link (public)
- "Calculator" link (authenticated)
- Subscription tier indicator (authenticated)
- Usage limit indicator (authenticated)

### 7.5 Footer Updates

**File:** `project/shared/components/layout/footer-custom.tsx` (UPDATE)

Update content:
- Remove IV therapy specific links
- Add SaaS-relevant links (Features, Pricing, API Docs)
- Update company information placeholders
- Add calculator-specific links

---

## 8. Content & Branding Updates

### 8.1 Homepage

**File:** `project/app/page.tsx` (UPDATE)

New hero section:
- Headline: "Powerful Calculator Tools for Your Business"
- Subheadline: "Calculate mortgages, loans, investments, and more with our professional calculator suite"
- CTA: "Start Free Trial" / "View Pricing"
- Feature highlights
- Social proof/testimonials
- Calculator preview/demo

### 8.2 Marketing Pages

**File:** `project/app/(public)/features/page.tsx` (NEW)

Features page:
- Calculator types overview
- Key features by tier
- Use cases
- Integration capabilities

**File:** `project/app/(public)/about/page.tsx` (NEW)

About page:
- Company mission
- Team information
- Calculator expertise

### 8.3 FAQ Updates

**File:** `project/app/(public)/faq/_data/faq-data.ts` (UPDATE)

Replace IV therapy FAQs with:
- Subscription-related FAQs
- Calculator functionality FAQs
- Billing FAQs
- Feature access FAQs
- API access FAQs

### 8.4 Constants Updates

**File:** `project/shared/components/layout/footer-custom.tsx` (UPDATE)

Update constants:
```typescript
const COMPANY_NAME = "CalcPro";
const COMPANY_FULL_NAME = "CalcPro Calculator Suite";
const COMPANY_TAGLINE = "Professional calculation tools for modern businesses";
```

**File:** `project/shared/utils/config/envUtil.ts` (UPDATE)

Update default values:
- `BUSINESS_NAME`: "CalcPro"
- `BUSINESS_DESCRIPTION`: "Professional calculator suite with subscription-based access"
- `BUSINESS_EMAIL`: "support@calcpro.com"

### 8.5 SEO & Metadata

**File:** `project/shared/services/seo/metadata.ts` (UPDATE)

Update metadata generation:
- Calculator-focused descriptions
- SaaS keywords
- Structured data for software application

---

## 9. API Routes & Services

### 9.1 Subscription API Routes

**File:** `project/app/api/subscriptions/` (NEW DIRECTORY)

1. **route.ts** - GET (list user subscriptions), POST (create subscription)
2. **[id]/route.ts** - GET, PATCH (update), DELETE (cancel)
3. **[id]/upgrade/route.ts** - POST (upgrade tier)
4. **[id]/downgrade/route.ts** - POST (downgrade tier)
5. **usage/route.ts** - GET (get usage stats)

### 9.2 Calculator API Routes

**File:** `project/app/api/calculator/` (NEW DIRECTORY)

1. **calculate/route.ts** - POST (perform calculation)
2. **types/route.ts** - GET (list available calculator types)
3. **history/route.ts** - GET (get calculation history)
4. **export/route.ts** - POST (export calculation results)

### 9.3 Webhook Routes

**File:** `project/app/api/webhooks/stripe/route.ts` (NEW)

Handle Stripe webhooks:
- Subscription lifecycle events
- Payment events
- Invoice events
- Update database accordingly

### 9.4 Admin Subscription Routes

**File:** `project/app/api/admin/subscriptions/` (NEW DIRECTORY)

1. **route.ts** - GET (list all subscriptions)
2. **analytics/route.ts** - GET (subscription analytics)
3. **[id]/route.ts** - GET, PATCH (admin update)

---

## 10. Feature Access Control

### 10.1 Feature Gate Hook

**File:** `project/features/subscriptions/hooks/use-subscription.ts` (NEW)

React hook for:
- Getting current subscription
- Checking tier access
- Checking usage limits
- Determining available features

### 10.2 Feature Gate Component

**File:** `project/shared/components/saas/FeatureGate.tsx` (NEW)

Wrapper component:
```tsx
<FeatureGate 
  requiredTier="pro" 
  fallback={<UpgradePrompt />}
>
  <ProFeature />
</FeatureGate>
```

### 10.3 Middleware Updates

**File:** `project/middleware.ts` (UPDATE)

Add subscription checks:
- Verify subscription status for calculator routes
- Check usage limits
- Redirect to pricing if no subscription

### 10.4 API Route Protection

**File:** `project/shared/middleware/api-route-protection.ts` (UPDATE)

Add subscription validation:
- Check subscription status
- Validate usage limits
- Verify tier access for features

---

## 11. Testing & Quality Assurance

### 11.1 Unit Tests

**Files:** `project/__tests__/unit/` (NEW)

1. **calculator-service.test.ts** - Calculation logic tests
2. **subscription-service.test.ts** - Subscription management tests
3. **feature-access.test.ts** - Access control tests
4. **usage-tracking.test.ts** - Usage tracking tests

### 11.2 Integration Tests

**Files:** `project/__tests__/integration/` (NEW)

1. **subscription-flow.test.ts** - End-to-end subscription flow
2. **calculator-usage.test.ts** - Calculator with usage tracking
3. **tier-upgrade.test.ts** - Tier upgrade flow
4. **stripe-webhooks.test.ts** - Webhook handling

### 11.3 E2E Tests

**Files:** `project/__tests__/e2e/` (NEW)

1. **pricing-page.spec.ts** - Pricing page interactions
2. **subscription-checkout.spec.ts** - Checkout flow
3. **calculator-usage.spec.ts** - Calculator usage scenarios
4. **tier-limits.spec.ts** - Tier limit enforcement

---

## 12. Migration Strategy

### 12.1 Database Migration

1. **Phase 1: Schema Updates**
   - Add Subscription and CalculatorUsage models
   - Update User and Order models
   - Run migrations in development
   - Test migrations

2. **Phase 2: Data Migration**
   - Migrate existing users (assign free tier or basic tier)
   - Convert existing orders if needed
   - Set up default subscription configurations

### 12.2 Code Migration

1. **Phase 1: Foundation**
   - Create subscription constants and types
   - Set up subscription service
   - Create database models
   - Set up Stripe integration

2. **Phase 2: Core Features**
   - Build calculator components
   - Implement usage tracking
   - Create subscription management UI
   - Set up feature gates

3. **Phase 3: Integration**
   - Update checkout flow
   - Integrate webhooks
   - Update admin dashboard
   - Add API routes

4. **Phase 4: Polish**
   - Update all content
   - Apply SaaS design updates
   - Add analytics
   - Performance optimization

### 12.3 Deployment Plan

1. **Pre-deployment**
   - Set up Stripe products and prices
   - Configure environment variables
   - Test in staging environment
   - Set up monitoring

2. **Deployment**
   - Deploy database migrations
   - Deploy application code
   - Verify webhook endpoints
   - Monitor for errors

3. **Post-deployment**
   - Verify subscription creation
   - Test calculator functionality
   - Monitor usage tracking
   - Collect user feedback

---

## Implementation Checklist

### Database & Backend
- [ ] Create Subscription model in Prisma schema
- [ ] Create CalculatorUsage model in Prisma schema
- [ ] Update User model with subscription relationship
- [ ] Update Order model for subscription orders
- [ ] Run database migrations
- [ ] Generate Prisma client

### Subscription System
- [ ] Create subscription constants file
- [ ] Create subscription types
- [ ] Build subscription service
- [ ] Create subscription API routes
- [ ] Implement Stripe subscription checkout
- [ ] Set up Stripe webhook handler
- [ ] Create subscription management UI

### Calculator Application
- [ ] Create calculator page route
- [ ] Build mortgage calculator component
- [ ] Build loan calculator component
- [ ] Build investment calculator component
- [ ] Build retirement calculator component
- [ ] Build custom calculator (Enterprise)
- [ ] Create calculator service
- [ ] Implement usage tracking
- [ ] Create calculator API routes

### UI Components
- [ ] Create pricing page
- [ ] Build pricing card components
- [ ] Create feature comparison table
- [ ] Build tier badge component
- [ ] Build usage meter component
- [ ] Create feature gate component
- [ ] Build upgrade prompt component
- [ ] Update navigation bar
- [ ] Update footer

### User Dashboard
- [ ] Update account page with new tabs
- [ ] Create subscription management tab
- [ ] Create usage dashboard tab
- [ ] Create calculator interface tab
- [ ] Update profile tab

### Admin Dashboard
- [ ] Create subscriptions admin page
- [ ] Build subscription list component
- [ ] Build subscription analytics component
- [ ] Update admin dashboard metrics
- [ ] Update customer view with subscription info

### Content & Branding
- [ ] Update homepage content
- [ ] Create features page
- [ ] Create about page
- [ ] Update FAQ content
- [ ] Update footer constants
- [ ] Update environment variable defaults
- [ ] Update SEO metadata

### Testing
- [ ] Write unit tests for calculator service
- [ ] Write unit tests for subscription service
- [ ] Write integration tests for subscription flow
- [ ] Write E2E tests for pricing page
- [ ] Write E2E tests for calculator usage

### Deployment
- [ ] Set up Stripe products and prices
- [ ] Configure environment variables
- [ ] Test in staging
- [ ] Deploy database migrations
- [ ] Deploy application
- [ ] Verify webhooks
- [ ] Monitor and fix issues

---

## Environment Variables Required

Add to `.env`:

```bash
# Stripe Subscription Prices
STRIPE_PRICE_ID_BASIC=price_xxxxx
STRIPE_PRICE_ID_PRO=price_xxxxx
STRIPE_PRICE_ID_ENTERPRISE=price_xxxxx

# Stripe Webhook Secret
STRIPE_WEBHOOK_SECRET=whsec_xxxxx

# Subscription Settings
SUBSCRIPTION_TRIAL_DAYS=14
SUBSCRIPTION_GRACE_PERIOD_DAYS=3
```

---

## Key Design Principles

1. **Reusability**: All components should be content-agnostic and easily customizable
2. **Tier-Based Access**: Clear feature differentiation between tiers
3. **Usage Transparency**: Users always know their usage status
4. **Smooth Upgrades**: Easy upgrade/downgrade flow
5. **Professional UI**: Modern SaaS aesthetic throughout
6. **Performance**: Fast calculations and responsive UI
7. **Security**: Proper access control and data protection

---

## Future Enhancements (Post-MVP)

1. Annual billing option (discounted)
2. Team/organization subscriptions
3. White-label options (Enterprise)
4. API access with rate limits
5. Custom calculator builder (Enterprise)
6. Calculation templates library
7. Export to more formats
8. Email reports
9. Calculation sharing/collaboration
10. Mobile app

---

## Notes

- All content should be easily replaceable via constants/config files
- Calculator logic should be modular and extensible
- Subscription system should support future tier additions
- UI components should follow design system for consistency
- All API routes should have proper error handling and validation
- Usage tracking should be efficient and not impact performance
- Webhook handling should be idempotent and handle edge cases

---

## Estimated Timeline

- **Phase 1 (Foundation)**: 1-2 weeks
- **Phase 2 (Core Features)**: 2-3 weeks
- **Phase 3 (Integration)**: 1-2 weeks
- **Phase 4 (Polish)**: 1 week
- **Testing & QA**: 1 week
- **Total**: 6-9 weeks

---

*This plan is comprehensive and designed to transform the template into a production-ready SaaS calculator application. Each section should be implemented systematically, with testing at each phase.*

