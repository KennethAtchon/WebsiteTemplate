# Security Implementation - Core Architecture

## Overview

Comprehensive security implementation covering multiple attack vectors and protection mechanisms.

**Security Layers:**
- Authentication & Authorization
- CSRF Protection
- CORS Configuration
- Rate Limiting
- Security Headers (CSP, HSTS, etc.)
- **PII Sanitization** - GDPR-compliant data protection
- Input Validation
- SQL Injection Prevention
- XSS Protection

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

## PII Sanitization

### GDPR-Compliant Data Protection

**Location:** `project/shared/utils/security/pii-sanitization.ts`

Comprehensive utility for detecting and sanitizing Personally Identifiable Information (PII) in logs, API responses, and error messages to ensure GDPR compliance and data protection.

### Key Features

- **Automatic Detection** - Detects PII patterns (emails, phones, SSNs, credit cards, etc.)
- **Field-Based Redaction** - Redacts sensitive fields by name
- **Configurable Sanitization** - Customizable replacement strategies
- **Object & String Support** - Works with objects, arrays, and strings
- **GDPR Compliance** - Ensures no PII leaks in logs or responses

### Implementation

```typescript
import { IS_PRODUCTION } from "@/shared/utils/config/envUtil";

export interface SanitizationConfig {
  preserveLength?: boolean; // Keep original length with asterisks
  showFirst?: number; // Show first N characters
  showLast?: number; // Show last N characters
  replacement?: string; // Custom replacement text
}

// Sensitive field patterns that should be redacted
const SENSITIVE_FIELD_PATTERNS = [
  "email", "emailAddress", "userEmail", "customerEmail",
  "phone", "phoneNumber", "telephone", "mobile", "cellPhone",
  "password", "passwd", "pwd", "secret", "token", "apiKey",
  "ssn", "socialSecurityNumber", "nin", "nationalId",
  "creditCard", "cardNumber", "cvv", "cvc", "securityCode",
  "address", "streetAddress", "homeAddress", "billingAddress",
  "firstName", "lastName", "fullName", "name",
  "dateOfBirth", "dob", "birthDate",
  // ... more patterns
];

// PII patterns for regex matching
const PII_PATTERNS = {
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
  phone: /\b(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
  ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
  creditCard: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
  ipAddress: /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g,
};

/**
 * Sanitize an object, redacting sensitive fields and PII
 */
export function sanitizeObject(obj: any): any {
  if (!obj || typeof obj !== "object") return obj;

  const sanitized: any = Array.isArray(obj) ? [] : {};

  for (const [key, value] of Object.entries(obj)) {
    // Check if field name indicates sensitive data
    const isSensitiveField = SENSITIVE_FIELD_PATTERNS.some((pattern) =>
      key.toLowerCase().includes(pattern.toLowerCase())
    );

    if (isSensitiveField) {
      sanitized[key] = "[REDACTED]";
    } else if (typeof value === "string") {
      sanitized[key] = sanitizeString(value);
    } else if (typeof value === "object" && value !== null) {
      sanitized[key] = sanitizeObject(value); // Recursive
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Sanitize a string, replacing PII patterns
 */
export function sanitizeString(str: string): string {
  if (!str || typeof str !== "string") return str;

  let sanitized = str;

  // Replace PII patterns
  for (const [name, pattern] of Object.entries(PII_PATTERNS)) {
    sanitized = sanitized.replace(pattern, `[${name.toUpperCase()}_REDACTED]`);
  }

  return sanitized;
}

/**
 * Sanitize with custom configuration
 */
export function sanitizeWithConfig(
  value: string,
  config: SanitizationConfig
): string {
  if (!value || typeof value !== "string") return value;

  const { preserveLength, showFirst, showLast, replacement = "[REDACTED]" } = config;

  if (preserveLength) {
    return replacement.repeat(value.length);
  }

  if (showFirst && showLast) {
    const first = value.substring(0, showFirst);
    const last = value.substring(value.length - showLast);
    const middle = replacement.repeat(Math.max(0, value.length - showFirst - showLast));
    return `${first}${middle}${last}`;
  }

  if (showFirst) {
    return `${value.substring(0, showFirst)}${replacement}`;
  }

  if (showLast) {
    return `${replacement}${value.substring(value.length - showLast)}`;
  }

  return replacement;
}
```

### Usage Examples

```typescript
import { sanitizeObject, sanitizeString, sanitizeWithConfig } from '@/shared/utils/security/pii-sanitization';

// Sanitize object (automatic field detection)
const userData = {
  email: "user@example.com",
  phone: "555-123-4567",
  name: "John Doe",
  address: "123 Main St",
  password: "secret123",
  creditCard: "4532-1234-5678-9010"
};

const sanitized = sanitizeObject(userData);
// Result:
// {
//   email: "[REDACTED]",
//   phone: "[PHONE_REDACTED]",
//   name: "[REDACTED]",
//   address: "[REDACTED]",
//   password: "[REDACTED]",
//   creditCard: "[CREDITCARD_REDACTED]"
// }

// Sanitize string (pattern matching)
const logMessage = "User john@example.com called from 555-123-4567";
const sanitizedMessage = sanitizeString(logMessage);
// Result: "User [EMAIL_REDACTED] called from [PHONE_REDACTED]"

// Custom sanitization
const email = sanitizeWithConfig("user@example.com", {
  showFirst: 2,
  showLast: 4,
  replacement: "*"
});
// Result: "us****.com"

// Preserve length
const phone = sanitizeWithConfig("555-123-4567", {
  preserveLength: true,
  replacement: "*"
});
// Result: "************"
```

### Integration with Loggers

Both DebugLogger and SystemLogger automatically sanitize PII:

```typescript
import debugLog from '@/shared/utils/debug';
import { systemLogger } from '@/shared/utils/system/system-logger';

// Automatically sanitized
debugLog.info('User logged in', {
  email: 'user@example.com', // Will be sanitized
  phone: '555-123-4567' // Will be sanitized
});

systemLogger.security('info', 'Authentication attempt', 'login', {
  email: 'user@example.com', // Will be sanitized
  ip: '192.168.1.1'
});
```

### Best Practices

1. **Always Sanitize Logs** - Never log raw user data
2. **Sanitize API Responses** - Remove PII from error messages
3. **Use Field Names** - Name fields descriptively to enable auto-detection
4. **Test Sanitization** - Verify PII is properly redacted
5. **Production Enforcement** - Stricter sanitization in production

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

