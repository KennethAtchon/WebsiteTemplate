# Code Organization - Core Architecture

## Overview

Project structure and code organization patterns for maintainability and scalability.

---

## Directory Structure

```
project/
├── app/                    # Next.js App Router
│   ├── (public)/          # Public routes
│   ├── (customer)/        # Customer routes
│   ├── admin/             # Admin routes
│   └── api/               # API routes
├── features/              # Feature modules
│   ├── auth/
│   ├── calculator/
│   ├── payments/
│   └── subscriptions/
├── shared/                # Shared code
│   ├── components/        # Reusable components
│   ├── hooks/             # Custom hooks
│   ├── services/          # Services
│   ├── utils/             # Utilities
│   └── types/             # TypeScript types
├── infrastructure/        # Infrastructure code
│   └── database/
└── __tests__/            # Tests
```

---

## Feature-Based Organization

Each feature is self-contained:

```
features/calculator/
├── components/           # Feature-specific components
├── hooks/                # Feature-specific hooks
├── services/             # Business logic
├── types/                # TypeScript types
└── utils/                # Feature utilities
```

---

## Related Documentation

- [Component Architecture](./component-architecture.md)
- [Directory Structure](./directory-structure.md)

---

*Last Updated: December 2025*

