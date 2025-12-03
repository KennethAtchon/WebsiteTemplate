# Rate Limiting - Core Architecture

## Overview

Redis-based rate limiting to prevent abuse, brute force attacks, and ensure fair resource usage.

**Implementation:**
- Redis for distributed rate limiting
- Sliding window algorithm
- Per-endpoint configurations
- User/Session/IP-based limiting

---

## Table of Contents

1. [Why Rate Limiting](#why-rate-limiting)
2. [Rate Limit Configurations](#rate-limit-configurations)
3. [Implementation](#implementation)
4. [Identifier Strategy](#identifier-strategy)
5. [Response Headers](#response-headers)
6. [Best Practices](#best-practices)

---

## Why Rate Limiting

### Prevents

- **Brute Force Attacks**: Limit login attempts
- **DoS Attacks**: Prevent resource exhaustion
- **API Abuse**: Enforce fair usage
- **Scraping**: Limit automated data extraction
- **Cost Control**: Prevent excessive external API calls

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

