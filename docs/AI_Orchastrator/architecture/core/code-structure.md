# Code Structure & Organization - Core Architecture

## Overview

Feature-based organization with clear separation between business domains (features), shared utilities, and application routes.

**Organization Principles:**
- Feature modules (self-contained business logic)
- Shared components and utilities (reusable across features)
- Next.js App Router for routing
- Co-location of related code
- Clear naming conventions

---

## Table of Contents

1. [Project Structure](#project-structure)
2. [Directory Organization](#directory-organization)
3. [Component Architecture](#component-architecture)
4. [File Naming Conventions](#file-naming-conventions)
5. [Import Patterns](#import-patterns)
6. [Best Practices](#best-practices)

---

## Project Structure

### High-Level Overview

```
project/
├── app/                    # Next.js routes (presentation layer)
│   ├── (public)/          # Public routes (landing, pricing)
│   ├── (customer)/        # Customer routes (account, calculator)
│   ├── admin/             # Admin routes (dashboard, users)
│   └── api/               # API routes (organized by feature)
│
├── features/              # Feature modules (domain logic)
│   ├── auth/              # Authentication feature
│   ├── calculator/        # Calculator feature
│   ├── payments/          # Payment feature
│   └── subscriptions/     # Subscription feature
│
├── shared/                # Shared/reusable code
│   ├── components/        # Shared UI components
│   ├── utils/             # Utility functions
│   ├── services/          # Shared services (DB, Firebase, etc.)
│   ├── middleware/        # Route protection, security
│   └── constants/         # App-wide constants
│
├── infrastructure/        # Infrastructure code
│   └── database/          # Prisma schema, migrations
│
└── public/                # Static assets
```

---

## Directory Organization

### App Directory (Routes)

```
app/
├── (public)/              # Public route group (no auth required)
│   ├── page.tsx           # Landing page
│   ├── pricing/           # Pricing page
│   ├── contact/           # Contact page
│   └── faq/               # FAQ page
│
├── (customer)/            # Customer route group (auth required)
│   ├── (main)/            # Main customer layout
│   │   ├── account/       # Account management
│   │   ├── calculator/    # Calculator interface
│   │   ├── orders/        # Order history
│   │   └── checkout/      # Checkout flow
│   └── (auth)/            # Auth pages
│       ├── sign-in/       # Sign in page
│       └── sign-up/       # Sign up page
│
├── admin/                 # Admin section (admin auth required)
│   ├── dashboard/         # Admin dashboard
│   ├── users/             # User management
│   ├── orders/            # Order management
│   └── customers/         # Customer management
│
└── api/                   # API routes (mirror feature structure)
    ├── admin/             # Admin APIs
    ├── customer/          # Customer APIs
    ├── public/            # Public APIs
    └── shared/            # Shared utilities
```

### Features Directory (Business Logic)

```
features/
├── auth/                  # Authentication feature
│   ├── components/        # Auth components (login, signup)
│   ├── services/          # Firebase middleware, auth logic
│   └── hooks/             # Auth hooks (useAuth)
│
├── calculator/            # Calculator feature
│   ├── components/        # Calculator components
│   ├── types/             # Calculator types
│   └── utils/             # Calculator logic
│
├── payments/              # Payment feature
│   ├── components/        # Checkout, success components
│   └── services/          # Stripe integration
│
└── subscriptions/         # Subscription feature
    ├── components/        # Subscription UI
    └── services/          # Subscription logic
```

### Shared Directory (Reusable Code)

```
shared/
├── components/            # Shared UI components
│   ├── ui/                # Base UI (shadcn/ui components)
│   └── layout/            # Layout components (header, footer)
│
├── utils/                 # Utility functions
│   ├── api/               # API helpers (response formatting)
│   ├── validation/        # Zod schemas
│   └── security/          # PII sanitization, etc.
│
├── services/              # Shared services
│   ├── db/                # Database (Prisma client)
│   ├── firebase/          # Firebase config & admin
│   ├── rate-limit/        # Rate limiting
│   ├── csrf/              # CSRF protection
│   └── session/           # Session management
│
├── middleware/            # Protection middleware
│   ├── api-route-protection.ts
│   └── server-action-protection.ts
│
└── constants/             # App-wide constants
    ├── subscription.constants.ts
    └── rate-limit.config.ts
```

---

## Component Architecture

### Server vs Client Components

**Server Components (default):**
- Data fetching
- Database queries
- Server-side logic
- No interactivity

```typescript
// app/admin/users/page.tsx
export default async function UsersPage() {
  // Server-side data fetching
  const users = await prisma.user.findMany();
  
  return <UsersView users={users} />;
}
```

**Client Components:**
- Interactivity (useState, useEffect)
- Event handlers
- Browser APIs
- Third-party libraries (charts, etc.)

```typescript
// features/admin/components/users/users-view.tsx
'use client'

import { useState } from 'react'

export function UsersView({ users }) {
  const [search, setSearch] = useState('')
  // Interactive logic
}
```

### Component Organization

```
features/[feature]/components/
├── [feature]-interface.tsx    # Main interactive component
├── [feature]-form.tsx         # Form component
├── [feature]-list.tsx         # List component
└── [feature]-detail.tsx       # Detail view
```

### Props Pattern

```typescript
// Define props interface
interface ComponentProps {
  required: string
  optional?: number
  children?: React.ReactNode
}

export function Component({ required, optional = 10, children }: ComponentProps) {
  return <div>...</div>
}
```

---

## File Naming Conventions

### Files

- **Components:** `kebab-case.tsx` (e.g., `user-profile.tsx`)
- **Hooks:** `use-kebab-case.ts` (e.g., `use-calculator.ts`)
- **Utils:** `kebab-case.ts` (e.g., `date-helpers.ts`)
- **Types:** `feature.types.ts` (e.g., `calculator.types.ts`)
- **Next.js files:** `page.tsx`, `layout.tsx`, `route.ts`, `loading.tsx`, `error.tsx`

### Components/Functions

- **Components:** `PascalCase` (e.g., `UserProfile`)
- **Functions:** `camelCase` (e.g., `calculateTotal`)
- **Constants:** `UPPER_SNAKE_CASE` (e.g., `MAX_RETRIES`)
- **Types/Interfaces:** `PascalCase` (e.g., `UserProfile`, `CalculatorInput`)

---

## Import Patterns

### Import Order

```typescript
// 1. External packages
import { useState, useEffect } from 'react'
import { NextRequest, NextResponse } from 'next/server'

// 2. Features (domain logic)
import { requireAuth } from '@/features/auth/services/firebase-middleware'
import { CalculatorService } from '@/features/calculator/services/calculator-service'

// 3. Shared (reusable code)
import { Button } from '@/shared/components/ui/button'
import { debugLog } from '@/shared/utils/debug'
import prisma from '@/shared/services/db/prisma'

// 4. Types
import type { User } from '@/shared/types'
import type { CalculatorInput } from '@/features/calculator/types/calculator.types'

// 5. Relative imports (avoid when possible)
import { helperFunction } from './helper'
```

### Path Aliases

```typescript
// tsconfig.json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./"]
    }
  }
}

// Usage
import { Button } from '@/shared/components/ui/button'  // ✅
import { Button } from '../../../shared/components/ui/button'  // ❌
```

---

## Best Practices

### Feature Isolation

- ✅ Features are self-contained (no cross-feature imports)
- ✅ Shared code only for truly reusable logic
- ✅ Clear feature boundaries

### Co-location

- ✅ Related code lives together
- ✅ Component-specific types near component
- ✅ Feature logic in feature directory

### Naming

- ✅ Descriptive, unambiguous names
- ✅ Consistent conventions (kebab-case for files)
- ✅ Avoid abbreviations unless widely understood

### Organization

- ✅ Small, focused files (<500 lines)
- ✅ Single responsibility per module
- ✅ Clear separation of concerns (UI vs logic)

---

## Related Documentation

- [API Architecture](./api.md) - API routes and protection
- [Authentication](./authentication.md) - Auth patterns
- [Database](./database.md) - Database patterns

---

*Last Updated: January 2026*
