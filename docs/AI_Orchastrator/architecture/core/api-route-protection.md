# API Route Protection - Core Architecture

## Overview

Comprehensive API route protection using middleware layers for authentication, authorization, CSRF protection, rate limiting, and CORS.

**Protection Layers:**
1. CORS validation
2. Rate limiting
3. CSRF protection
4. Authentication verification
5. Authorization checks

---

## Table of Contents

1. [Protection Wrapper](#protection-wrapper)
2. [Protection Layers](#protection-layers)
3. [Usage Patterns](#usage-patterns)
4. [Configuration](#configuration)
5. [Best Practices](#best-practices)

---

## Protection Wrapper

### Core Function

```typescript
// shared/middleware/api-route-protection.ts
export function withApiProtection(
  handler: RouteHandler,
  options: ProtectionOptions = {}
) {
  return async function protectedHandler(request, context) {
    // 1. CORS Validation
    const corsResponse = validateCORS(request);
    if (corsResponse) return corsResponse;

    // 2. Rate Limiting
    if (!options.skipRateLimit) {
      const rateLimitResponse = await applyRateLimiting(request);
      if (rateLimitResponse) return rateLimitResponse;
    }

    // 3. CSRF Protection
    if (!options.skipCSRF) {
      const csrfResponse = await validateCSRF(request);
      if (csrfResponse) return csrfResponse;
    }

    // 4. Authentication
    if (options.requireAuth) {
      const authResponse = await validateAuthentication(request, options.requireAuth);
      if (authResponse) return authResponse;
    }

    // 5. Execute handler
    const response = await handler(request, context);

    // 6. Add security headers
    return addSecurityHeaders(response, request);
  };
}
```

---

## Protection Layers

### Layer 1: CORS Validation

```typescript
function validateCORS(request: NextRequest) {
  const origin = request.headers.get('origin');
  
  if (!origin) return null; // Same-origin request
  
  const allowedOrigins = getAllowedCorsOrigins();
  
  if (!allowedOrigins.includes(origin)) {
    return NextResponse.json(
      { error: 'CORS: Origin not allowed' },
      { status: 403 }
    );
  }
  
  return null;
}
```

### Layer 2: Rate Limiting

```typescript
async function applyRateLimiting(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const rateLimitType = determineRateLimitType(pathname);
  
  return await applyRateLimit(request, rateLimitType);
}

// Rate limit configs
const RATE_LIMIT_CONFIGS = {
  auth: { window: 60, maxRequests: 5 },
  payment: { window: 3600, maxRequests: 30 },
  admin: { window: 60, maxRequests: 30 },
  customer: { window: 60, maxRequests: 60 },
  public: { window: 60, maxRequests: 500 },
};
```

### Layer 3: CSRF Protection

```typescript
async function validateCSRF(request: NextRequest) {
  // Skip for GET requests
  if (request.method === 'GET') return null;
  
  const sensitiveEndpoints = ['/api/admin/', '/api/customer/', '/api/users/'];
  const isSensitive = sensitiveEndpoints.some(ep => 
    request.nextUrl.pathname.startsWith(ep)
  );
  
  if (!isSensitive) return null;
  
  const sessionId = getSessionId(request);
  const isValid = await requireCSRFToken(request, sessionId);
  
  if (!isValid) {
    return NextResponse.json(
      { error: 'CSRF token validation failed' },
      { status: 403 }
    );
  }
  
  return null;
}
```

### Layer 4: Authentication

```typescript
async function validateAuthentication(
  request: NextRequest,
  authLevel: 'user' | 'admin'
) {
  if (authLevel === 'admin') {
    const authResult = await requireAdmin(request);
    return authResult instanceof NextResponse ? authResult : null;
  }
  
  if (authLevel === 'user') {
    const authResult = await requireAuth(request);
    return authResult instanceof NextResponse ? authResult : null;
  }
  
  return null;
}
```

### Layer 5: Security Headers

```typescript
function addSecurityHeaders(response: NextResponse, request: NextRequest) {
  // CORS headers
  const origin = request.headers.get('origin');
  if (origin && getAllowedOrigins().includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
  }
  
  // Security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  
  // Cache control
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  
  return response;
}
```

---

## Usage Patterns

### Public Route (No Auth)

```typescript
import { withPublicProtection } from '@/shared/middleware/api-route-protection';

export const GET = withPublicProtection(async (request) => {
  // No authentication required
  // Has rate limiting
  // No CSRF required
  return NextResponse.json({ data: 'public' });
}, {
  rateLimitType: 'public', // Optional: override rate limit type
});
```

### User-Authenticated Route

```typescript
import { withUserProtection } from '@/shared/middleware/api-route-protection';
import { requireAuth } from '@/features/auth/services/firebase-middleware';

export const GET = withUserProtection(async (request) => {
  // User must be authenticated (checked by wrapper)
  // Has rate limiting
  // CSRF skipped for GET requests
  
  // Still need to call requireAuth to get user data
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;
  
  const { user } = authResult;
  
  return NextResponse.json({ data: '...' });
});
```

**Note:** The protection wrapper validates authentication, but you still need to call `requireAuth()` or `requireAdmin()` inside the handler to get the user data. The wrapper ensures the user is authenticated before your handler runs.

### Admin Route

```typescript
import { withAdminProtection } from '@/shared/middleware/api-route-protection';
import { requireAdmin } from '@/features/auth/services/firebase-middleware';

export const POST = withAdminProtection(async (request) => {
  // User must be admin (checked by wrapper)
  // Has rate limiting
  // Has CSRF protection
  
  // Still need to call requireAdmin to get admin user data
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  
  const { user, dbUserId, staffId } = authResult;
  
  return NextResponse.json({ data: '...' });
});
```

### Custom Protection

```typescript
export const POST = withApiProtection(async (request) => {
  // Custom logic
  return NextResponse.json({ data: '...' });
}, {
  skipRateLimit: false,
  skipCSRF: false,
  requireAuth: 'user',
  rateLimitType: 'payment',
});
```

---

## Configuration

### Protection Options

```typescript
interface ProtectionOptions {
  skipRateLimit?: boolean;       // Skip rate limiting
  skipCSRF?: boolean;            // Skip CSRF protection
  rateLimitType?: RateLimitType; // Custom rate limit
  requireAuth?: 'user' | 'admin' | false; // Auth requirement
  customCorsOrigins?: string[];  // Custom CORS origins
}
```

### Convenience Wrappers

```typescript
// GET routes (no CSRF)
export function withGetProtection(handler, options) {
  return withApiProtection(handler, { ...options, skipCSRF: true });
}

// POST/PUT/DELETE routes (full protection)
export function withMutationProtection(handler, options) {
  return withApiProtection(handler, options);
}

// Admin routes
export function withAdminProtection(handler, options) {
  return withApiProtection(handler, {
    ...options,
    requireAuth: 'admin',
    rateLimitType: 'admin'
  });
}

// User routes
export function withUserProtection(handler, options) {
  return withApiProtection(handler, {
    ...options,
    requireAuth: 'user',
    rateLimitType: 'customer'
  });
}

// Public routes
export function withPublicProtection(handler, options) {
  return withApiProtection(handler, {
    ...options,
    skipCSRF: true,
    rateLimitType: 'public'
  });
}
```

---

## Best Practices

### 1. Always Use Protection Wrappers

```typescript
// ? CORRECT
export const POST = withUserProtection(async (request) => {
  // Protected
});

// ? WRONG
export async function POST(request: NextRequest) {
  // No protection
}
```

### 2. Choose Appropriate Wrapper

```typescript
// ? CORRECT: Public data
export const GET = withPublicProtection(async (request) => {
  return NextResponse.json({ data: publicData });
});

// ? CORRECT: User data
export const GET = withUserProtection(async (request) => {
  const authResult = await requireAuth(request);
  return NextResponse.json({ data: userData });
});

// ? CORRECT: Admin operation
export const DELETE = withAdminProtection(async (request) => {
  const authResult = await requireAdmin(request);
  // Delete operation
});
```

### 3. Skip Protection Only When Necessary

```typescript
// Skip rate limiting for health checks
export const GET = withApiProtection(async (request) => {
  return NextResponse.json({ status: 'healthy' });
}, {
  skipRateLimit: true,
  skipCSRF: true,
});
```

---

## Related Documentation

- [Authentication System](./authentication-system.md)
- [CSRF Protection](./csrf-protection.md)
- [Rate Limiting](./rate-limiting.md)
- [CORS Configuration](./cors-configuration.md)

---

*Last Updated: December 2025*

