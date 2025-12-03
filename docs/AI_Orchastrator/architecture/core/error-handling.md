# Error Handling - Core Architecture

## Overview

Comprehensive error handling strategies for client-side, server-side, and API routes.

**Key Strategies:**
- Structured error responses
- Error boundaries (React)
- Try-catch patterns
- Logging and monitoring
- User-friendly error messages

---

## Table of Contents

1. [Error Types](#error-types)
2. [API Error Handling](#api-error-handling)
3. [Client Error Handling](#client-error-handling)
4. [Error Boundaries](#error-boundaries)
5. [Logging](#logging)
6. [Best Practices](#best-practices)

---

## Error Types

### Custom Error Classes

```typescript
// Base error
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

// Specific errors
export class ValidationError extends AppError {
  constructor(message: string, public errors?: Record<string, string>) {
    super(message, 422, 'VALIDATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}
```

---

## API Error Handling

### Standard Error Response

```typescript
export async function GET(request: NextRequest) {
  try {
    const data = await fetchData();
    return NextResponse.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}

// Error handler
function handleApiError(error: unknown): NextResponse {
  // Log error
  debugLog.error('API error', {}, error);
  
  // Custom app errors
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
      },
      { status: error.statusCode }
    );
  }
  
  // Validation errors
  if (error instanceof ValidationError) {
    return NextResponse.json(
      {
        error: error.message,
        code: 'VALIDATION_ERROR',
        details: error.errors,
      },
      { status: 422 }
    );
  }
  
  // Database errors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Record not found' },
        { status: 404 }
      );
    }
  }
  
  // Generic error
  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  );
}
```

---

## Client Error Handling

### Try-Catch with Fetch

```typescript
async function fetchUserData() {
  try {
    const response = await fetch('/api/user');
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch user');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch user:', error);
    toast.error('Failed to load user data');
    return null;
  }
}
```

### React Query Error Handling

```typescript
const { data, error, isError } = useQuery({
  queryKey: ['user'],
  queryFn: fetchUser,
  retry: 3,
  onError: (error) => {
    toast.error(`Failed to load user: ${error.message}`);
  }
});

if (isError) {
  return <ErrorDisplay message={error.message} />;
}
```

---

## Error Boundaries

### React Error Boundary

```tsx
// components/error-boundary.tsx
'use client';

import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }
  
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="error-container">
          <h2>Something went wrong</h2>
          <p>{this.state.error?.message}</p>
          <button onClick={() => this.setState({ hasError: false })}>
            Try again
          </button>
        </div>
      );
    }
    
    return this.props.children;
  }
}
```

### Next.js Error Boundaries

```tsx
// app/error.tsx
'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div>
      <h2>Something went wrong!</h2>
      <p>{error.message}</p>
      <button onClick={reset}>Try again</button>
    </div>
  );
}

// app/global-error.tsx (for root errors)
'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <h2>Something went wrong!</h2>
        <button onClick={reset}>Try again</button>
      </body>
    </html>
  );
}
```

---

## Logging

### Structured Logging

```typescript
// utils/logger.ts
export const debugLog = {
  info(message: string, context?: Record<string, any>, data?: any) {
    if (isDevelopment) {
      console.log(`[INFO] ${message}`, { ...context, data });
    }
  },
  
  warn(message: string, context?: Record<string, any>, data?: any) {
    console.warn(`[WARN] ${message}`, { ...context, data });
  },
  
  error(message: string, context?: Record<string, any>, error?: unknown) {
    console.error(`[ERROR] ${message}`, {
      ...context,
      error: error instanceof Error ? {
        message: error.message,
        stack: error.stack,
        name: error.name,
      } : error
    });
  }
};
```

### Error Logging in Production

```typescript
// Send to monitoring service (e.g., Sentry)
import * as Sentry from '@sentry/nextjs';

try {
  await riskyOperation();
} catch (error) {
  Sentry.captureException(error, {
    tags: {
      section: 'user-profile',
    },
    extra: {
      userId: user.id,
    },
  });
  
  throw error;
}
```

---

## Best Practices

### 1. Never Expose Sensitive Info

```typescript
// ✅ CORRECT
return NextResponse.json(
  { error: 'Database error occurred' },
  { status: 500 }
);

// ❌ WRONG: Exposes DB details
return NextResponse.json(
  { error: `Connection to postgres://user:pass@host failed` },
  { status: 500 }
);
```

### 2. Log Errors with Context

```typescript
// ✅ CORRECT
debugLog.error('Failed to create order', {
  service: 'order-service',
  userId: user.id,
  action: 'createOrder'
}, error);

// ❌ WRONG: No context
console.error(error);
```

### 3. Provide User-Friendly Messages

```typescript
// ✅ CORRECT
throw new AppError('Please sign in to continue', 401);

// ❌ WRONG: Technical jargon
throw new AppError('JWT token verification failed: invalid signature', 401);
```

### 4. Always Clean Up Resources

```typescript
const connection = await getConnection();
try {
  await performOperation(connection);
} catch (error) {
  debugLog.error('Operation failed', {}, error);
  throw error;
} finally {
  await connection.close(); // Always clean up
}
```

---

## Related Documentation

- [Logging & Monitoring](./logging-monitoring.md)
- [API Architecture](./api-architecture.md)
- [Component Architecture](./component-architecture.md)

---

*Last Updated: December 2025*

