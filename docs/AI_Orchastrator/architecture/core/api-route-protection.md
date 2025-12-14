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

1. [Protection Flow Overview](#protection-flow-overview)
2. [Protection Wrapper](#protection-wrapper)
3. [Protection Layers](#protection-layers)
4. [Sequence Diagrams](#sequence-diagrams)
5. [Usage Patterns](#usage-patterns)
6. [Configuration](#configuration)
7. [Best Practices](#best-practices)

---

## Protection Flow Overview

The protection middleware applies security layers in a specific order:

```
Request
  ↓
1. CORS Validation (if cross-origin)
  ↓
2. Rate Limiting (unless skipped)
  ↓
3. CSRF Protection (for mutations on sensitive endpoints)
  ↓
4. Authentication (if required)
  ↓
5. Route Handler Execution
  ↓
6. Security Headers Added
  ↓
Response
```

Each layer can short-circuit the request and return an error response if validation fails.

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
async function applyRateLimiting(
  request: NextRequest,
  pathname: string,
  customRateLimitType?: string
): Promise<NextResponse | null> {
  // Special handling for health check endpoints
  if (
    pathname === "/api/health" ||
    pathname === "/api/live" ||
    pathname === "/api/ready"
  ) {
    return await applyRateLimit(request, "health");
  }

  const rateLimitType = customRateLimitType || determineRateLimitType(pathname);
  return await applyRateLimit(request, rateLimitType as RateLimitType);
}
```

**Rate Limit Types:**
- `auth`: Authentication endpoints (5 requests/60s)
- `payment`: Payment operations (30 requests/3600s)
- `admin`: Admin operations (30 requests/60s)
- `customer`: Customer operations (60 requests/60s)
- `public`: Public endpoints (500 requests/60s)
- `health`: Health checks (special handling)
- `upload`: File uploads (custom limits)

Rate limiting uses Redis for distributed rate limiting across server instances.

### Layer 3: CSRF Protection

```typescript
async function validateCSRF(
  request: NextRequest,
  pathname: string
): Promise<NextResponse | null> {
  const sensitiveEndpoints = [
    "/api/admin/",
    "/api/customer/",
    "/api/users/",
    "/api/payments/",
  ];
  const isSensitiveEndpoint = sensitiveEndpoints.some((endpoint) =>
    pathname.startsWith(endpoint)
  );

  // Skip CSRF for GET requests and non-sensitive endpoints
  if (
    request.method === "GET" ||
    !isSensitiveEndpoint ||
    pathname.endsWith("/csrf")
  ) {
    return null;
  }

  const sessionId = getSessionId(request);
  const isValidCSRF = await requireCSRFToken(request, sessionId || undefined);
  
  if (!isValidCSRF) {
    return new NextResponse(
      JSON.stringify({
        error: "CSRF token validation failed",
        code: "CSRF_TOKEN_INVALID",
      }),
      {
        status: 403,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  return null;
}
```

**CSRF Protection Rules:**
- ✅ Required for: POST/PUT/DELETE/PATCH on sensitive endpoints
- ❌ Skipped for: GET requests, non-sensitive endpoints, `/api/csrf` endpoint
- 🔑 Token must match the session ID stored in cookie/header
- 📝 Session ID is stored in httpOnly cookie (XSS protection)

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
function addSecurityHeaders(
  response: NextResponse,
  request: NextRequest,
  pathname: string,
  rateLimitType?: string
): NextResponse {
  // CORS headers
  const origin = request.headers.get("origin");
  if (origin && getAllowedOrigins().includes(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
  }

  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, PATCH, OPTIONS"
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With, Accept, Origin, Cache-Control, X-File-Name, X-CSRF-Token"
  );
  response.headers.set(
    "Access-Control-Expose-Headers",
    "X-Total-Count, X-Rate-Limit-Limit, X-Rate-Limit-Remaining, X-Rate-Limit-Reset"
  );

  // Rate limit headers
  const limitType = rateLimitType || determineRateLimitType(pathname);
  const rateLimitHeaders = getRateLimitHeaders(limitType as RateLimitType);
  Object.entries(rateLimitHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  // Security headers
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "1; mode=block");

  // Cache control (prevent caching of API responses)
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");

  return response;
}
```

**Security Headers Added:**
- `Access-Control-Allow-Origin`: CORS origin (if allowed)
- `Access-Control-Allow-Credentials`: Allow credentials
- `X-Rate-Limit-*`: Rate limit information
- `X-Content-Type-Options: nosniff`: Prevent MIME sniffing
- `X-Frame-Options: DENY`: Prevent clickjacking
- `X-XSS-Protection: 1; mode=block`: XSS protection
- `Cache-Control`: Prevent caching of API responses

---

## Sequence Diagrams

### Public Route Protection Flow

```mermaid
sequenceDiagram
    participant Client
    participant Middleware as Protection Middleware
    participant CORS as CORS Validator
    participant RateLimit as Rate Limiter
    participant Redis
    participant Handler as Route Handler
    participant Response

    Client->>Middleware: GET /api/health
    Middleware->>CORS: Validate origin
    CORS->>CORS: Check if origin allowed
    CORS-->>Middleware: ✅ Pass (or no origin)
    
    Middleware->>RateLimit: Apply rate limiting
    RateLimit->>Redis: Check/increment counter
    Redis-->>RateLimit: Current count & limit
    RateLimit->>RateLimit: Check if within limit
    RateLimit-->>Middleware: ✅ Pass (or skipRateLimit=true)
    
    Note over Middleware: Skip CSRF (skipCSRF=true)
    Note over Middleware: Skip Auth (requireAuth=false)
    
    Middleware->>Handler: Execute handler
    Handler->>Handler: Process request
    Handler-->>Middleware: Response data
    
    Middleware->>Response: Add security headers<br/>(CORS, X-Frame-Options, etc.)
    Response-->>Client: 200 OK + headers
```

### User-Authenticated Route Protection Flow

```mermaid
sequenceDiagram
    participant Client
    participant Middleware as Protection Middleware
    participant CORS as CORS Validator
    participant RateLimit as Rate Limiter
    participant Redis
    participant CSRF as CSRF Validator
    participant Session as Session Manager
    participant Auth as Firebase Auth
    participant Handler as Route Handler
    participant Response

    Client->>Middleware: POST /api/customer/profile<br/>Authorization: Bearer token<br/>X-CSRF-Token: token<br/>Cookie: session-id
    
    Middleware->>CORS: Validate origin
    CORS-->>Middleware: ✅ Pass
    
    Middleware->>RateLimit: Apply rate limiting (customer)
    RateLimit->>Redis: Check/increment counter
    Redis-->>RateLimit: Count: 5/60 (within limit)
    RateLimit-->>Middleware: ✅ Pass
    
    Middleware->>CSRF: Validate CSRF token
    CSRF->>Session: Get session ID from cookie/header
    Session-->>CSRF: session-id: "abc123"
    CSRF->>CSRF: Verify token matches session
    CSRF-->>Middleware: ✅ Valid CSRF token
    
    Middleware->>Auth: requireAuth(request)
    Auth->>Auth: Extract token from header/cookie
    Auth->>Auth: Verify Firebase token
    Auth->>Auth: Get user from database
    Auth-->>Middleware: ✅ { user, firebaseUser, userId }
    
    Middleware->>Handler: Execute handler
    Handler->>Handler: Process request (update profile)
    Handler-->>Middleware: Response data
    
    Middleware->>Response: Add security headers<br/>+ Rate limit headers
    Response-->>Client: 200 OK + headers
```

### Admin Route Protection Flow

```mermaid
sequenceDiagram
    participant Client
    participant Middleware as Protection Middleware
    participant CORS as CORS Validator
    participant RateLimit as Rate Limiter
    participant Redis
    participant CSRF as CSRF Validator
    participant Auth as Firebase Auth
    participant Prisma as Database
    participant Handler as Route Handler
    participant Response

    Client->>Middleware: GET /api/admin/subscriptions<br/>Authorization: Bearer token<br/>Cookie: session-id
    
    Middleware->>CORS: Validate origin
    CORS-->>Middleware: ✅ Pass
    
    Middleware->>RateLimit: Apply rate limiting (admin)
    RateLimit->>Redis: Check/increment counter
    Redis-->>RateLimit: Count: 10/30 (within limit)
    RateLimit-->>Middleware: ✅ Pass
    
    Note over Middleware: Skip CSRF (GET request)
    
    Middleware->>Auth: requireAdmin(request)
    Auth->>Auth: Verify Firebase token
    Auth->>Auth: Check custom claims (role: "admin")
    Auth->>Prisma: Verify user.role === "admin"
    Prisma-->>Auth: ✅ Admin user confirmed
    Auth-->>Middleware: ✅ { user: adminUser }
    
    Middleware->>Handler: Execute handler
    Handler->>Handler: Process request (fetch subscriptions)
    Handler-->>Middleware: Response data
    
    Middleware->>Response: Add security headers<br/>+ Rate limit headers
    Response-->>Client: 200 OK + headers
```

### Failed Protection Flow (Rate Limit Exceeded)

```mermaid
sequenceDiagram
    participant Client
    participant Middleware as Protection Middleware
    participant CORS as CORS Validator
    participant RateLimit as Rate Limiter
    participant Redis
    participant Response

    Client->>Middleware: POST /api/auth/session<br/>(6th request in 60 seconds)
    
    Middleware->>CORS: Validate origin
    CORS-->>Middleware: ✅ Pass
    
    Middleware->>RateLimit: Apply rate limiting (auth)
    RateLimit->>Redis: Check/increment counter
    Redis-->>RateLimit: Count: 6/5 (EXCEEDED)
    RateLimit->>RateLimit: Calculate retry-after
    RateLimit-->>Middleware: ❌ Rate limit exceeded
    
    Middleware->>Response: Create error response<br/>429 Too Many Requests<br/>+ X-Rate-Limit headers
    Response-->>Client: 429 + Retry-After header
    Note over Client: Request blocked,<br/>no handler execution
```

### Failed Protection Flow (CSRF Token Invalid)

```mermaid
sequenceDiagram
    participant Client
    participant Middleware as Protection Middleware
    participant CORS as CORS Validator
    participant RateLimit as Rate Limiter
    participant CSRF as CSRF Validator
    participant Session as Session Manager
    participant Response

    Client->>Middleware: POST /api/customer/profile<br/>X-CSRF-Token: invalid_token<br/>Cookie: session-id
    
    Middleware->>CORS: Validate origin
    CORS-->>Middleware: ✅ Pass
    
    Middleware->>RateLimit: Apply rate limiting
    RateLimit-->>Middleware: ✅ Pass
    
    Middleware->>CSRF: Validate CSRF token
    CSRF->>Session: Get session ID
    Session-->>CSRF: session-id: "abc123"
    CSRF->>CSRF: Verify token matches session
    CSRF->>CSRF: Token doesn't match!
    CSRF-->>Middleware: ❌ Invalid CSRF token
    
    Middleware->>Response: Create error response<br/>403 Forbidden
    Response-->>Client: 403 { error: "CSRF token validation failed" }
    Note over Client: Request blocked,<br/>no handler execution
```

### Failed Protection Flow (Unauthorized)

```mermaid
sequenceDiagram
    participant Client
    participant Middleware as Protection Middleware
    participant CORS as CORS Validator
    participant RateLimit as Rate Limiter
    participant Auth as Firebase Auth
    participant Response

    Client->>Middleware: GET /api/admin/subscriptions<br/>(No auth token)
    
    Middleware->>CORS: Validate origin
    CORS-->>Middleware: ✅ Pass
    
    Middleware->>RateLimit: Apply rate limiting
    RateLimit-->>Middleware: ✅ Pass
    
    Note over Middleware: Skip CSRF (GET request)
    
    Middleware->>Auth: requireAdmin(request)
    Auth->>Auth: Extract token from header/cookie
    Auth->>Auth: No token found!
    Auth-->>Middleware: ❌ NextResponse (401 Unauthorized)
    
    Middleware->>Response: Return error response
    Response-->>Client: 401 { error: "Authentication required" }
    Note over Client: Request blocked,<br/>no handler execution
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

**Important:** The protection wrapper validates authentication at the middleware level, but you still need to call `requireAuth()` or `requireAdmin()` inside the handler to get the user data. The wrapper ensures the user is authenticated before your handler runs, preventing unauthorized access.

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
// ✅ CORRECT: Skip rate limiting for health checks (but still use health rate limit)
export const GET = withPublicProtection(async (request) => {
  return NextResponse.json({ status: 'healthy' });
}, {
  rateLimitType: 'health', // Use health-specific rate limit
  skipCSRF: true, // Health checks don't need CSRF
});

// ✅ CORRECT: Analytics endpoints skip CSRF (called via sendBeacon)
export const POST = withPublicProtection(async (request) => {
  // Only logs metrics, no state changes
  return NextResponse.json({ success: true });
}, {
  skipCSRF: true, // sendBeacon() doesn't support custom headers
});

// ❌ WRONG: Don't skip protection without good reason
export const POST = withApiProtection(async (request) => {
  // This is a mutation - needs CSRF!
}, {
  skipCSRF: true, // ❌ Security risk!
});
```

### 4. Error Handling in Protection Layer

The protection middleware includes comprehensive error handling:

```typescript
try {
  // Protection layers...
  const response = await handler(request, context);
  return addSecurityHeaders(response, request, pathname);
} catch (error) {
  debugLog.error(
    "API route protection error",
    { service: "api-route-protection" },
    error
  );
  return new NextResponse(
    JSON.stringify({
      error: "Internal server error",
      code: "PROTECTION_ERROR",
    }),
    {
      status: 500,
      headers: { "Content-Type": "application/json" },
    }
  );
}
```

Errors in the protection layer are logged and return a generic error response to prevent information leakage.

---

## Related Documentation

- [Authentication System](./authentication-system.md)
- [CSRF Protection](./csrf-protection.md)
- [Rate Limiting](./rate-limiting.md)
- [CORS Configuration](./cors-configuration.md)

---

*Last Updated: December 2025*

