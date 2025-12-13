# UI Hierarchy Analysis - Domain Swap (Calculator SaaS → new domain)

## Overview
This document lists all UI routes and components in the application, identifying which ones need to be changed when converting from a **Calculator SaaS** to a **new domain** (lead gen is just an example).

**Legend:**
- 🔴 **MAJOR CHANGES REQUIRED** - Calculator-specific, needs complete replacement
- 🟡 **MODERATE CHANGES** - Contains calculator references, needs content updates
- 🟢 **MINOR CHANGES** - May need text/copy updates but structure is fine
- ⚪ **NO CHANGES** - Generic/reusable, no calculator-specific content

---

## 1. Public Routes (No Authentication Required)

### `/` - Homepage (Landing Page)
**File:** `project/app/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Components:**
- Hero section with calculator-focused messaging
- Features section highlighting calculator types
- Trust indicators (may be reusable)
- CTA buttons (reusable structure)

**Changes Needed:**
- Replace calculator hero messaging with lead gen value proposition
- Update features to showcase lead gen capabilities (forms, CRM integration, analytics)
- Change icons from Calculator/TrendingUp to Lead/User icons
- Update CTAs to reflect lead gen focus

---

### `/pricing` - Pricing Page
**File:** `project/app/(public)/pricing/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Components:**
- `PricingInteractive` component
- FAQ section (may reference calculator limits)
- CTA section

**Changes Needed:**
- Update pricing tiers to reflect lead gen features (leads/month, form submissions, etc.)
- Replace calculator usage limits with lead gen limits
- Update FAQ answers to remove calculator-specific references
- Modify tier descriptions (Basic/Pro/Enterprise) for lead gen context

**Related Files:**
- `project/app/(public)/pricing/components/pricing-interactive.tsx` - 🔴 **MAJOR CHANGES** (calculator usage limits → lead gen limits)

---

### `/features` - Features Page
**File:** `project/app/(public)/features/page.tsx`

**Status:** 🔴 **MAJOR CHANGES**

**Components:**
- Calculator features section (mortgage, loan, investment, retirement)
- Platform features (export, security, access, history)
- Use cases section (real estate, financial advisors, etc.)

**Changes Needed:**
- **COMPLETE REPLACEMENT** of calculator features section
  - Remove: Mortgage, Loan, Investment, Retirement calculators
  - Add: Lead capture forms, CRM integration, Lead scoring, Analytics dashboards
- Update platform features:
  - Export → Lead export (CSV, CRM sync)
  - Security → Same (reusable)
  - Access → Same structure, different context
  - History → Lead history instead of calculation history
- Replace use cases:
  - Real estate → Real estate lead gen
  - Financial advisors → Service-based businesses
  - Small business → E-commerce lead gen
  - Personal finance → B2B lead gen

---

### `/faq` - FAQ Page
**File:** `project/app/(public)/faq/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Components:**
- FAQ accordion
- FAQ categories
- FAQ search

**Changes Needed:**
- Review and update FAQ content to remove calculator references
- Add lead gen-specific FAQs (form customization, lead quality, integration options)
- Update categories if calculator-specific categories exist

**Related Files:**
- `project/app/(public)/faq/components/faq-accordion.tsx` - ⚪ **NO CHANGES** (generic component)
- `project/app/(public)/faq/components/faq-categories.tsx` - 🟡 **MODERATE CHANGES** (content)
- `project/app/(public)/faq/components/faq-search.tsx` - ⚪ **NO CHANGES** (generic)

---

### `/contact` - Contact Page
**File:** `project/app/(public)/contact/page.tsx`

**Status:** 🟢 **MINOR CHANGES**

**Components:**
- Contact form
- Contact info
- Thank you dialog

**Changes Needed:**
- May need minor copy updates if calculator-specific messaging exists
- Structure is generic and reusable

**Related Files:**
- `project/app/(public)/contact/components/contact-form.tsx` - 🟢 **MINOR CHANGES**
- `project/app/(public)/contact/components/contact-info.tsx` - ⚪ **NO CHANGES**
- `project/app/(public)/contact/components/thank-you-dialog.tsx` - ⚪ **NO CHANGES**

---

### `/about` - About Page
**File:** `project/app/(public)/about/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Changes Needed:**
- Update company story/mission to reflect lead gen focus
- Remove calculator-specific achievements
- Update team/values if calculator-focused

---

### `/privacy` - Privacy Page
**File:** `project/app/(public)/privacy/page.tsx`

**Status:** 🟢 **MINOR CHANGES**

**Changes Needed:**
- Update data collection descriptions (calculator data → lead data)
- May need to add lead data handling specifics

---

### `/terms` - Terms Page
**File:** `project/app/(public)/terms/page.tsx`

**Status:** 🟢 **MINOR CHANGES**

**Changes Needed:**
- Update service descriptions
- Review calculator-specific terms and replace with lead gen terms

---

## 2. Authentication Routes

### `/sign-in` - Sign In Page
**File:** `project/app/(customer)/(auth)/sign-in/page.tsx`

**Status:** ⚪ **NO CHANGES**

**Changes Needed:**
- Generic authentication, no calculator-specific content

---

### `/sign-up` - Sign Up Page
**File:** `project/app/(customer)/(auth)/sign-up/page.tsx`

**Status:** 🟢 **MINOR CHANGES**

**Changes Needed:**
- May have calculator-focused marketing copy that needs updating
- Structure is generic

---

## 3. Customer Routes (Authentication Required)

### `/calculator` - Calculator Page ⚠️ **CORE CALCULATOR ROUTE**
**File:** `project/app/(customer)/(main)/calculator/page.tsx`

**Status:** 🔴 **MAJOR CHANGES - CONSIDER REPLACING ENTIRE ROUTE**

**Components:**
- `CalculatorInteractive` - Main calculator interface
- Calculator type selection
- Usage stats display

**Changes Needed:**
- **OPTION 1: Replace entire route** - Convert to `/leads` or `/dashboard` for lead gen
- **OPTION 2: Repurpose** - Transform calculator interface into lead form builder or lead management dashboard

**Related Files (ALL NEED MAJOR CHANGES):**
- `project/app/(customer)/(main)/calculator/components/calculator-interactive.tsx` - 🔴 **MAJOR CHANGES**
- `project/app/(customer)/(main)/calculator/components/calculator-component-map.tsx` - 🔴 **MAJOR CHANGES** (remove calculator components)
- `project/app/(customer)/(main)/calculator/components/mortgage-calculator.tsx` - 🔴 **DELETE**
- `project/app/(customer)/(main)/calculator/components/loan-calculator.tsx` - 🔴 **DELETE**
- `project/app/(customer)/(main)/calculator/components/investment-calculator.tsx` - 🔴 **DELETE**
- `project/app/(customer)/(main)/calculator/components/retirement-calculator.tsx` - 🔴 **DELETE**
- `project/app/(customer)/(main)/calculator/components/calculator-input.tsx` - 🔴 **MAJOR CHANGES** (repurpose for form inputs)
- `project/app/(customer)/(main)/calculator/actions.ts` - 🔴 **MAJOR CHANGES** (calculation actions → lead actions)

---

### `/account` - Account Page
**File:** `project/app/(customer)/(main)/account/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Components:**
- `AccountInteractive` - Main account interface with tabs
- `ProfileEditor` - User profile management
- `SubscriptionManagement` - Subscription controls
- `UsageDashboard` - **CALCULATOR-SPECIFIC** ⚠️
- `CalculatorInterface` - **CALCULATOR-SPECIFIC** ⚠️
- `OrdersView` - Order history (may be reusable)

**Changes Needed:**
- Remove or replace `CalculatorInterface` tab
- Replace `UsageDashboard` with Lead Analytics Dashboard
- Update tab labels and icons
- `ProfileEditor` - ⚪ **NO CHANGES** (generic)
- `SubscriptionManagement` - 🟡 **MODERATE CHANGES** (update feature descriptions)

**Related Files:**
- `project/app/(customer)/(main)/account/components/account-interactive.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/(customer)/(main)/account/components/calculator-interface.tsx` - 🔴 **DELETE OR REPLACE**
- `project/app/(customer)/(main)/account/components/usage-dashboard.tsx` - 🔴 **MAJOR CHANGES** (calculator usage → lead analytics)
- `project/app/(customer)/(main)/account/components/profile-editor.tsx` - ⚪ **NO CHANGES**
- `project/app/(customer)/(main)/account/components/subscription-management.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/(customer)/(main)/account/components/orders-view.tsx` - 🟢 **MINOR CHANGES** (if orders are still relevant)

---

### `/checkout` - Checkout Page
**File:** `project/app/(customer)/(main)/checkout/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Components:**
- `CheckoutInteractive` - Main checkout interface
- `SubscriptionCheckout` - Subscription purchase
- `OrderCheckout` - One-time purchase

**Changes Needed:**
- Update feature descriptions in checkout flow
- Replace calculator usage limits with lead gen limits
- Update tier descriptions

**Related Files:**
- `project/app/(customer)/(main)/checkout/components/checkout-interactive.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/(customer)/(main)/checkout/components/subscription-checkout.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/(customer)/(main)/checkout/components/order-checkout.tsx` - 🟡 **MODERATE CHANGES**

---

### `/payment/success` - Payment Success Page
**File:** `project/app/(customer)/(main)/payment/success/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Components:**
- `PaymentSuccessInteractive` - Success confirmation
- `SubscriptionSuccess` - Subscription confirmation
- `OrderSuccess` - Order confirmation

**Changes Needed:**
- Update success messaging to reflect lead gen features
- Update next steps (e.g., "Start capturing leads" instead of "Start calculating")

**Related Files:**
- `project/app/(customer)/(main)/payment/success/components/payment-success-interactive.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/(customer)/(main)/payment/success/components/subscription-success.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/(customer)/(main)/payment/success/components/order-success.tsx` - 🟡 **MODERATE CHANGES**

---

### `/payment/cancel` - Payment Cancel Page
**File:** `project/app/(customer)/(main)/payment/cancel/page.tsx`

**Status:** 🟢 **MINOR CHANGES**

**Changes Needed:**
- Minor copy updates if calculator-specific

---

### `/payment` - Payment Status Page
**File:** `project/app/(customer)/(main)/payment/page.tsx`

**Status:** 🟢 **MINOR CHANGES**

**Changes Needed:**
- Generic payment handling, minor updates if needed

---

### `/orders` - Orders Page
**File:** `project/app/(customer)/(main)/orders/page.tsx`

**Status:** 🟢 **MINOR CHANGES**

**Components:**
- `OrdersView` - Order list and details
- `OrderDetailModal` - Order details modal

**Changes Needed:**
- If orders are still relevant for lead gen (e.g., one-time lead packages), keep structure
- Update order descriptions if calculator-specific

**Related Files:**
- `project/app/(customer)/(main)/orders/components/orders-view.tsx` - 🟢 **MINOR CHANGES**
- `project/app/(customer)/(main)/orders/components/order-detail-modal.tsx` - 🟢 **MINOR CHANGES**

---

## 4. Admin Routes

### `/admin/dashboard` - Admin Dashboard
**File:** `project/app/admin/dashboard/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Components:**
- `DashboardView` - Main dashboard
- `RecentOrdersList` - Recent orders widget
- Analytics widgets (may show calculator usage)

**Changes Needed:**
- Replace calculator usage analytics with lead gen analytics
- Update metrics (calculations → leads, usage → conversions)
- Update charts and graphs

**Related Files:**
- `project/app/admin/dashboard/components/dashboard-view.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/admin/dashboard/components/recent-orders-list.tsx` - 🟢 **MINOR CHANGES**

---

### `/admin/customers` - Customer Management
**File:** `project/app/admin/customers/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Components:**
- `CustomersView` - Customer list
- `CustomersList` - Customer table
- `EditCustomerModal` - Customer editing

**Changes Needed:**
- Update customer metrics (remove calculator usage, add lead metrics)
- Update filters and search if calculator-specific

**Related Files:**
- `project/app/admin/customers/components/customers-view.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/admin/customers/components/customers-list.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/admin/customers/components/edit-customer-modal.tsx` - 🟢 **MINOR CHANGES**

---

### `/admin/orders` - Order Management
**File:** `project/app/admin/orders/page.tsx`

**Status:** 🟢 **MINOR CHANGES**

**Components:**
- `OrdersView` - Order management interface
- `OrdersList` - Order table
- `OrderForm` - Order creation/editing

**Changes Needed:**
- Update order types if calculator-specific products exist
- Structure is generic and reusable

**Related Files:**
- `project/app/admin/orders/components/orders-view.tsx` - 🟢 **MINOR CHANGES**
- `project/app/admin/orders/components/orders-list.tsx` - 🟢 **MINOR CHANGES**
- `project/app/admin/orders/components/order-form.tsx` - 🟢 **MINOR CHANGES**

---

### `/admin/subscriptions` - Subscription Management
**File:** `project/app/admin/subscriptions/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Components:**
- `SubscriptionsView` - Subscription list
- `SubscriptionsList` - Subscription table
- `SubscriptionAnalytics` - Subscription analytics

**Changes Needed:**
- Update analytics to show lead gen metrics instead of calculator usage
- Update subscription details if calculator-specific

**Related Files:**
- `project/app/admin/subscriptions/components/subscriptions-view.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/admin/subscriptions/components/subscriptions-list.tsx` - 🟢 **MINOR CHANGES**
- `project/app/admin/subscriptions/components/subscription-analytics.tsx` - 🔴 **MAJOR CHANGES** (calculator usage → lead metrics)

---

### `/admin/contactmessages` - Contact Messages
**File:** `project/app/admin/contactmessages/page.tsx`

**Status:** ⚪ **NO CHANGES**

**Changes Needed:**
- Generic contact message management, no calculator-specific content

---

### `/admin/settings` - Admin Settings
**File:** `project/app/admin/settings/page.tsx`

**Status:** 🟢 **MINOR CHANGES**

**Changes Needed:**
- Review for calculator-specific settings
- Most settings should be generic

---

### `/admin/developer` - Developer Tools
**File:** `project/app/admin/developer/page.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Changes Needed:**
- Update API documentation if calculator-specific endpoints exist
- Review developer tools for calculator-specific features

---

## 5. Shared Components

### Navigation
**File:** `project/shared/components/layout/navbar.tsx`

**Status:** 🟡 **MODERATE CHANGES**

**Changes Needed:**
- Update navigation links:
  - `/calculator` → `/leads` or `/dashboard`
  - Update link labels ("Calculator" → "Leads" or "Dashboard")
- Update logo/branding if calculator-specific

---

### Footer
**File:** `project/shared/components/layout/footer.tsx` (if exists)

**Status:** 🟢 **MINOR CHANGES**

**Changes Needed:**
- Update links and descriptions if calculator-specific

---

### Page Layout
**File:** `project/shared/components/layout/page-layout.tsx`

**Status:** ⚪ **NO CHANGES**

**Changes Needed:**
- Generic layout wrapper, no changes needed

---

## 6. Feature Components (Calculator-Specific)

### Calculator Service & Logic
**Files:**
- `project/features/calculator/constants/calculator.constants.ts` - 🔴 **DELETE OR REPLACE**
- `project/features/calculator/services/calculator-service.ts` - 🔴 **DELETE OR REPLACE**
- `project/features/calculator/types/calculator.types.ts` - 🔴 **DELETE OR REPLACE**
- `project/features/calculator/hooks/use-calculator.ts` - 🔴 **DELETE OR REPLACE**
- `project/features/calculator/validation/calculator-validation.ts` - 🔴 **DELETE OR REPLACE**

**Status:** 🔴 **MAJOR CHANGES - ENTIRE FEATURE MODULE**

**Changes Needed:**
- **ENTIRE CALCULATOR FEATURE MODULE** needs replacement
- Replace with lead gen feature module:
  - Lead capture forms
  - Lead validation
  - Lead scoring
  - Lead management hooks
  - Lead analytics

---

### Usage Tracking Components
**Files:**
- `project/shared/components/saas/UsageMeter.tsx` - 🟡 **MODERATE CHANGES**

**Status:** 🟡 **MODERATE CHANGES**

**Changes Needed:**
- Repurpose from calculator usage to lead gen usage
- Update labels and context (calculations → leads)
- Structure is reusable

---

### Subscription Components
**Files:**
- `project/app/(customer)/(main)/_components/subscriptions/feature-gate.tsx` - 🟡 **MODERATE CHANGES**
- `project/app/(customer)/(main)/_components/subscriptions/upgrade-prompt.tsx` - 🟡 **MODERATE CHANGES**

**Status:** 🟡 **MODERATE CHANGES**

**Changes Needed:**
- Update feature descriptions in upgrade prompts
- Replace calculator-specific feature names
- Structure is generic and reusable

---

## 7. “Domain glue” endpoints (workflow surface)

### Calculator workflow endpoints (THIS repo uses server actions)
**Status:** 🔴 **REPLACE**

**Reality check:** this repo’s calculator flow is primarily implemented via:
- Server actions: `project/app/(customer)/(main)/calculator/actions.ts`
- DB services: `project/shared/services/db/services/calculator-service.ts`
- Prisma model: `CalculatorUsage`

**Domain swap (example: lead gen):**
- Replace those calculator actions/services with new-domain actions/services (forms/leads/etc.)
- If you prefer REST endpoints, add them explicitly (e.g. `/api/leads/submit`, `/api/customer/leads`, `/api/admin/analytics/*`)

---

### Customer API
**File:** `project/app/api/customer/profile/route.ts`

**Status:** 🟢 **MINOR CHANGES**

**Changes Needed:**
- Review for calculator-specific fields
- Most should be generic

---

### Admin API
**Files:**
- `project/app/api/admin/subscriptions/analytics/route.ts` - 🔴 **MAJOR CHANGES**
- Other admin routes - 🟡 **MODERATE CHANGES**

**Changes Needed:**
- Update analytics endpoints to return lead metrics instead of calculator usage
- Review all admin endpoints for calculator-specific data

---

## Summary by Change Category

### 🔴 MAJOR CHANGES REQUIRED (Delete/Replace)
1. **Calculator Route** (`/calculator`) - Entire route and all components
2. **Calculator Feature Module** - All calculator logic, services, types
3. **Calculator Components** - All 4 calculator components (mortgage, loan, investment, retirement)
4. **Calculator Interface** - In account page
5. **Usage Dashboard** - Calculator usage tracking
6. **Calculator workflow endpoints** - server actions + services + persistence
7. **Calculator Constants** - Calculator configuration
8. **Features Page** - Calculator features section

### 🟡 MODERATE CHANGES (Content Updates)
1. **Homepage** - Hero and features messaging
2. **Pricing Page** - Tier descriptions and limits
3. **Features Page** - Platform features and use cases
4. **Account Page** - Tabs and interface
5. **Checkout Pages** - Feature descriptions
6. **Payment Success** - Success messaging
7. **Admin Dashboard** - Analytics and metrics
8. **Admin Subscriptions** - Analytics
9. **Admin Customers** - Metrics display
10. **Navigation** - Links and labels
11. **Subscription Components** - Feature descriptions

### 🟢 MINOR CHANGES (Copy/Text Updates)
1. **FAQ Page** - Content review
2. **About Page** - Company story
3. **Privacy/Terms** - Service descriptions
4. **Sign-up Page** - Marketing copy
5. **Contact Page** - Minor copy
6. **Orders Pages** - Descriptions
7. **Admin Settings** - Review settings

### ⚪ NO CHANGES (Generic/Reusable)
1. **Authentication Pages** - Generic auth
2. **Contact Form** - Generic form
3. **Page Layout** - Generic wrapper
4. **Admin Contact Messages** - Generic management
5. **Generic UI Components** - Buttons, cards, modals, etc.

---

## Recommended Conversion Strategy

1. **Phase 1: Remove Calculator Core**
   - Delete calculator route and components
   - Remove calculator feature module
   - Remove calculator API endpoints

2. **Phase 2: Replace with Lead Gen Core**
   - Create lead capture forms
   - Build lead management dashboard
   - Implement lead analytics

3. **Phase 3: Update Content**
   - Update all marketing pages (home, features, pricing)
   - Update account and admin dashboards
   - Update navigation and shared components

4. **Phase 4: Update Data Models**
   - Replace calculator usage tracking with lead tracking
   - Update subscription tiers for lead gen limits
   - Update analytics schemas

---

**Last Updated:** Based on current codebase structure
**Next Steps:** Review specific files and create detailed migration plan for each component
