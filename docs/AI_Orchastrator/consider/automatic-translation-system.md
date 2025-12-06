# Automatic Translation System (i18n)

## Overview

This document outlines a comprehensive internationalization (i18n) strategy for the CalcPro application, enabling multi-language support with automatic translation capabilities.

**Key Goals:**
- ✅ Support multiple languages (English, Spanish, French, German, etc.)
- ✅ Automatic language detection from browser/user preferences
- ✅ Manual language switching with persistence
- ✅ SEO-friendly URLs with language prefixes
- ✅ Type-safe translations with TypeScript
- ✅ Server and client component support
- ✅ Translation management and workflow
- ✅ Integration with existing Next.js App Router architecture

---

## Recommended Solution: next-intl

**Why next-intl?**
- ✅ Built specifically for Next.js App Router (perfect for Next.js 16)
- ✅ Type-safe translations with TypeScript
- ✅ Server and client component support
- ✅ SEO-friendly routing with locale prefixes
- ✅ Automatic locale detection
- ✅ Rich formatting (dates, numbers, plurals)
- ✅ Small bundle size (~3KB)
- ✅ Active maintenance and great documentation
- ✅ Works seamlessly with existing App Router structure

**Alternatives Considered:**
- `next-i18next` - Older, Pages Router focused, harder to integrate with App Router
- Custom solution - More work, less features, harder to maintain
- `react-i18next` - Client-side only, doesn't leverage Next.js routing

---

## Architecture Overview

### Directory Structure

```
project/
├── app/
│   ├── [locale]/              # Locale-based routing
│   │   ├── (customer)/
│   │   ├── (public)/
│   │   ├── admin/
│   │   └── layout.tsx         # Locale-aware root layout
│   └── api/
│       └── [locale]/          # Optional: locale-aware API routes
├── messages/                   # Translation files
│   ├── en.json
│   ├── es.json
│   ├── fr.json
│   ├── de.json
│   └── index.ts               # Type definitions
├── shared/
│   ├── i18n/
│   │   ├── config.ts          # i18n configuration
│   │   ├── request.ts         # Server-side locale detection
│   │   └── navigation.ts      # Type-safe navigation
│   └── components/
│       └── language-switcher.tsx
```

### Routing Strategy

**Option 1: Locale Prefix (Recommended)**
```
/en/calculator
/es/calculadora
/fr/calculatrice
```

**Option 2: Subdomain**
```
en.calcpro.com
es.calcpro.com
fr.calcpro.com
```

**Option 3: Query Parameter**
```
/calculator?lang=es
```

**Recommendation:** Use **Option 1 (Locale Prefix)** for SEO benefits and clean URLs.

---

## Implementation Plan

### Phase 1: Core Setup

#### 1. Installation

```bash
pnpm add next-intl
```

#### 2. Create i18n Configuration

```typescript
// shared/i18n/config.ts
import { notFound } from 'next/navigation';
import { getRequestConfig } from 'next-intl/server';

// Supported locales
export const locales = ['en', 'es', 'fr', 'de', 'pt', 'it', 'ja', 'zh'] as const;
export type Locale = (typeof locales)[number];

// Default locale
export const defaultLocale: Locale = 'en';

// Locale metadata
export const localeMetadata = {
  en: { name: 'English', flag: '🇺🇸', nativeName: 'English' },
  es: { name: 'Spanish', flag: '🇪🇸', nativeName: 'Español' },
  fr: { name: 'French', flag: '🇫🇷', nativeName: 'Français' },
  de: { name: 'German', flag: '🇩🇪', nativeName: 'Deutsch' },
  pt: { name: 'Portuguese', flag: '🇵🇹', nativeName: 'Português' },
  it: { name: 'Italian', flag: '🇮🇹', nativeName: 'Italiano' },
  ja: { name: 'Japanese', flag: '🇯🇵', nativeName: '日本語' },
  zh: { name: 'Chinese', flag: '🇨🇳', nativeName: '中文' },
} as const;

export default getRequestConfig(async ({ locale }) => {
  // Validate that the incoming `locale` parameter is valid
  if (!locales.includes(locale as Locale)) notFound();

  return {
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
```

#### 3. Update Next.js Config

```typescript
// next.config.ts
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./shared/i18n/config.ts');

export default withNextIntl({
  // ... existing config
});
```

#### 4. Create Middleware for Locale Detection

```typescript
// middleware.ts
import createMiddleware from 'next-intl/middleware';
import { locales, defaultLocale } from './shared/i18n/config';

export default createMiddleware({
  // A list of all locales that are supported
  locales,

  // Used when no locale matches
  defaultLocale,

  // Always show locale prefix (no /en/ redirect)
  localePrefix: 'always',

  // Detect locale from:
  // 1. URL path (/es/...)
  // 2. Accept-Language header
  // 3. Cookie (next-intl-locale)
  localeDetection: true,
});

export const config = {
  // Match only internationalized pathnames
  matcher: [
    // Match all pathnames except for
    // - … if they start with `/api`, `/_next` or `/_vercel`
    // - … the ones containing a dot (e.g. `favicon.ico`)
    '/((?!api|_next|_vercel|.*\\..*).*)',
  ],
};
```

#### 5. Restructure App Directory

Move all routes under `[locale]`:

```
app/
├── [locale]/
│   ├── layout.tsx              # Locale-aware root layout
│   ├── (customer)/
│   ├── (public)/
│   └── admin/
├── api/                         # API routes (no locale needed)
└── globals.css
```

#### 6. Create Locale-Aware Root Layout

```typescript
// app/[locale]/layout.tsx
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { locales, type Locale } from '@/shared/i18n/config';
import { Inter, Lora } from 'next/font/google';
import '../globals.css';
import ThemeProviderWrapper from '@/shared/components/layout/theme-provider-wrapper';
import { AppProvider } from '@/shared/contexts/app-context';
import { ErrorBoundary } from '@/shared/components/layout/error-boundary';
import { WebVitalsReporter } from '@/shared/components/analytics/web-vitals-reporter';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
  preload: true,
});

const lora = Lora({
  variable: '--font-lora',
  subsets: ['latin'],
  display: 'swap',
  preload: true,
});

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const { locale } = await params;

  // Validate locale
  if (!locales.includes(locale as Locale)) {
    notFound();
  }

  // Load messages for the locale
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning className="light">
      <body className={`${inter.variable} ${lora.variable} antialiased`}>
        <ErrorBoundary>
          <NextIntlClientProvider messages={messages}>
            <AppProvider>
              <ThemeProviderWrapper>{children}</ThemeProviderWrapper>
            </AppProvider>
            <WebVitalsReporter />
          </NextIntlClientProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
```

---

### Phase 2: Translation Files

#### 1. Create Translation Structure

```json
// messages/en.json
{
  "common": {
    "loading": "Loading...",
    "error": "An error occurred",
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete",
    "edit": "Edit",
    "submit": "Submit",
    "back": "Back",
    "next": "Next",
    "previous": "Previous"
  },
  "navigation": {
    "home": "Home",
    "features": "Features",
    "pricing": "Pricing",
    "about": "About",
    "contact": "Contact",
    "faq": "FAQ",
    "signIn": "Sign In",
    "signUp": "Sign Up",
    "dashboard": "Dashboard",
    "account": "Account",
    "calculator": "Calculator"
  },
  "calculator": {
    "title": "Financial Calculator",
    "mortgage": {
      "title": "Mortgage Calculator",
      "description": "Calculate your monthly mortgage payments",
      "principal": "Loan Amount",
      "rate": "Interest Rate (%)",
      "term": "Loan Term (years)",
      "calculate": "Calculate",
      "monthlyPayment": "Monthly Payment"
    },
    "loan": {
      "title": "Loan Calculator",
      "description": "Calculate loan payments and interest"
    },
    "investment": {
      "title": "Investment Calculator",
      "description": "Calculate investment returns"
    },
    "retirement": {
      "title": "Retirement Planner",
      "description": "Plan your retirement savings"
    }
  },
  "subscription": {
    "title": "Subscription Plans",
    "basic": "Basic",
    "pro": "Pro",
    "enterprise": "Enterprise",
    "monthly": "Monthly",
    "annual": "Annual",
    "subscribe": "Subscribe",
    "currentPlan": "Current Plan",
    "upgrade": "Upgrade",
    "downgrade": "Downgrade",
    "cancel": "Cancel Subscription"
  },
  "account": {
    "title": "Account Settings",
    "profile": "Profile",
    "subscription": "Subscription",
    "usage": "Usage",
    "history": "History",
    "settings": "Settings"
  },
  "admin": {
    "title": "Admin Dashboard",
    "customers": "Customers",
    "orders": "Orders",
    "subscriptions": "Subscriptions",
    "analytics": "Analytics"
  },
  "errors": {
    "generic": "Something went wrong. Please try again.",
    "network": "Network error. Please check your connection.",
    "unauthorized": "You are not authorized to access this resource.",
    "notFound": "The requested resource was not found.",
    "validation": "Please check your input and try again."
  },
  "forms": {
    "email": "Email",
    "password": "Password",
    "name": "Name",
    "required": "This field is required",
    "invalidEmail": "Please enter a valid email address",
    "passwordTooShort": "Password must be at least 8 characters"
  }
}
```

#### 2. Create Type-Safe Translation Helper

```typescript
// messages/index.ts
import en from './en.json';

// Type-safe translation keys
export type TranslationKeys = typeof en;

// Helper to ensure all locales have same structure
export function validateTranslations<T extends TranslationKeys>(
  translations: Record<string, T>
): Record<string, T> {
  return translations;
}
```

---

### Phase 3: Component Integration

#### 1. Server Components

```typescript
// app/[locale]/(public)/features/page.tsx
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

export default async function FeaturesPage() {
  const t = await getTranslations('navigation');

  return (
    <div>
      <h1>{t('features')}</h1>
      {/* ... */}
    </div>
  );
}
```

#### 2. Client Components

```typescript
'use client';

import { useTranslations } from 'next-intl';

export function CalculatorForm() {
  const t = useTranslations('calculator.mortgage');

  return (
    <form>
      <label>{t('principal')}</label>
      <input type="number" />
      <button type="submit">{t('calculate')}</button>
    </form>
  );
}
```

#### 3. Language Switcher Component

```typescript
// shared/components/language-switcher.tsx
'use client';

import { useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { localeMetadata, type Locale } from '@/shared/i18n/config';

export function LanguageSwitcher() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();

  const handleLocaleChange = (newLocale: string) => {
    // Replace locale in pathname
    const segments = pathname.split('/');
    segments[1] = newLocale; // Replace locale segment
    router.push(segments.join('/'));
  };

  return (
    <Select value={locale} onValueChange={handleLocaleChange}>
      <SelectTrigger className="w-[180px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(localeMetadata).map(([code, meta]) => (
          <SelectItem key={code} value={code}>
            <span className="flex items-center gap-2">
              <span>{meta.flag}</span>
              <span>{meta.nativeName}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
```

#### 4. Type-Safe Navigation

```typescript
// shared/i18n/navigation.ts
import { createSharedPathnamesNavigation } from 'next-intl/navigation';
import { locales } from './config';

export const { Link, redirect, usePathname, useRouter } =
  createSharedPathnamesNavigation({ locales });
```

Usage:
```typescript
import { Link } from '@/shared/i18n/navigation';

// Automatically includes locale prefix
<Link href="/calculator">Calculator</Link>
// Renders as: /en/calculator or /es/calculadora
```

---

### Phase 4: Advanced Features

#### 1. Date and Number Formatting

```typescript
import { useFormatter } from 'next-intl';

export function PriceDisplay({ amount }: { amount: number }) {
  const format = useFormatter();

  return (
    <div>
      {format.number(amount, {
        style: 'currency',
        currency: 'USD',
      })}
    </div>
  );
}
```

#### 2. Pluralization

```json
// messages/en.json
{
  "calculator": {
    "calculations": {
      "zero": "No calculations",
      "one": "One calculation",
      "other": "{count} calculations"
    }
  }
}
```

```typescript
const t = useTranslations('calculator.calculations');
t('calculations', { count: 5 }); // "5 calculations"
```

#### 3. Rich Text Formatting

```json
{
  "welcome": "Welcome, <strong>{name}</strong>!"
}
```

```typescript
import { useTranslations } from 'next-intl';

const t = useTranslations();
t.rich('welcome', {
  name: 'John',
  strong: (chunks) => <strong>{chunks}</strong>,
});
```

---

### Phase 5: SEO Optimization

#### 1. Metadata Translation

```typescript
// app/[locale]/(public)/features/page.tsx
import { getTranslations } from 'next-intl/server';
import { generateBusinessMetadata } from '@/shared/services/seo/metadata';

export async function generateMetadata() {
  const t = await getTranslations('metadata');

  return generateBusinessMetadata({
    title: t('features.title'),
    description: t('features.description'),
  });
}
```

#### 2. Alternate Language Links

```typescript
// app/[locale]/layout.tsx
import { locales } from '@/shared/i18n/config';

export async function generateMetadata() {
  const locale = await params.locale;
  
  return {
    alternates: {
      languages: Object.fromEntries(
        locales.map((loc) => [loc, `/${loc}`])
      ),
    },
  };
}
```

---

## Migration Strategy

### Step 1: Setup (Non-Breaking)
1. Install `next-intl`
2. Create configuration files
3. Create translation files (start with English only)
4. Add middleware (with locale detection disabled initially)

### Step 2: Gradual Migration
1. Move one route group at a time under `[locale]`
2. Replace hardcoded strings with translation keys
3. Test each route group before moving to next

### Step 3: Translation
1. Start with most visible pages (landing, pricing, features)
2. Translate calculator UI
3. Translate admin dashboard
4. Translate error messages and forms

### Step 4: Enable Full i18n
1. Enable locale detection in middleware
2. Add language switcher to navigation
3. Test all routes with different locales
4. Update SEO metadata

---

## Translation Management

### Option 1: Manual Translation Files (Recommended for Start)
- Keep JSON files in `messages/` directory
- Use translation services (DeepL, Google Translate) for initial translations
- Review and refine translations manually
- Version control with Git

### Option 2: Translation Management Platform (For Scale)
- **Crowdin** - Popular, good Next.js integration
- **Phrase** - Developer-friendly
- **Lokalise** - Good for teams
- **Transifex** - Enterprise-focused

### Option 3: AI-Powered Translation (For Speed)
- Use AI services (OpenAI, Anthropic) for initial translations
- Human review for accuracy
- Good for MVP and rapid iteration

---

## Integration with Existing Systems

### 1. App Context
```typescript
// shared/contexts/app-context.tsx
import { useLocale } from 'next-intl';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  
  // Store locale in context if needed
  // ... existing context logic
}
```

### 2. API Routes
API routes don't need locale routing, but can accept locale headers:

```typescript
// app/api/calculator/calculate/route.ts
export async function POST(request: NextRequest) {
  const locale = request.headers.get('x-locale') || 'en';
  // Use locale for error messages, formatting, etc.
}
```

### 3. Email Templates
```typescript
// shared/services/email/email-service.ts
import { getTranslations } from 'next-intl/server';

export async function sendWelcomeEmail(userId: string, locale: string) {
  const t = await getTranslations({ locale, namespace: 'emails' });
  
  return sendEmail({
    subject: t('welcome.subject'),
    body: t('welcome.body', { name: user.name }),
  });
}
```

### 4. Database Content
For user-generated content or database-stored text:
- Store content in multiple languages in database
- Use locale to fetch appropriate language
- Fallback to default locale if translation missing

---

## Performance Considerations

### 1. Bundle Size
- `next-intl` adds ~3KB to bundle
- Translation files loaded per route (code splitting)
- Consider lazy loading for less-used locales

### 2. Static Generation
```typescript
// Generate static pages for all locales
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}
```

### 3. Caching
- Translation files cached by Next.js
- Locale detection cached in middleware
- Consider CDN caching for static translations

---

## Testing Strategy

### 1. Unit Tests
```typescript
import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';

test('renders translated text', () => {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <MyComponent />
    </NextIntlClientProvider>
  );
});
```

### 2. E2E Tests
```typescript
// playwright.config.ts
test('language switcher works', async ({ page }) => {
  await page.goto('/en/calculator');
  await page.click('[data-testid="language-switcher"]');
  await page.selectOption('select', 'es');
  await expect(page).toHaveURL('/es/calculadora');
});
```

### 3. Translation Coverage
- Ensure all locales have same keys
- Test fallback behavior
- Verify date/number formatting per locale

---

## Recommended Initial Languages

**Phase 1 (MVP):**
- English (en) - Default
- Spanish (es) - Large market
- French (fr) - European market

**Phase 2 (Expansion):**
- German (de)
- Portuguese (pt)
- Italian (it)

**Phase 3 (Global):**
- Japanese (ja)
- Chinese (zh)
- Additional languages based on user demand

---

## Cost Considerations

### Translation Costs
- **Manual Translation:** $0.10-0.30 per word
- **AI Translation:** $0.01-0.05 per word (with review)
- **Translation Platform:** $15-50/month per user

### Development Costs
- Initial setup: 2-3 days
- Migration: 1-2 weeks (depending on codebase size)
- Ongoing maintenance: Minimal (new strings as features added)

---

## Next Steps

1. **Review this proposal** - Discuss approach and priorities
2. **Decide on initial languages** - Start with 2-3 languages
3. **Choose translation method** - Manual, AI, or platform
4. **Create proof of concept** - Implement on one page first
5. **Plan migration timeline** - Gradual rollout strategy
6. **Set up translation workflow** - How to add new strings

---

## Resources

- [next-intl Documentation](https://next-intl-docs.vercel.app/)
- [Next.js Internationalization](https://nextjs.org/docs/app/building-your-application/routing/internationalization)
- [i18n Best Practices](https://www.i18next.com/principles/fallback)

---

*Last Updated: December 2025*

