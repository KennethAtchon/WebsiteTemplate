# Security Implementation - Core Architecture

## Overview

Comprehensive security implementation covering multiple attack vectors and protection mechanisms.

**Security Layers:**
- Authentication & Authorization
- CSRF Protection
- CORS Configuration
- Rate Limiting
- Security Headers (CSP, HSTS, etc.)
- Input Validation
- SQL Injection Prevention
- XSS Protection

---

## Table of Contents

1. [Security Headers](#security-headers)
2. [CSRF Protection](#csrf-protection)
3. [CORS Configuration](#cors-configuration)
4. [Rate Limiting](#rate-limiting)
5. [Input Validation](#input-validation)
6. [SQL Injection Prevention](#sql-injection-prevention)
7. [XSS Protection](#xss-protection)
8. [Security Checklist](#security-checklist)

---

## Security Headers

### Comprehensive Header Configuration

```typescript
// middleware.ts
export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  
  // Content Security Policy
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
  const permissionsPolicy = [
    'camera=()',
    'microphone=()',
    'geolocation=()',
    'payment=(self)',
  ].join(', ');
  
  response.headers.set('Permissions-Policy', permissionsPolicy);
  
  return response;
}
```

---

## CSRF Protection

See [CSRF Protection](./csrf-protection.md) for detailed implementation.

**Quick Overview:**
```typescript
// Generate token
const token = generateCSRFToken(sessionId);

// Validate token
const isValid = await requireCSRFToken(request, sessionId);

// Required for: POST, PUT, PATCH, DELETE
// Skipped for: GET, HEAD, OPTIONS
```

---

## CORS Configuration

See [CORS Configuration](./cors-configuration.md) for detailed implementation.

**Quick Overview:**
```typescript
// Allowed origins
const allowedOrigins = [
  'https://myapp.com',
  'https://www.myapp.com',
  'http://localhost:3000', // Development
];

// Validate origin
if (!allowedOrigins.includes(origin)) {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}
```

---

## Rate Limiting

See [Rate Limiting](./rate-limiting.md) for detailed implementation.

**Quick Overview:**
```typescript
// Rate limit by endpoint type
const configs = {
  auth: { window: 60, maxRequests: 5 },
  payment: { window: 3600, maxRequests: 30 },
  admin: { window: 60, maxRequests: 30 },
  customer: { window: 60, maxRequests: 60 },
  public: { window: 60, maxRequests: 500 },
};

// Apply rate limiting
const allowed = await applyRateLimit(request, 'auth');
if (!allowed) {
  return NextResponse.json(
    { error: 'Rate limit exceeded' },
    { status: 429 }
  );
}
```

---

## Input Validation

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
  
  const validData = result.data;
  // Use validData safely
}
```

### Sanitization

```typescript
import { sanitizeObject } from '@/shared/utils/security/pii-sanitization';

// Sanitize PII before logging
debugLog.info('User created', {}, sanitizeObject(userData));

// DOMPurify for HTML (client-side)
import DOMPurify from 'dompurify';
const clean = DOMPurify.sanitize(dirty);
```

---

## SQL Injection Prevention

### Prisma ORM (Parameterized Queries)

```typescript
// ✅ CORRECT: Prisma prevents SQL injection
const user = await prisma.user.findUnique({
  where: { email: userInput }  // Automatically escaped
});

// ✅ CORRECT: Raw queries with parameterization
const results = await prisma.$queryRaw`
  SELECT * FROM users WHERE email = ${userInput}
`;

// ❌ WRONG: String interpolation (DON'T DO THIS)
const query = `SELECT * FROM users WHERE email = '${userInput}'`;
```

---

## XSS Protection

### Server-Side

```typescript
// ✅ React automatically escapes
<div>{userInput}</div>  // Safe

// ⚠️ Dangerous - only use with trusted content
<div dangerouslySetInnerHTML={{ __html: trustedHtml }} />

// ✅ Sanitize before using dangerouslySetInnerHTML
import DOMPurify from 'dompurify';
const clean = DOMPurify.sanitize(userInput);
<div dangerouslySetInnerHTML={{ __html: clean }} />
```

### Headers

```typescript
// Content Security Policy prevents inline scripts
"script-src 'self'"  // Only scripts from same origin

// X-XSS-Protection header
response.headers.set('X-XSS-Protection', '1; mode=block');
```

---

## Security Checklist

### Authentication & Authorization
- [ ] Firebase Auth implemented
- [ ] Server-side token verification on all protected routes
- [ ] Custom claims for roles
- [ ] Admin verification enforced
- [ ] Session management secure

### API Security
- [ ] CSRF protection on mutations
- [ ] Rate limiting on all endpoints
- [ ] CORS properly configured
- [ ] Input validation with Zod
- [ ] Proper error handling (no sensitive data leaked)

### Headers
- [ ] Content Security Policy configured
- [ ] X-Frame-Options set to DENY
- [ ] X-Content-Type-Options set to nosniff
- [ ] HSTS enabled in production
- [ ] Permissions Policy configured

### Data Protection
- [ ] Sensitive data encrypted at rest
- [ ] HTTPS enforced in production
- [ ] Environment variables secured
- [ ] No secrets in code
- [ ] PII sanitization in logs

### Database
- [ ] Prisma ORM used (prevents SQL injection)
- [ ] Parameterized queries only
- [ ] Connection pooling configured
- [ ] Database credentials secured

### Client-Side
- [ ] React escapes output by default
- [ ] DOMPurify used for user HTML
- [ ] No eval() or Function() with user input
- [ ] localStorage used securely
- [ ] Sensitive tokens in httpOnly cookies

---

## Related Documentation

- [Authentication System](./authentication-system.md)
- [Authorization & Roles](./authorization-roles.md)
- [CSRF Protection](./csrf-protection.md)
- [CORS Configuration](./cors-configuration.md)
- [Rate Limiting](./rate-limiting.md)

---

*Last Updated: December 2025*

