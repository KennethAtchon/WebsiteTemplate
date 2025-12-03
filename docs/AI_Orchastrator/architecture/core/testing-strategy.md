# Testing Strategy - Core Architecture

## Overview

Comprehensive testing strategy covering unit tests, integration tests, and end-to-end tests.

**Testing Tools:**
- Jest (unit & integration)
- React Testing Library (component tests)
- Playwright (E2E tests)
- Supertest (API tests)

---

## Table of Contents

1. [Testing Pyramid](#testing-pyramid)
2. [Unit Tests](#unit-tests)
3. [Integration Tests](#integration-tests)
4. [End-to-End Tests](#end-to-end-tests)
5. [Test Organization](#test-organization)
6. [Best Practices](#best-practices)

---

## Testing Pyramid

```
        /\
       /  \
      / E2E \        ← Few, slow, high-value
     /------\
    /  INTEG \       ← Some, medium speed
   /----------\
  /    UNIT    \     ← Many, fast, focused
 /--------------\
```

**Distribution:**
- **70%** Unit Tests (functions, utilities, hooks)
- **20%** Integration Tests (API routes, database)
- **10%** E2E Tests (critical user flows)

---

## Unit Tests

### What to Test

- Pure functions
- Utility functions
- Custom hooks
- Component logic

### Example: Utility Function

```typescript
// utils/helpers/date.ts
export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

// __tests__/unit/utils/date.test.ts
describe('formatDate', () => {
  it('should format date correctly', () => {
    const date = new Date('2024-12-03T10:30:00Z');
    expect(formatDate(date)).toBe('2024-12-03');
  });
  
  it('should handle edge cases', () => {
    const date = new Date('2024-01-01T00:00:00Z');
    expect(formatDate(date)).toBe('2024-01-01');
  });
});
```

### Example: Custom Hook

```typescript
// __tests__/unit/hooks/useCounter.test.ts
import { renderHook, act } from '@testing-library/react';
import { useCounter } from '@/hooks/useCounter';

describe('useCounter', () => {
  it('should initialize with default value', () => {
    const { result } = renderHook(() => useCounter());
    expect(result.current.count).toBe(0);
  });
  
  it('should increment count', () => {
    const { result } = renderHook(() => useCounter());
    
    act(() => {
      result.current.increment();
    });
    
    expect(result.current.count).toBe(1);
  });
});
```

### Example: Component

```typescript
// __tests__/unit/components/Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '@/components/ui/button';

describe('Button', () => {
  it('should render children', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });
  
  it('should call onClick when clicked', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    
    fireEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
  
  it('should be disabled when disabled prop is true', () => {
    render(<Button disabled>Click me</Button>);
    expect(screen.getByText('Click me')).toBeDisabled();
  });
});
```

---

## Integration Tests

### What to Test

- API route functionality
- Database operations
- Service integrations
- Authentication flows

### Example: API Route

```typescript
// __tests__/integration/api/users.test.ts
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/users/route';

describe('GET /api/users', () => {
  it('should return users list', async () => {
    const request = new NextRequest('http://localhost:3000/api/users');
    const response = await GET(request);
    
    expect(response.status).toBe(200);
    
    const body = await response.json();
    expect(body.data).toBeArray();
  });
  
  it('should require authentication', async () => {
    const request = new NextRequest('http://localhost:3000/api/users');
    // No auth header
    
    const response = await GET(request);
    expect(response.status).toBe(401);
  });
});

describe('POST /api/users', () => {
  it('should create user', async () => {
    const request = new NextRequest('http://localhost:3000/api/users', {
      method: 'POST',
      body: JSON.stringify({
        email: 'test@example.com',
        name: 'Test User',
      }),
    });
    
    const response = await POST(request);
    
    expect(response.status).toBe(201);
    
    const body = await response.json();
    expect(body.data.email).toBe('test@example.com');
  });
  
  it('should validate input', async () => {
    const request = new NextRequest('http://localhost:3000/api/users', {
      method: 'POST',
      body: JSON.stringify({
        email: 'invalid-email',
      }),
    });
    
    const response = await POST(request);
    expect(response.status).toBe(422);
  });
});
```

### Example: Database Service

```typescript
// __tests__/integration/services/user-service.test.ts
import { createUser, getUser, updateUser } from '@/services/user-service';
import { prisma } from '@/shared/services/db/prisma';

describe('UserService', () => {
  beforeEach(async () => {
    // Clean database before each test
    await prisma.user.deleteMany();
  });
  
  afterAll(async () => {
    await prisma.$disconnect();
  });
  
  it('should create user', async () => {
    const user = await createUser({
      email: 'test@example.com',
      name: 'Test User',
    });
    
    expect(user.id).toBeDefined();
    expect(user.email).toBe('test@example.com');
  });
  
  it('should retrieve user', async () => {
    const created = await createUser({...});
    const retrieved = await getUser(created.id);
    
    expect(retrieved).toEqual(created);
  });
  
  it('should update user', async () => {
    const user = await createUser({...});
    const updated = await updateUser(user.id, { name: 'New Name' });
    
    expect(updated.name).toBe('New Name');
  });
});
```

---

## End-to-End Tests

### What to Test

- Critical user flows
- Complete feature workflows
- Cross-system integrations

### Example: Authentication Flow

```typescript
// __tests__/e2e/auth.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('should sign in and access dashboard', async ({ page }) => {
    // Navigate to sign in
    await page.goto('/sign-in');
    
    // Fill form
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'password123');
    
    // Submit
    await page.click('button[type="submit"]');
    
    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard');
    
    // Should see user name
    await expect(page.locator('text=Test User')).toBeVisible();
  });
  
  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/sign-in');
    
    await page.fill('input[type="email"]', 'wrong@example.com');
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    
    // Should show error
    await expect(page.locator('text=Invalid')).toBeVisible();
    
    // Should not redirect
    await expect(page).toHaveURL('/sign-in');
  });
});
```

### Example: Order Flow

```typescript
test('complete order purchase', async ({ page }) => {
  // Sign in
  await signIn(page, 'user@example.com', 'password');
  
  // Navigate to product
  await page.goto('/products/123');
  
  // Add to cart
  await page.click('button:has-text("Buy Now")');
  
  // Checkout page
  await expect(page).toHaveURL(/\/checkout/);
  
  // Fill checkout form
  await page.fill('input[name="quantity"]', '2');
  
  // Submit
  await page.click('button:has-text("Checkout")');
  
  // Stripe redirect (mock or test mode)
  // ... handle payment
  
  // Success page
  await expect(page).toHaveURL(/\/payment\/success/);
  await expect(page.locator('text=Payment Successful')).toBeVisible();
});
```

---

## Test Organization

### Directory Structure

```
__tests__/
├── unit/
│   ├── utils/
│   ├── hooks/
│   └── components/
├── integration/
│   ├── api/
│   └── services/
└── e2e/
    ├── auth.spec.ts
    ├── checkout.spec.ts
    └── admin.spec.ts
```

### Configuration Files

**Jest Config (`jest.config.js`):**
```javascript
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  collectCoverageFrom: [
    '**/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
  ],
};
```

**Playwright Config (`playwright.config.ts`):**
```typescript
export default defineConfig({
  testDir: './__tests__/e2e',
  use: {
    baseURL: 'http://localhost:3000',
  },
  webServer: {
    command: 'npm run dev',
    port: 3000,
  },
});
```

---

## Best Practices

### 1. Test Behavior, Not Implementation

```typescript
// ✅ CORRECT: Test what user sees
it('should show error message when login fails', async () => {
  render(<LoginForm />);
  
  await userEvent.type(screen.getByLabelText('Email'), 'wrong@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'wrong');
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
  
  expect(screen.getByText(/invalid credentials/i)).toBeVisible();
});

// ❌ WRONG: Testing implementation details
it('should call setError with correct message', () => {
  const setError = jest.fn();
  // Testing internal state, not user experience
});
```

### 2. Mock External Dependencies

```typescript
// Mock Firebase
jest.mock('@/shared/services/firebase/config', () => ({
  auth: mockAuth,
  db: mockDb,
}));

// Mock fetch
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ data: 'mocked' }),
  })
);
```

### 3. Clean Up After Tests

```typescript
beforeEach(async () => {
  // Reset database
  await prisma.user.deleteMany();
});

afterAll(async () => {
  // Disconnect
  await prisma.$disconnect();
});
```

### 4. Use Descriptive Test Names

```typescript
// ✅ CORRECT
it('should redirect to sign-in when user is not authenticated', () => {});

// ❌ WRONG
it('test1', () => {});
it('works', () => {});
```

---

## Related Documentation

- [Test Patterns](./test-patterns.md)
- [Code Organization](./code-organization.md)
- [Component Architecture](./component-architecture.md)

---

*Last Updated: December 2025*

