# Rate Limiting - Core Architecture

## Overview

Comprehensive rate limiting system with Redis-based distributed limiting, IP blocking, and per-endpoint configurations.

**Implementation:**
- **Comprehensive Rate Limiter** - Advanced rate limiting with IP blocking support
- Redis for distributed rate limiting
- Sliding window algorithm
- Per-endpoint configurations
- User/Session/IP-based limiting
- IP blocking for security

---

## Table of Contents

1. [Why Rate Limiting](#why-rate-limiting)
2. [Comprehensive Rate Limiter](#comprehensive-rate-limiter)
3. [Rate Limit Configurations](#rate-limit-configurations)
4. [Implementation](#implementation)
5. [IP Blocking](#ip-blocking)
6. [Identifier Strategy](#identifier-strategy)
7. [Response Headers](#response-headers)
8. [Best Practices](#best-practices)

---

## Why Rate Limiting

### Prevents

- **Brute Force Attacks**: Limit login attempts
- **DoS Attacks**: Prevent resource exhaustion
- **API Abuse**: Enforce fair usage
- **Scraping**: Limit automated data extraction
- **Cost Control**: Prevent excessive external API calls

---

## Comprehensive Rate Limiter

### Rate Limiting Flow

```mermaid
sequenceDiagram
    participant Client
    participant API as API Route
    participant RateLimiter as Comprehensive Rate Limiter
    participant IPCheck as IP Security Check
    participant Redis
    participant Logger as System Logger
    participant Response
    
    Client->>API: POST /api/auth/session<br/>IP: 192.168.1.1
    API->>RateLimiter: applyComprehensiveRateLimit(request, { rateLimitType: 'auth' })
    
    RateLimiter->>IPCheck: Check if IP is blocked
    IPCheck->>IPCheck: Check blocked IPs list
    
    alt IP is Blocked
        IPCheck-->>RateLimiter: IP blocked
        RateLimiter->>Logger: Log security event (IP blocked)
        RateLimiter-->>API: 403 { error: 'IP address blocked' }
        API-->>Client: 403 Forbidden
    else IP Not Blocked
        IPCheck-->>RateLimiter: IP allowed
        
        RateLimiter->>RateLimiter: Determine identifier<br/>(user > session > IP)
        
        alt Authenticated User
            RateLimiter->>RateLimiter: identifier = `user:${tokenPrefix}`
        else Session ID Present
            RateLimiter->>RateLimiter: identifier = `session:${sessionId}`
        else IP Only
            RateLimiter->>RateLimiter: identifier = `ip:${ip}`
        end
        
        RateLimiter->>RateLimiter: Get config for 'auth'<br/>{ window: 60, maxRequests: 5 }
        RateLimiter->>Redis: checkRateLimit(identifier, config)
        
        Redis->>Redis: Get current count for key
        Redis->>Redis: Check if count < maxRequests
        
        alt Within Limit
            Redis->>Redis: Increment counter
            Redis->>Redis: Set expiry (60s)
            Redis-->>RateLimiter: { allowed: true, remaining: 3 }
            RateLimiter-->>API: null (allowed)
            API->>API: Process request
            API-->>Client: 200 { data: {...} }
        else Rate Limit Exceeded
            Redis-->>RateLimiter: { allowed: false, remaining: 0, resetAt: timestamp }
            RateLimiter->>Logger: Log rate limit violation
            RateLimiter->>Response: Create 429 response<br/>+ X-RateLimit headers
            RateLimiter-->>API: 429 Response
            API-->>Client: 429 { error: 'Rate limit exceeded', retryAfter: 60 }
        end
    end
```

### Advanced Rate Limiting with IP Blocking

**Location:** `project/shared/services/rate-limit/comprehensive-rate-limiter.ts`

The Comprehensive Rate Limiter provides advanced rate limiting with IP blocking, security event logging, and automatic endpoint type detection.

### Key Features

- **IP Blocking** - Block specific IP addresses for security
- **Auto-Detection** - Automatically determines rate limit type from pathname
- **Security Logging** - Logs all rate limit violations and IP blocks
- **Multiple Identifier Support** - User ID, Session ID, or IP address
- **Endpoint-Specific Limits** - Different limits for auth, payment, admin, etc.

### Implementation

```typescript
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "./rate-limit-redis";
import { systemLogger } from "@/shared/utils/system/system-logger";
import { getSessionId } from "@/shared/services/session/session-manager";

// Rate limit configurations for different endpoint types
export const RATE_LIMIT_CONFIGS = {
  // Authentication endpoints - stricter limits
  auth: {
    window: 60, // 1 minute
    maxRequests: 5,
    keyPrefix: "auth_rate_limit",
  },

  // Payment/booking endpoints - very strict limits
  payment: {
    window: 3600, // 1 hour
    maxRequests: 30,
    keyPrefix: "payment_rate_limit",
  },

  // File upload endpoints - moderate limits
  upload: {
    window: 60, // 1 minute
    maxRequests: 25,
    keyPrefix: "upload_rate_limit",
  },

  // Admin endpoints - moderate limits
  admin: {
    window: 60, // 1 minute
    maxRequests: 30,
    keyPrefix: "admin_rate_limit",
  },

  // Customer endpoints - standard limits
  customer: {
    window: 60, // 1 minute
    maxRequests: 60,
    keyPrefix: "customer_rate_limit",
  },

  // Public endpoints - more generous limits
  public: {
    window: 60, // 1 minute
    maxRequests: 500,
    keyPrefix: "public_rate_limit",
  },

  // Health/system endpoints - minimal limits for monitoring
  health: {
    window: 60, // 1 minute
    maxRequests: 200,
    keyPrefix: "health_rate_limit",
  },

  // Default fallback for unclassified endpoints
  default: {
    window: 60, // 1 minute
    maxRequests: 30,
    keyPrefix: "default_rate_limit",
  },
} as const;

export type RateLimitType = keyof typeof RATE_LIMIT_CONFIGS;

/**
 * Check if an IP should be blocked (for security middleware)
 */
export function checkIpBlocking(
  request: NextRequest,
  blockedIps: string[] = []
): {
  shouldBlock: boolean;
  reason?: string;
  securityInfo: ReturnType<typeof getSecurityIp>;
} {
  const securityInfo = getSecurityIp(request);

  // Check against blocked IP list
  if (blockedIps.includes(securityInfo.ip)) {
    systemLogger.security(
      "warn",
      "Blocked IP attempted access",
      "ip-blocking",
      {
        blockedIp: securityInfo.ip,
        source: securityInfo.source,
        pathway: new URL(request.url).pathname,
        userAgent: request.headers.get("user-agent")?.substring(0, 100),
      }
    );

    return {
      shouldBlock: true,
      reason: "IP_BLOCKED",
      securityInfo,
    };
  }

  return {
    shouldBlock: false,
    securityInfo,
  };
}

/**
 * Apply comprehensive rate limiting with IP blocking
 */
export async function applyComprehensiveRateLimit(
  request: NextRequest,
  options?: {
    rateLimitType?: RateLimitType;
    blockedIps?: string[];
  }
): Promise<NextResponse | null> {
  // 1. Check IP blocking first
  const ipCheck = checkIpBlocking(request, options?.blockedIps || []);
  if (ipCheck.shouldBlock) {
    return NextResponse.json(
      {
        error: "Access denied",
        message: "Your IP address has been blocked",
      },
      { status: 403 }
    );
  }

  // 2. Determine rate limit type
  const limitType = options?.rateLimitType || 
    determineRateLimitType(new URL(request.url).pathname);

  // 3. Get rate limit identifier
  const identifier = getRateLimitIdentifier(request);

  // 4. Check rate limit
  const config = RATE_LIMIT_CONFIGS[limitType];
  const allowed = await checkRateLimit(identifier, config);

  if (!allowed) {
    // Log rate limit violation
    systemLogger.rateLimit("Rate limit exceeded", "applyRateLimit", {
      rateLimitKey: identifier,
      ip: ipCheck.securityInfo.ip,
      pathname: new URL(request.url).pathname,
      limitType,
    });

    return NextResponse.json(
      {
        error: "Rate limit exceeded",
        message: "Too many requests. Please wait before trying again.",
        retryAfter: config.window,
      },
      {
        status: 429,
        headers: {
          "X-RateLimit-Limit": config.maxRequests.toString(),
          "X-RateLimit-Window": config.window.toString(),
          "Retry-After": config.window.toString(),
        },
      }
    );
  }

  return null; // Allowed
}

/**
 * Determine rate limit type from pathname
 */
export function determineRateLimitType(pathname: string): RateLimitType {
  if (pathname.includes("/auth/") || pathname.includes("/sign-in") || pathname.includes("/sign-up")) {
    return "auth";
  }
  if (pathname.includes("/payment") || pathname.includes("/checkout")) {
    return "payment";
  }
  if (pathname.includes("/upload") || pathname.includes("/api/upload")) {
    return "upload";
  }
  if (pathname.includes("/admin/")) {
    return "admin";
  }
  if (pathname.includes("/customer/") || pathname.includes("/account")) {
    return "customer";
  }
  if (pathname.includes("/health") || pathname.includes("/ready")) {
    return "health";
  }
  if (pathname.startsWith("/api/public/")) {
    return "public";
  }
  return "default";
}

/**
 * Get rate limit identifier (user > session > IP)
 */
function getRateLimitIdentifier(request: NextRequest): string {
  // 1. Try authenticated user
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    if (token.length > 10) {
      return `user:${token.substring(0, 16)}`;
    }
  }

  // 2. Try session ID
  const sessionId = getSessionId(request);
  if (sessionId) {
    return `session:${sessionId}`;
  }

  // 3. Fall back to IP
  const securityInfo = getSecurityIp(request);
  return `ip:${securityInfo.ip}`;
}

/**
 * Get security IP with source tracking
 */
function getSecurityIp(request: NextRequest): {
  ip: string;
  source: string;
} {
  // Priority order for finding real IP
  const sources = [
    { header: "cf-connecting-ip", value: request.headers.get("cf-connecting-ip"), name: "Cloudflare" },
    { header: "x-real-ip", value: request.headers.get("x-real-ip"), name: "Nginx" },
    { header: "x-forwarded-for", value: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(), name: "Proxy" },
    { header: "ip", value: (request as any).ip, name: "Next.js" },
  ];

  for (const source of sources) {
    if (source.value && source.value !== "unknown") {
      return {
        ip: source.value,
        source: source.name,
      };
    }
  }

  // Localhost fallback
  const host = request.headers.get("host");
  if (host?.includes("localhost")) {
    return {
      ip: "localhost-dev",
      source: "localhost",
    };
  }

  return {
    ip: "unknown",
    source: "unknown",
  };
}
```

### Usage in API Routes

```typescript
// app/api/customer/profile/route.ts
import { applyComprehensiveRateLimit } from '@/shared/services/rate-limit/comprehensive-rate-limiter';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // Apply rate limiting
  const rateLimitResponse = await applyComprehensiveRateLimit(request, {
    rateLimitType: 'customer',
    blockedIps: process.env.BLOCKED_IPS?.split(',') || []
  });

  if (rateLimitResponse) {
    return rateLimitResponse; // Rate limited or blocked
  }

  // Continue with handler...
  const profile = await fetchProfile();
  return NextResponse.json({ data: profile });
}
```

---

## IP Blocking

### Security Feature

IP blocking allows you to permanently block specific IP addresses from accessing the application. This is useful for:
- Blocking known attackers
- Preventing abuse from specific sources
- Temporary bans for policy violations

### Implementation

```typescript
// Block IPs via environment variable or database
const BLOCKED_IPS = process.env.BLOCKED_IPS?.split(',') || [];

// Or from database
const blockedIps = await prisma.blockedIp.findMany({
  where: { isActive: true }
}).then(ips => ips.map(ip => ip.address));

// Apply in rate limiter
const rateLimitResponse = await applyComprehensiveRateLimit(request, {
  blockedIps: blockedIps
});
```

### Security Logging

All IP blocking events are logged via SystemLogger:

```typescript
systemLogger.security("warn", "Blocked IP attempted access", "ip-blocking", {
  blockedIp: "192.168.1.1",
  source: "x-forwarded-for",
  pathway: "/api/admin/customers",
  userAgent: "Mozilla/5.0..."
});
```

---

## Rate Limit Configurations

### Endpoint-Specific Limits

```typescript
export const RATE_LIMIT_CONFIGS = {
  auth: {
    window: 60,          // 1 minute
    maxRequests: 5,      // 5 login attempts
    keyPrefix: "auth_rate_limit"
  },
  
  payment: {
    window: 3600,        // 1 hour
    maxRequests: 30,     // 30 payment attempts
    keyPrefix: "payment_rate_limit"
  },
  
  admin: {
    window: 60,          // 1 minute
    maxRequests: 30,     // 30 requests
    keyPrefix: "admin_rate_limit"
  },
  
  customer: {
    window: 60,          // 1 minute
    maxRequests: 60,     // 60 requests
    keyPrefix: "customer_rate_limit"
  },
  
  public: {
    window: 60,          // 1 minute
    maxRequests: 500,    // 500 requests
    keyPrefix: "public_rate_limit"
  },
};
```

### Auto-Detection

```typescript
export function determineRateLimitType(pathname: string): RateLimitType {
  if (pathname.includes('/auth/')) return 'auth';
  if (pathname.includes('/payment')) return 'payment';
  if (pathname.includes('/admin/')) return 'admin';
  if (pathname.includes('/customer/')) return 'customer';
  if (pathname.includes('/public/')) return 'public';
  return 'default';
}
```

---

## Implementation

### Redis-Based Rate Limiting

```typescript
// rate-limit-redis.ts
import { redis } from '@/shared/services/db/redis';

export async function checkRateLimit(
  identifier: string,
  config: { window: number; maxRequests: number; keyPrefix: string }
): Promise<boolean> {
  const key = `${config.keyPrefix}:${identifier}`;
  const now = Date.now();
  const windowStart = now - config.window * 1000;
  
  try {
    // Sliding window using Redis sorted set
    // 1. Remove old entries
    await redis.zremrangebyscore(key, 0, windowStart);
    
    // 2. Count current requests
    const currentCount = await redis.zcard(key);
    
    // 3. Check if limit exceeded
    if (currentCount >= config.maxRequests) {
      return false; // Rate limit exceeded
    }
    
    // 4. Add new request
    await redis.zadd(key, now, `${now}-${Math.random()}`);
    
    // 5. Set expiry
    await redis.expire(key, config.window);
    
    return true; // Allowed
  } catch (error) {
    // Fail open - allow request if Redis fails
    return true;
  }
}
```

### Applying Rate Limit

```typescript
export async function applyRateLimit(
  request: NextRequest,
  rateLimitType: RateLimitType
): Promise<NextResponse | null> {
  const rateLimitKey = getRateLimitKey(request);
  const config = RATE_LIMIT_CONFIGS[rateLimitType];
  
  const allowed = await checkRateLimit(rateLimitKey, config);
  
  if (!allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded",
        message: "Too many requests. Please wait before trying again.",
        retryAfter: config.window
      },
      {
        status: 429,
        headers: {
          'X-RateLimit-Limit': config.maxRequests.toString(),
          'X-RateLimit-Window': config.window.toString(),
          'Retry-After': config.window.toString()
        }
      }
    );
  }
  
  return null; // Allowed
}
```

---

## Identifier Strategy

### Priority Order

```typescript
function getRateLimitKey(request: NextRequest): string {
  // 1. Authenticated user (best)
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    if (token.length > 10) {
      return `user:${token.substring(0, 16)}`;
    }
  }
  
  // 2. Session ID (good)
  const sessionId = getSessionId(request);
  if (sessionId) {
    return `session:${sessionId}`;
  }
  
  // 3. IP address (fallback)
  const ip = getClientIp(request);
  return `ip:${ip}`;
}
```

### IP Detection

```typescript
export function getClientIp(request: NextRequest): string {
  // Priority order for finding real IP
  const sources = [
    request.headers.get("cf-connecting-ip"),      // Cloudflare
    request.headers.get("x-real-ip"),             // Nginx
    request.headers.get("x-forwarded-for")?.split(",")[0], // Proxy
    (request as any).ip,                          // Next.js
  ];
  
  for (const ip of sources) {
    if (ip && ip !== 'unknown') {
      return ip;
    }
  }
  
  // Localhost fallback
  const host = request.headers.get("host");
  if (host?.includes("localhost")) {
    return "localhost-dev";
  }
  
  return "unknown";
}
```

---

## Response Headers

### Rate Limit Information

```typescript
function getRateLimitHeaders(limitType: RateLimitType) {
  const config = RATE_LIMIT_CONFIGS[limitType];
  
  return {
    'X-RateLimit-Limit': config.maxRequests.toString(),
    'X-RateLimit-Window': config.window.toString(),
    'X-RateLimit-Type': limitType,
  };
}

// Add to successful responses
response.headers.set('X-RateLimit-Limit', '60');
response.headers.set('X-RateLimit-Remaining', '45');
response.headers.set('X-RateLimit-Reset', '1701234567');
```

### 429 Response

```json
{
  "error": "Rate limit exceeded",
  "message": "Too many requests. Please wait before trying again.",
  "retryAfter": 60
}
```

Headers:
```
Status: 429 Too Many Requests
X-RateLimit-Limit: 60
X-RateLimit-Window: 60
Retry-After: 60
```

---

## Best Practices

### 1. Different Limits for Different Endpoints

```typescript
// ✅ CORRECT: Stricter limits for sensitive endpoints
auth: { maxRequests: 5 }       // Login
payment: { maxRequests: 30 }   // Checkout
public: { maxRequests: 500 }   // Public API
```

### 2. User-Based > IP-Based

```typescript
// ✅ CORRECT: Use user ID when available
const userId = await getUserIdFromToken(request);
const key = userId ? `user:${userId}` : `ip:${getClientIp(request)}`;
```

### 3. Fail Open on Redis Errors

```typescript
try {
  const allowed = await checkRateLimit(...);
  return allowed;
} catch (error) {
  // If Redis is down, allow request (fail open)
  return true;
}
```

### 4. Log Rate Limit Violations

```typescript
if (!allowed) {
  systemLogger.rateLimit("Rate limit exceeded", "applyRateLimit", {
    rateLimitKey,
    ip: securityIp,
    pathname,
    limitType,
  });
}
```

---

## Testing

```typescript
describe('Rate Limiting', () => {
  it('should allow requests under limit', async () => {
    for (let i = 0; i < 5; i++) {
      const response = await fetch('/api/auth/login');
      expect(response.status).not.toBe(429);
    }
  });
  
  it('should block requests over limit', async () => {
    // Make 6 requests (limit is 5)
    for (let i = 0; i < 6; i++) {
      await fetch('/api/auth/login');
    }
    
    // 6th request should be blocked
    const response = await fetch('/api/auth/login');
    expect(response.status).toBe(429);
  });
  
  it('should reset after window expires', async () => {
    // Make 5 requests
    for (let i = 0; i < 5; i++) {
      await fetch('/api/auth/login');
    }
    
    // Wait for window to expire
    await sleep(61000); // 61 seconds
    
    // Should be allowed again
    const response = await fetch('/api/auth/login');
    expect(response.status).not.toBe(429);
  });
});
```

---

## Related Documentation

- [Security Implementation](./security.md)
- [API Route Protection](./api-route-protection.md)
- [CSRF Protection](./csrf-protection.md)

---

*Last Updated: December 2025*

