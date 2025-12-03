# Directory Structure - Core Architecture

## Overview

Detailed explanation of the project directory structure.

See [Code Organization](./code-organization.md) for organizational patterns.

---

## Root Structure

```
project/
├── app/                  # Next.js App Router
├── features/             # Feature modules
├── shared/               # Shared code
├── infrastructure/       # Infrastructure code
├── public/               # Static assets
├── __tests__/           # Tests
├── docs/                 # Documentation
└── package.json
```

---

## App Directory (Next.js Routes)

```
app/
├── (public)/            # Public routes (landing, features, pricing)
├── (customer)/          # Customer routes (requires auth)
│   └── (main)/
│       ├── account/
│       ├── calculator/
│       ├── checkout/
│       └── payment/
├── admin/               # Admin routes (requires admin role)
│   ├── dashboard/
│   ├── customers/
│   ├── orders/
│   └── subscriptions/
└── api/                 # API routes
    ├── admin/
    ├── customer/
    ├── public/
    └── subscriptions/
```

---

## Features Directory (Modular)

```
features/
├── auth/
│   ├── components/
│   ├── hooks/
│   └── services/
├── calculator/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   └── types/
└── [other-features]/
```

---

## Shared Directory (Reusable)

```
shared/
├── components/          # UI components
│   ├── ui/             # Base components (Button, Input)
│   ├── layout/         # Layout components (NavBar, Footer)
│   └── forms/          # Form components
├── constants/           # App constants
├── hooks/               # Custom hooks
├── services/            # Shared services
├── types/               # TypeScript types
└── utils/               # Utility functions
```

---

## Related Documentation

- [Code Organization](./code-organization.md)
- [Component Architecture](./component-architecture.md)

---

*Last Updated: December 2025*

