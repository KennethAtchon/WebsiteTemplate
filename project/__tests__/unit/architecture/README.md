# Architecture Tests

## Dependency Checks

### Purpose

These tests prevent common dependency issues that can cause runtime errors:

1. **Server-only imports in client components** - The main issue we encountered
2. **Circular dependencies** - Can cause "Module factory is not available" errors

### The Problem We Had

**Error:** `Module 15635 was instantiated because it was required from module 50974, but the module factory is not available.`

**Root Cause:** Importing Prisma types (`Order` from `@/infrastructure/database/lib/generated/prisma`) in a client component (`orders-view.tsx`).

**Why it fails:**

- Prisma types are generated server-side code
- Client components are bundled separately
- The module factory isn't available in the client bundle
- This causes Turbopack/Webpack bundling errors

### Solution

1. **Use plain TypeScript interfaces in client components** instead of Prisma types
2. **Run the test** to catch these issues early: `pnpm test:deps`

### Example Fix

**❌ Before (Broken):**

```typescript
// features/account/components/orders-view.tsx
"use client";
import type { Order } from "@/infrastructure/database/lib/generated/prisma"; // ❌ Server-only!
```

**✅ After (Fixed):**

```typescript
// features/account/components/orders-view.tsx
"use client";
interface Order {
  // ✅ Plain TypeScript interface
  id: string;
  createdAt: Date;
  totalAmount: string | number;
  status: string;
}
```

### Running the Test

```bash
# Run all tests (includes dependency checks)
pnpm test

# Run only unit tests (includes dependency checks)
pnpm test:unit

# Run in watch mode
pnpm test:watch

# Run specific test file
pnpm test __tests__/unit/architecture/dependency-checks.test.ts
```

### What Gets Checked

- ✅ Client components (`"use client"`) cannot import:
  - `@prisma/client`
  - `@/infrastructure/database/lib/generated/prisma`
  - `next/headers`
  - `next/cache`
  - Any Prisma type patterns

- ✅ Circular dependencies (uses `dpdm` library - already installed)

### Adding to CI

This test runs automatically as part of the test suite. In CI:

```yaml
# .github/workflows/ci.yml
- name: Run tests
  run: pnpm test:ci # Includes dependency checks
```
