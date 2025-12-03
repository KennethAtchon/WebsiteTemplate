# Caching Strategies - Core Architecture

## Overview

Multi-layered caching strategy using Redis for server-side caching, Next.js built-in caching for static/dynamic content, and React Query for client-side data caching. Designed for optimal performance and reduced database load.

**Key Caching Layers:**
1. **Redis (Server-side):** Rate limiting, session data, API responses
2. **Next.js (SSG/ISR):** Static page generation and revalidation
3. **React Query (Client-side):** API response caching and synchronization
4. **CDN (Vercel Edge):** Static assets and edge caching

---

## Table of Contents

1. [Redis Caching (Server-side)](#redis-caching-server-side)
2. [Next.js Caching (SSG/ISR)](#nextjs-caching-ssgisr)
3. [API Response Caching](#api-response-caching)
4. [React Query (Client-side)](#react-query-client-side)
5. [CDN & Edge Caching](#cdn--edge-caching)
6. [Cache Invalidation Strategies](#cache-invalidation-strategies)
7. [Real Project Examples](#real-project-examples)
8. [Best Practices](#best-practices)

---

## Redis Caching (Server-side)

### Redis Connection Setup

**Location:** `project/shared/services/db/redis.ts`

```typescript
import Redis from "ioredis";

const REDIS_RETRY_BASE_DELAY = 50;
const REDIS_RETRY_MAX_DELAY = 2000;

let redis: Redis | null = null;

function getRedisConnection(): Redis {
  if (!redis) {
    redis = createRedisConnection();
  }
  return redis;
}

function createRedisConnection(): Redis {
  const redisUrl = process.env.REDIS_URL;
  
  if (!redisUrl) {
    throw new Error("REDIS_URL environment variable is required");
  }
  
  const connection = new Redis(`${redisUrl}?family=0`, {
    retryStrategy: (times: number) => {
      return Math.min(times * REDIS_RETRY_BASE_DELAY, REDIS_RETRY_MAX_DELAY);
    },
  });

  // Event handlers for monitoring
  connection.on("error", (err) => {
    systemLogger.redis("error", "Redis Client Error", "connection-error", err);
  });

  connection.on("connect", () => {
    systemLogger.redis("info", "Connected to Redis", "connection-established");
  });

  return connection;
}

export default getRedisConnection;
```

### Use Cases for Redis Caching

#### 1. Rate Limiting (Current Implementation)

**Location:** `project/shared/services/rate-limit/rate-limit-redis.ts`

```typescript
import getRedisConnection from "../db/redis";

const RATE_LIMIT_WINDOW = 60; // seconds
const RATE_LIMIT_MAX_REQUESTS = 10;

export async function checkRateLimit(
  ip: string,
  options?: { window?: number; maxRequests?: number }
): Promise<boolean> {
  try {
    const redis = getRedisConnection();
    const window = options?.window ?? RATE_LIMIT_WINDOW;
    const maxRequests = options?.maxRequests ?? RATE_LIMIT_MAX_REQUESTS;
    const key = `rate_limit:${ip}`;

    const current = await redis.get(key);

    if (current === null) {
      // First request in window
      await redis.setex(key, window, "1");
      return true;
    }

    const count = parseInt(current);
    if (count >= maxRequests) {
      return false; // Rate limit exceeded
    }

    // Increment counter
    await redis.incr(key);
    return true;
  } catch (error) {
    debugLog.error("Rate limit check failed", { service: "rate-limit", ip }, error);
    return true; // Allow request on error (fail-open)
  }
}
```

#### 2. User Session Caching (Example Pattern)

```typescript
// Cache user session data
export async function cacheUserSession(userId: string, sessionData: any, ttl: number = 3600) {
  const redis = getRedisConnection();
  const key = `session:${userId}`;
  
  await redis.setex(key, ttl, JSON.stringify(sessionData));
}

// Retrieve cached session
export async function getUserSession(userId: string): Promise<any | null> {
  const redis = getRedisConnection();
  const key = `session:${userId}`;
  
  const cached = await redis.get(key);
  
  if (!cached) return null;
  
  try {
    return JSON.parse(cached);
  } catch (error) {
    debugLog.error('Failed to parse cached session', { userId }, error);
    return null;
  }
}

// Invalidate session
export async function invalidateUserSession(userId: string) {
  const redis = getRedisConnection();
  await redis.del(`session:${userId}`);
}
```

#### 3. API Response Caching (Example Pattern)

```typescript
export async function cachedApiCall<T>(
  cacheKey: string,
  fetchFn: () => Promise<T>,
  ttl: number = 300
): Promise<T> {
  const redis = getRedisConnection();
  
  // Try cache first
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    debugLog.info('Cache hit', { cacheKey });
    return JSON.parse(cached);
  }
  
  // Cache miss - fetch fresh data
  debugLog.info('Cache miss', { cacheKey });
  const data = await fetchFn();
  
  // Store in cache
  await redis.setex(cacheKey, ttl, JSON.stringify(data));
  
  return data;
}

// Usage
const users = await cachedApiCall(
  'users:list',
  () => prisma.user.findMany(),
  600 // 10 minutes
);
```

#### 4. Calculation Results Caching (Example for Calculator App)

```typescript
import crypto from 'crypto';

export async function cachedCalculation<T>(
  calculationType: string,
  inputs: Record<string, any>,
  calculateFn: () => T,
  ttl: number = 3600
): Promise<T> {
  const redis = getRedisConnection();
  
  // Create cache key from inputs hash
  const inputHash = crypto.createHash('sha256')
    .update(JSON.stringify(inputs))
    .digest('hex');
  
  const cacheKey = `calc:${calculationType}:${inputHash}`;
  
  // Check cache
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    debugLog.info('Calculation cache hit', { type: calculationType });
    return JSON.parse(cached);
  }
  
  // Perform calculation
  const result = calculateFn();
  
  // Cache result
  await redis.setex(cacheKey, ttl, JSON.stringify(result));
  
  return result;
}

// Usage in calculator service
const mortgageResult = await cachedCalculation(
  'mortgage',
  { loanAmount: 300000, interestRate: 3.5, term: 30 },
  () => calculateMortgage(inputs),
  3600
);
```

---

## Next.js Caching (SSG/ISR)

### Static Generation (SSG)

```typescript
// app/(public)/features/page.tsx
// Pre-rendered at build time
export default function FeaturesPage() {
  return (
    <div>
      <h1>Features</h1>
      {/* Static content */}
    </div>
  );
}
```

### Incremental Static Regeneration (ISR)

```typescript
// Revalidate every hour
export const revalidate = 3600;

export default async function PricingPage() {
  // Fetch pricing data (will be cached for 1 hour)
  const tiers = await getPricingTiers();
  
  return (
    <div>
      <h1>Pricing</h1>
      {tiers.map(tier => <PricingCard key={tier.id} tier={tier} />)}
    </div>
  );
}
```

### Dynamic Rendering with Caching

```typescript
// Fetch data with Next.js cache
export default async function BlogPost({ params }: { params: { slug: string } }) {
  const post = await fetch(`https://api.example.com/posts/${params.slug}`, {
    next: { revalidate: 60 } // Revalidate every 60 seconds
  }).then(res => res.json());
  
  return <article>{post.content}</article>;
}
```

---

## API Response Caching

### Cache-Control Headers

```typescript
// app/api/public/stats/route.ts
export async function GET() {
  const stats = await getPublicStats();
  
  const response = NextResponse.json({ data: stats });
  
  // Cache for 5 minutes
  response.headers.set('Cache-Control', 'public, max-age=300, s-maxage=300');
  
  return response;
}
```

### Conditional Caching (Authenticated vs Public)

```typescript
export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  
  if (authResult instanceof NextResponse) {
    // Unauthenticated - allow caching
    const response = NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    response.headers.set('Cache-Control', 'public, max-age=60');
    return response;
  }
  
  // Authenticated - no caching
  const userData = await getUserData(authResult.user.id);
  const response = NextResponse.json({ data: userData });
  response.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate');
  
  return response;
}
```

---

## React Query (Client-side)

### Setup

```tsx
// app/layout.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export default function RootLayout({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
```

### Usage Example

```tsx
import { useQuery } from '@tanstack/react-query';

function UserProfile() {
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['userProfile'],
    queryFn: async () => {
      const res = await authenticatedFetchJson('/api/customer/profile');
      return res.json();
    },
    staleTime: 5 * 60 * 1000, // Fresh for 5 minutes
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <h1>{profile.name}</h1>
      <p>{profile.email}</p>
    </div>
  );
}
```

### Cache Invalidation on Mutation

```tsx
import { useMutation, useQueryClient } from '@tanstack/react-query';

function UpdateProfileButton() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (updatedData) => {
      const res = await authenticatedFetchJson('/api/customer/profile', {
        method: 'PUT',
        body: JSON.stringify(updatedData),
      });
      return res.json();
    },
    onSuccess: () => {
      // Invalidate and refetch user profile
      queryClient.invalidateQueries({ queryKey: ['userProfile'] });
    },
  });

  return (
    <button onClick={() => mutation.mutate({ name: 'New Name' })}>
      Update Profile
    </button>
  );
}
```

---

## CDN & Edge Caching

### Vercel Edge Caching

Vercel automatically caches static assets and pages at the edge:

- **Static Assets:** `/public/*` files are cached indefinitely
- **Static Pages:** Pre-rendered pages are cached globally
- **API Routes:** Can opt-in to edge caching with `Cache-Control` headers

### Image Optimization & Caching

```tsx
import Image from 'next/image';

// Next.js Image component automatically caches optimized images
<Image
  src="/hero.jpg"
  width={800}
  height={600}
  alt="Hero"
  priority  // Load immediately (above-the-fold)
/>
```

**next.config.ts:**

```typescript
export default {
  images: {
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60, // Cache optimized images for 60 seconds
  },
};
```

---

## Cache Invalidation Strategies

### 1. Time-based (TTL)

```typescript
// Redis with TTL
await redis.setex('cache:key', 3600, JSON.stringify(data)); // Expires in 1 hour
```

### 2. Event-based (Manual Invalidation)

```typescript
// Invalidate on user update
await updateUser(userId, newData);
await redis.del(`user:${userId}`);
await queryClient.invalidateQueries({ queryKey: ['user', userId] });
```

### 3. Tag-based (Next.js)

```typescript
import { revalidateTag } from 'next/cache';

// Fetch with tag
const data = await fetch('https://api.example.com/users', {
  next: { tags: ['users'] }
});

// Invalidate by tag
revalidateTag('users');
```

### 4. Stale-While-Revalidate (React Query)

```typescript
useQuery({
  queryKey: ['users'],
  queryFn: fetchUsers,
  staleTime: 5 * 60 * 1000, // Fresh for 5 minutes
  cacheTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  refetchOnMount: 'always', // Always refetch on mount (SWR pattern)
});
```

---

## Real Project Examples

### Rate Limiting with Redis

```typescript
// Comprehensive rate limiter with multiple tiers
export async function applyRateLimit(
  request: NextRequest,
  customType?: RateLimitType
): Promise<NextResponse | null> {
  const rateLimitType = customType || determineRateLimitType(request.nextUrl.pathname);
  const config = RATE_LIMIT_CONFIGS[rateLimitType];
  const key = getRateLimitKey(request);

  const result = await checkRateLimitWithDetails(key, {
    window: config.window,
    maxRequests: config.maxRequests,
    keyPrefix: config.keyPrefix,
  });

  if (!result.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      {
        status: 429,
        headers: {
          'X-RateLimit-Limit': config.maxRequests.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': result.resetTime.toString(),
        },
      }
    );
  }

  return null; // Allowed
}
```

---

## Best Practices

### 1. Cache Static Content Aggressively

```typescript
// ✅ GOOD: Long TTL for static content
response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');

// ❌ BAD: No caching for static assets
response.headers.set('Cache-Control', 'no-cache');
```

### 2. Short TTLs for Dynamic Content

```typescript
// ✅ GOOD: Short TTL for user-specific data
response.headers.set('Cache-Control', 'private, max-age=60');
```

### 3. Implement Cache Invalidation

```typescript
// ✅ GOOD: Invalidate on mutation
const mutation = useMutation({
  mutationFn: updateUser,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['user'] });
    redis.del(`user:${userId}`);
  },
});

// ❌ BAD: No invalidation, stale data persists
```

### 4. Monitor Cache Hit Rates

```typescript
const cached = await redis.get(key);

if (cached) {
  debugLog.info('Cache hit', { cacheKey: key, service: 'caching' });
  return JSON.parse(cached);
} else {
  debugLog.info('Cache miss', { cacheKey: key, service: 'caching' });
  // Fetch fresh data...
}
```

### 5. Use CDN for Assets

```typescript
// ✅ GOOD: Use Next.js Image component (auto-CDN via Vercel)
<Image src="/logo.png" width={100} height={100} alt="Logo" />

// ❌ BAD: Direct img tag (no optimization, no CDN)
<img src="/logo.png" alt="Logo" />
```

### 6. Graceful Cache Failures

```typescript
try {
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);
} catch (error) {
  debugLog.error('Cache retrieval failed', { key }, error);
  // Fall through to fetch fresh data
}

// Always have fallback to database/API
return await fetchFreshData();
```

---

## Performance Metrics

### Measure Cache Effectiveness

```typescript
let cacheHits = 0;
let cacheMisses = 0;

export async function getCachedData(key: string, fetchFn: () => Promise<any>) {
  const cached = await redis.get(key);
  
  if (cached) {
    cacheHits++;
    debugLog.info('Cache metrics', {
      hitRate: (cacheHits / (cacheHits + cacheMisses) * 100).toFixed(2) + '%'
    });
    return JSON.parse(cached);
  }
  
  cacheMisses++;
  const data = await fetchFn();
  await redis.setex(key, 300, JSON.stringify(data));
  
  return data;
}
```

---

## Related Documentation

- [Performance Optimization](./performance-optimization.md)
- [Database Patterns](./database-patterns.md)
- [API Architecture](./api-architecture.md)
- [Rate Limiting](./rate-limiting.md)

---

*Last Updated: December 2025*
