# Customization Guide - Adapting CalcPro for Your SaaS

## Overview

This guide explains how to transform CalcPro's financial calculator SaaS into **your own SaaS application** while preserving the robust subscription, payment, authentication, and admin infrastructure.

**What You Keep:**
- ✅ Subscription system (Basic/Pro/Enterprise tiers)
- ✅ Firebase Authentication
- ✅ Stripe payment processing
- ✅ Admin dashboard
- ✅ User accounts & profiles
- ✅ Usage tracking & limits
- ✅ Database architecture (Prisma + Firestore separation)

**What You Change:**
- 🎨 Branding & theme
- 🔧 Core functionality (replace calculators with your features)
- 📝 Content & copy
- 🏗️ Feature-specific models

---

## Table of Contents

1. [Quick Start: Brand Customization](#quick-start-brand-customization)
2. [Replacing Core Functionality](#replacing-core-functionality)
3. [Database Schema Changes](#database-schema-changes)
4. [Feature Gating & Usage Limits](#feature-gating--usage-limits)
5. [UI Theme Customization](#ui-theme-customization)
6. [Content Updates](#content-updates)

---

## Quick Start: Brand Customization

### Step 1: Update Brand Identity

**Files to modify:**

1. **`project/app/manifest.ts`** - PWA manifest (app name, icons)
2. **`project/app/layout.tsx`** - SEO metadata
3. **`public/logo.png`** - Replace logo
4. **`public/icon.png`** - Replace icon/favicon

**Example - Rename from CalcPro to "AIWriter Pro":**

```typescript
// app/manifest.ts
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AIWriter Pro - AI Writing Assistant",  // ← Change
    short_name: "AIWriter Pro",                   // ← Change
    description: "Professional AI-powered content generation", // ← Change
    // ... rest stays same
  };
}

// app/layout.tsx
export const metadata: Metadata = {
  title: "AIWriter Pro - AI Writing Assistant",  // ← Change
  description: "Generate high-quality content with AI", // ← Change
  // ... rest stays same
};
```

---

### Step 2: Update Color Theme

**Files to modify:**

1. **`project/app/globals.css`** - CSS variables
2. **`project/tailwind.config.ts`** - Tailwind colors

**Example - Change from teal/blue to purple/pink:**

```css
/* app/globals.css */
@layer base {
  :root {
    --primary: 280 100% 70%;        /* Purple */
    --primary-foreground: 0 0% 100%;
    --gradient-from: 280 100% 70%;  /* Purple */
    --gradient-via: 320 100% 75%;   /* Pink */
    --gradient-to: 340 100% 80%;    /* Light pink */
    /* ... */
  }
}
```

```typescript
// tailwind.config.ts
const config: Config = {
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "hsl(280, 100%, 70%)",  // Purple
          foreground: "hsl(0, 0%, 100%)",
        },
        // ... rest of config
      },
    },
  },
};
```

---

## Replacing Core Functionality

### Step 1: Identify What to Replace

**CalcPro's Core Feature:** Financial Calculators (mortgage, loan, investment, retirement)

**Files to Review:**

```
project/features/calculator/
├── services/calculator-service.ts    ← Core calculation logic
├── types/calculator.types.ts         ← Type definitions
├── hooks/use-calculator.ts           ← Client-side hook
└── components/                       ← Calculator UI components

project/app/api/calculator/
├── calculate/route.ts                ← Main API endpoint
├── usage/route.ts                    ← Usage tracking (KEEP)
├── types/route.ts                    ← Available types endpoint
└── history/route.ts                  ← Usage history (KEEP)
```

---

### Step 2: Create Your Feature Structure

**Example: Replace calculators with "AI Content Generator"**

#### A. Create Feature Directory

```
project/features/content-generator/
├── services/
│   └── generator-service.ts         ← Your core logic
├── types/
│   └── generator.types.ts           ← Your types
├── hooks/
│   └── use-generator.ts             ← Client hook
└── components/
    └── generator-interface.tsx      ← Main UI
```

#### B. Define Your Types

```typescript
// features/content-generator/types/generator.types.ts
export type ContentType = 'blog' | 'email' | 'social' | 'ad-copy';

export interface GeneratorInputs {
  type: ContentType;
  topic: string;
  tone: 'professional' | 'casual' | 'friendly';
  length: number; // word count
}

export interface GeneratorResult {
  content: string;
  wordCount: number;
  generatedAt: Date;
}
```

#### C. Implement Core Service

```typescript
// features/content-generator/services/generator-service.ts
export class ContentGeneratorService {
  static async generateContent(inputs: GeneratorInputs): Promise<GeneratorResult> {
    // Your AI logic here (OpenAI API, etc.)
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: `Generate ${inputs.type} content in ${inputs.tone} tone` },
          { role: 'user', content: inputs.topic },
        ],
        max_tokens: inputs.length * 1.5,
      }),
    });

    const data = await response.json();
    const content = data.choices[0].message.content;

    return {
      content,
      wordCount: content.split(' ').length,
      generatedAt: new Date(),
    };
  }
}
```

#### D. Create API Endpoint

```typescript
// app/api/content/generate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/shared/middleware/auth-middleware';
import { ContentGeneratorService } from '@/features/content-generator/services/generator-service';
import { prisma } from '@/shared/services/db/prisma';
import { SUBSCRIPTION_TIER_CONFIG } from '@/shared/constants/subscription.constants';

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { type, topic, tone, length } = await request.json();

  // Check subscription tier
  const stripeRole = authResult.firebaseUser.stripeRole as string;
  if (!stripeRole) {
    return NextResponse.json(
      { error: 'Active subscription required' },
      { status: 403 }
    );
  }

  // Check monthly usage limit (using existing usage tracking system)
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const tierConfig = SUBSCRIPTION_TIER_CONFIG[stripeRole];
  const usageLimit = tierConfig.features.maxCalculationsPerMonth; // Rename this in constants

  const usageCount = await prisma.calculatorUsage.count({
    where: {
      userId: authResult.user.id,
      createdAt: { gte: startOfMonth },
    },
  });

  if (usageLimit !== -1 && usageCount >= usageLimit) {
    return NextResponse.json(
      { error: 'Monthly generation limit reached' },
      { status: 403 }
    );
  }

  // Generate content
  const result = await ContentGeneratorService.generateContent({
    type,
    topic,
    tone,
    length,
  });

  // Track usage (reuse CalculatorUsage model or rename it)
  await prisma.calculatorUsage.create({
    data: {
      userId: authResult.user.id,
      calculationType: type, // Rename field to 'featureType' or 'generationType'
      inputData: { topic, tone, length },
      resultData: { wordCount: result.wordCount },
      calculationTime: 0, // Or track API response time
    },
  });

  return NextResponse.json({ result });
}
```

---

## Database Schema Changes

### Update Prisma Schema

**Files to modify:** `project/infrastructure/database/prisma/schema.prisma`

#### Option 1: Rename Existing Models

```prisma
// Rename CalculatorUsage → FeatureUsage
model FeatureUsage {
  id              String    @id @default(uuid())
  userId          String    @map("user_id")
  user            User      @relation(fields: [userId], references: [id])
  
  // Rename fields to be generic
  featureType     String    @map("feature_type")    // 'blog', 'email', 'social', 'ad-copy'
  inputData       Json      @map("input_data")
  resultData      Json      @map("result_data")
  processingTime  Int       @map("processing_time") // milliseconds
  
  createdAt       DateTime  @default(now()) @map("created_at")
  
  @@index([userId, createdAt])
  @@index([userId, featureType, createdAt])
  @@map("feature_usage")  // ← Change table name
}
```

#### Option 2: Add New Models (Keep Old for Migration)

```prisma
// Keep CalculatorUsage for historical data
model CalculatorUsage {
  // ... existing
}

// Add new model for your feature
model ContentGeneration {
  id              String    @id @default(uuid())
  userId          String    @map("user_id")
  user            User      @relation(fields: [userId], references: [id])
  
  contentType     String    @map("content_type")
  topic           String
  tone            String
  wordCount       Int       @map("word_count")
  content         String    @db.Text
  
  createdAt       DateTime  @default(now()) @map("created_at")
  
  @@index([userId, createdAt])
  @@map("content_generation")
}
```

**Run Migration:**

```bash
cd project
npx prisma migrate dev --name rename-calculator-to-feature
```

---

## Feature Gating & Usage Limits

### Update Subscription Constants

**File:** `project/shared/constants/subscription.constants.ts`

```typescript
export const SUBSCRIPTION_TIER_CONFIG = {
  basic: {
    name: 'Basic',
    price: 10,
    stripePriceId: 'price_xxx',
    billingCycle: 'monthly' as const,
    features: {
      // Rename from maxCalculationsPerMonth
      maxGenerationsPerMonth: 50,           // ← Change limit name
      contentTypes: ['blog', 'email'],      // ← Change feature list
      exportFormats: ['txt', 'pdf'],
      supportLevel: 'email',
      apiAccess: false,
      customBranding: false,
    },
  },
  pro: {
    name: 'Pro',
    price: 25,
    stripePriceId: 'price_yyy',
    billingCycle: 'monthly' as const,
    features: {
      maxGenerationsPerMonth: 500,
      contentTypes: ['blog', 'email', 'social', 'ad-copy'], // All types
      exportFormats: ['txt', 'pdf', 'docx'],
      supportLevel: 'priority',
      apiAccess: true,
      customBranding: false,
    },
  },
  enterprise: {
    name: 'Enterprise',
    price: 100,
    stripePriceId: 'price_zzz',
    billingCycle: 'monthly' as const,
    features: {
      maxGenerationsPerMonth: -1, // Unlimited
      contentTypes: ['blog', 'email', 'social', 'ad-copy'],
      exportFormats: ['txt', 'pdf', 'docx', 'html'],
      supportLevel: 'dedicated',
      apiAccess: true,
      customBranding: true,
    },
  },
} as const;

// Update helper function
export function tierHasContentType(tier: SubscriptionTier, contentType: string): boolean {
  const config = SUBSCRIPTION_TIER_CONFIG[tier];
  return config.features.contentTypes.includes(contentType);
}
```

---

## UI Theme Customization

### Landing Page

**File:** `project/app/page.tsx`

Replace calculator-specific content:

```typescript
// Before (CalcPro)
<h1>Financial Calculator Suite</h1>
<p>Mortgage, loan, investment calculators</p>

// After (AIWriter Pro)
<h1>AI-Powered Content Generation</h1>
<p>Blog posts, emails, social media, and ad copy</p>
```

### Pricing Page

**File:** `project/app/(public)/pricing/page.tsx`

Update feature lists:

```typescript
// Before
const features = {
  basic: ['50 calculations/month', 'Mortgage & Loan calculators'],
  pro: ['500 calculations/month', 'All calculator types'],
  // ...
};

// After
const features = {
  basic: ['50 generations/month', 'Blog & Email content'],
  pro: ['500 generations/month', 'All content types + API access'],
  // ...
};
```

### Account Page

**File:** `project/app/(customer)/(main)/account/page.tsx`

Replace calculator interface:

```typescript
// Before
import { CalculatorInterface } from '@/features/account/components/calculator-interface';

<TabsContent value="calculator">
  <CalculatorInterface />
</TabsContent>

// After
import { GeneratorInterface } from '@/features/account/components/generator-interface';

<TabsContent value="generator">
  <GeneratorInterface />
</TabsContent>
```

---

## Content Updates

### FAQ Page

**File:** `project/features/faq/data/faq-data.ts`

```typescript
// Replace calculator FAQs with your feature FAQs
export const faqCategories: FAQCategory[] = [
  {
    id: 'content-generation',
    name: 'Content Generation',
    icon: '✍️',
    faqs: [
      {
        id: 1,
        question: 'How does AI content generation work?',
        answer: 'Our AI uses GPT-4 to generate high-quality content based on your topic and preferences.',
      },
      // ... more FAQs
    ],
  },
  // ... more categories
];
```

### Contact Page

**File:** `project/app/(public)/contact/page.tsx`

Update contact reasons if needed (minimal changes required).

---

## Migration Checklist

### Phase 1: Brand & Theme (1-2 hours)
- [ ] Update `app/manifest.ts` with new app name
- [ ] Update `app/layout.tsx` metadata
- [ ] Replace logo/icon in `public/`
- [ ] Customize colors in `app/globals.css`
- [ ] Update Tailwind config if needed

### Phase 2: Core Feature (4-8 hours)
- [ ] Create new feature directory (`features/your-feature/`)
- [ ] Define TypeScript types
- [ ] Implement core service logic
- [ ] Create API endpoint (`app/api/your-feature/`)
- [ ] Reuse usage tracking logic
- [ ] Test feature with existing subscription system

### Phase 3: Database (2-4 hours)
- [ ] Update Prisma schema (rename or add models)
- [ ] Run migrations
- [ ] Update API routes to use new schema
- [ ] Test database queries

### Phase 4: UI Updates (4-6 hours)
- [ ] Update landing page content
- [ ] Update pricing page features
- [ ] Replace account page calculator tab
- [ ] Update FAQ content
- [ ] Update any calculator references in navbar/footer

### Phase 5: Subscription Config (1-2 hours)
- [ ] Update `subscription.constants.ts` feature names
- [ ] Update tier limits and features
- [ ] Test feature gating with all tiers

---

## What You Don't Need to Change

**Keep these as-is (they're universal for any SaaS):**

1. **Authentication System**
   - `features/auth/` - Firebase auth works for any SaaS
   - `shared/middleware/auth-middleware.ts` - Generic auth

2. **Subscription Management**
   - `features/subscriptions/` - Tier system is universal
   - `app/api/subscriptions/` - Stripe integration is generic

3. **Payment Processing**
   - `features/payments/` - Works for any SaaS
   - `app/api/customer/orders/` - One-time purchases are universal

4. **Admin Dashboard**
   - `features/admin/` - Admin features are generic
   - Just update labels from "Calculator Usage" → "Feature Usage"

5. **User Profile**
   - `features/account/components/profile-editor.tsx` - Generic profile fields

6. **Infrastructure**
   - `shared/services/` - All services are reusable
   - `shared/middleware/` - All middleware is generic
   - `shared/utils/` - All utilities are universal

---

## Example: Complete Transformation

### From: CalcPro (Financial Calculators)
### To: CodeReview AI (Code Review Automation)

**Changes Required:**

| Component | CalcPro | CodeReview AI |
|-----------|---------|---------------|
| **Feature** | Calculator | Code Reviewer |
| **Input** | Loan amount, interest rate | Code snippet, language |
| **Output** | Monthly payment | Review comments, suggestions |
| **Usage Unit** | Calculations | Reviews |
| **Tier Limits** | 50/500/unlimited calcs | 50/500/unlimited reviews |
| **Feature Types** | mortgage, loan, investment | bug-check, style, security, performance |

**Files to Change:**
1. Brand: `manifest.ts`, `layout.tsx`, logos
2. Feature: Create `features/code-reviewer/`
3. API: Create `app/api/code/review/route.ts`
4. Schema: Rename `CalculatorUsage` → `CodeReviewUsage`
5. Constants: Update `subscription.constants.ts`
6. UI: Replace calculator components
7. Content: Update FAQs, landing page

**Files to Keep:**
- All of `shared/` (100% reusable)
- All of `features/auth/` (100% reusable)
- All of `features/subscriptions/` (100% reusable)
- All of `features/payments/` (100% reusable)
- Admin dashboard structure (just relabel)

---

## Need Help?

Refer to these documentation files for implementation details:

- **Architecture:** `docs/AI_Orchastrator/overview.md`
- **Core Patterns:** `docs/AI_Orchastrator/architecture/core/`
- **Domain-Specific:** `docs/AI_Orchastrator/architecture/domain/`
- **API Protection:** `docs/AI_Orchastrator/architecture/core/api-route-protection.md`
- **Database:** `docs/AI_Orchastrator/architecture/domain/data-models.md`

---

*Last Updated: December 2025*

