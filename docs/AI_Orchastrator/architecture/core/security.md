# Security - Core Architecture

## Overview

Comprehensive security implementation covering multiple attack vectors and protection mechanisms.

**Security Layers:**
- Authentication & Authorization (Firebase)
- CSRF Protection (token-based)
- CORS Configuration (origin validation)
- Rate Limiting (Redis-backed)
- Security Headers (CSP, HSTS, etc.)
- PII Sanitization (GDPR-compliant)
- Input Validation (Zod schemas)
- SQL Injection Prevention (Prisma ORM)
- XSS Protection (React + CSP)

---

## Table of Contents

1. [Security Headers](#security-headers)
2. [CSRF Protection](#csrf-protection)
3. [CORS Configuration](#cors-configuration)
4. [Rate Limiting](#rate-limiting)
5. [PII Sanitization](#pii-sanitization)
6. [Input Validation](#input-validation)
7. [SQL Injection Prevention](#sql-injection-prevention)
8. [XSS Protection](#xss-protection)
9. [Security Checklist](#security-checklist)

---

## Security Headers

**Location:** `middleware.ts`

### Headers Configuration

```typescript
export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  
  // Content Security Policy - Prevent XSS
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https: blob:",
    "frame-src 'self' https://js.stripe.com",
    "connect-src 'self' https://api.stripe.com",
  ].join('; ');
  response.headers.set('Content-Security-Policy', csp);
  
  // Prevent clickjacking
  response.headers.set('X-Frame-Options', 'DENY');
  
  // Prevent MIME sniffing
  response.headers.set('X-Content-Type-Options', 'nosniff');
  
  // XSS Protection
  response.headers.set('X-XSS-Protection', '1; mode=block');
  
  // Referrer Policy
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // HSTS (production only)
  if (IS_PRODUCTION) {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    );
  }
  
  // Permissions Policy
  response.headers.set('Permissions-Policy', 
    'camera=(), microphone=(), geolocation=(), payment=(self)'
  );
  
  return response;
}
```

---

## CSRF Protection

**Location:** `shared/services/csrf/csrf-protection.ts`

### How CSRF Works

CSRF attacks trick authenticated users into performing unwanted actions. Example: A malicious site submits a form to your bank while you're logged in, using your session cookie.

### Protection Mechanism

**Hybrid Security Model:**
1. **Session ID:** httpOnly cookie (XSS-safe, browser auto-sends)
2. **CSRF Token:** Header only (CSRF-safe, must be explicitly sent)

```typescript
// Generate token (server-side)
import { generateCSRFToken } from '@/shared/services/csrf/csrf-protection';
const token = generateCSRFToken(sessionId);

// Validate token (middleware)
import { requireCSRFToken } from '@/shared/services/csrf/csrf-protection';
const isValid = await requireCSRFToken(request, sessionId);

// Client-side usage
const response = await fetch('/api/resource', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-CSRF-Token': csrfToken, // Token from /api/csrf
  },
  body: JSON.stringify(data),
});
```

### Token Flow

```
1. Client → GET /api/csrf (same-origin only)
2. Server → Generates token bound to session, returns token + httpOnly cookie
3. Client → Stores token in memory (NOT localStorage)
4. Client → POST /api/resource with X-CSRF-Token header + session cookie
5. Server → Validates token matches session, processes request
```

### When CSRF is Required

- ✅ Required: POST, PUT, PATCH, DELETE requests
- ⏭️ Skipped: GET, HEAD, OPTIONS requests
- ⏭️ Skipped: Public endpoints (contact forms, etc.)

---

## CORS Configuration

**Location:** `shared/middleware/api-route-protection.ts`

### Same-Origin Policy

Browsers prevent JavaScript from making requests to different origins (protocol + domain + port).

```
Same Origin:     https://myapp.com → https://myapp.com/api ✅
Different Origin: https://myapp.com → https://api.myapp.com ❌
```

### CORS Headers

```typescript
// Allowed origins configuration
const allowedOrigins = [
  'https://myapp.com',
  'https://www.myapp.com',
  'http://localhost:3000', // Development
];

// Validate and set CORS headers
function validateCORS(request: NextRequest) {
  const origin = request.headers.get('origin');
  
  if (origin && !allowedOrigins.includes(origin)) {
    return NextResponse.json(
      { error: 'CORS: Origin not allowed' },
      { status: 403 }
    );
  }
  
  const response = NextResponse.next();
  
  if (origin) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token');
  }
  
  return response;
}
```

### Preflight Requests

Browsers send OPTIONS preflight requests before certain requests (POST, PUT, DELETE with custom headers).

```typescript
// Handle OPTIONS preflight
if (request.method === 'OPTIONS') {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400', // Cache for 24 hours
    },
  });
}
```

---

## Rate Limiting

**Location:** `shared/services/rate-limit/comprehensive-rate-limiter.ts`, `shared/constants/rate-limit.config.ts`

### Rate Limit Configurations

```typescript
export const RATE_LIMIT_CONFIGS = {
  auth: {
    window: 60,        // 1 minute
    maxRequests: 5,    // 5 requests per minute
    keyPrefix: "auth_rate_limit",
    description: "Authentication endpoints (login, signup)",
  },
  payment: {
    window: 3600,      // 1 hour
    maxRequests: 30,   // 30 requests per hour
    keyPrefix: "payment_rate_limit",
    description: "Payment and checkout endpoints",
  },
  admin: {
    window: 60,
    maxRequests: 30,
    keyPrefix: "admin_rate_limit",
    description: "Admin operations",
  },
  customer: {
    window: 60,
    maxRequests: 60,
    keyPrefix: "customer_rate_limit",
    description: "Customer endpoints",
  },
  public: {
    window: 60,
    maxRequests: 500,
    keyPrefix: "public_rate_limit",
    description: "Public API endpoints",
  },
  contact: {
    window: 300,       // 5 minutes
    maxRequests: 5,
    keyPrefix: "contact_rate_limit",
    description: "Contact form submissions",
  },
};
```

### Usage in API Routes

```typescript
import { applyRateLimit } from '@/shared/services/rate-limit/comprehensive-rate-limiter';

export async function POST(request: NextRequest) {
  // Apply rate limiting
  const rateLimitResult = await applyRateLimit(request, 'auth');
  
  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { 
        status: 429,
        headers: rateLimitResult.headers, // Includes X-RateLimit-* headers
      }
    );
  }
  
  // Process request...
}
```

### IP Blocking

For repeated violations, IPs can be temporarily blocked:

```typescript
import { blockIP, isIPBlocked } from '@/shared/services/rate-limit/comprehensive-rate-limiter';

// Check if IP is blocked
if (await isIPBlocked(ip)) {
  return NextResponse.json({ error: 'Access denied' }, { status: 403 });
}

// Block IP for repeated violations
await blockIP(ip, 3600); // Block for 1 hour
```

---

## PII Sanitization

**Location:** `shared/utils/security/pii-sanitization.ts`

### GDPR-Compliant Data Protection

Automatically detects and sanitizes Personally Identifiable Information (PII) in logs, API responses, and error messages.

### Implementation

```typescript
import { sanitizeObject, sanitizeString } from '@/shared/utils/security/pii-sanitization';

// Sanitize object (automatic field detection)
const userData = {
  email: "user@example.com",
  phone: "555-123-4567",
  password: "secret123",
  creditCard: "4532-1234-5678-9010"
};

const sanitized = sanitizeObject(userData);
// Result: All sensitive fields → "[REDACTED]"

// Sanitize string (pattern matching)
const logMessage = "User john@example.com called from 555-123-4567";
const sanitizedMessage = sanitizeString(logMessage);
// Result: "User [EMAIL_REDACTED] called from [PHONE_REDACTED]"
```

### Sensitive Field Patterns

Automatically redacts fields containing:
- Emails, phone numbers, addresses
- Passwords, tokens, API keys
- SSN, credit cards, CVV
- Names, dates of birth
- IP addresses

### Integration with Loggers

Both DebugLogger and SystemLogger automatically sanitize PII:

```typescript
import debugLog from '@/shared/utils/debug';

// Automatically sanitized
debugLog.info('User logged in', {
  email: 'user@example.com', // Will be redacted
  phone: '555-123-4567'      // Will be redacted
});
```

---

## Input Validation

**Location:** `shared/utils/validation/`

### Zod Schema Validation

```typescript
import { z } from 'zod';

// Define schema
const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  age: z.number().int().min(0).max(150).optional(),
});

// Validate input
export async function POST(request: NextRequest) {
  const body = await request.json();
  
  const result = createUserSchema.safeParse(body);
  
  if (!result.success) {
    return NextResponse.json(
      { 
        error: 'Validation failed',
        details: result.error.errors
      },
      { status: 422 }
    );
  }
  
  const validData = result.data; // Type-safe
  // Use validData...
}
```

### Validation Schemas

Pre-built schemas available:
- `shared/utils/validation/auth-validation.ts` - Authentication forms
- `shared/utils/validation/api-validation.ts` - API inputs
- `shared/utils/validation/contact-validation.ts` - Contact forms
- `shared/utils/validation/search-validation.ts` - Search queries

---

## SQL Injection Prevention

### Prisma ORM (Parameterized Queries)

```typescript
// ✅ CORRECT: Prisma automatically prevents SQL injection
const user = await prisma.user.findUnique({
  where: { email: userInput }  // Automatically escaped
});

// ✅ CORRECT: Raw queries with parameterization
const results = await prisma.$queryRaw`
  SELECT * FROM users WHERE email = ${userInput}
`;

// ❌ WRONG: Never use string interpolation
const query = `SELECT * FROM users WHERE email = '${userInput}'`; // DON'T DO THIS
```

**Key Points:**
- Always use Prisma's query API or parameterized raw queries
- Never concatenate user input into SQL strings
- Prisma automatically escapes all parameters

---

## XSS Protection

### React Auto-Escaping

```typescript
// ✅ Safe: React automatically escapes
<div>{userInput}</div>

// ⚠️ Dangerous: Only use with trusted content
<div dangerouslySetInnerHTML={{ __html: trustedHtml }} />

// ✅ Sanitize before using dangerouslySetInnerHTML
import DOMPurify from 'dompurify';
const clean = DOMPurify.sanitize(userInput);
<div dangerouslySetInnerHTML={{ __html: clean }} />
```

### Content Security Policy

CSP headers prevent inline scripts:

```typescript
// Only allow scripts from same origin
"script-src 'self'"

// No eval() or inline scripts
"script-src 'self' 'unsafe-eval'"  // ❌ Avoid 'unsafe-eval'
```

---

## Security Checklist

### Authentication & Authorization
- [x] Firebase Auth implemented
- [x] Server-side token verification on all protected routes
- [x] Custom claims for roles (admin/user)
- [x] Admin verification enforced
- [x] Session management secure (httpOnly cookies)

### API Security
- [x] CSRF protection on mutations (POST/PUT/DELETE)
- [x] Rate limiting on all endpoints
- [x] CORS properly configured (allowed origins only)
- [x] Input validation with Zod schemas
- [x] Proper error handling (no sensitive data leaked)

### Security Headers
- [x] Content Security Policy configured
- [x] X-Frame-Options set to DENY
- [x] X-Content-Type-Options set to nosniff
- [x] HSTS enabled in production
- [x] Permissions Policy configured

### Data Protection
- [x] Sensitive data encrypted at rest (Neon)
- [x] HTTPS enforced in production
- [x] Environment variables secured (.env.local)
- [x] No secrets in code
- [x] PII sanitization in logs (automatic)

### Database
- [x] Prisma ORM used (prevents SQL injection)
- [x] Parameterized queries only
- [x] Connection pooling configured
- [x] Database credentials secured

### Client-Side
- [x] React escapes output by default
- [x] DOMPurify for user-generated HTML
- [x] No eval() or Function() with user input
- [x] localStorage used securely (no sensitive data)
- [x] Sensitive tokens in httpOnly cookies

---

## Related Documentation

- [Authentication System](./authentication.md) - Firebase auth, roles, session management
- [API Architecture](./api.md) - API routes, protection, rate limiting
- [Error Handling](./error-handling.md) - Error handling and logging

---

*Last Updated: January 2026*
