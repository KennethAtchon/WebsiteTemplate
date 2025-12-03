# Caching Strategies - Core Architecture

## Overview

Caching strategies for improved performance and reduced load.

---

## Types of Caching

### 1. Client-Side Caching (React Query)

```typescript
const { data } = useQuery({
  queryKey: ['users'],
  queryFn: fetchUsers,
  staleTime: 5 * 60 * 1000, // 5 minutes
  cacheTime: 10 * 60 * 1000, // 10 minutes
});
```

### 2. Server-Side Caching (Next.js)

```typescript
// Route segment config
export const revalidate = 3600; // 1 hour

// Dynamic function
export async function generateStaticParams() {
  // Pre-render at build time
}
```

### 3. API Response Caching

```typescript
const response = NextResponse.json({ data });
response.headers.set('Cache-Control', 'public, max-age=3600');
return response;
```

### 4. Database Query Caching (Redis)

```typescript
const cacheKey = `user:${userId}`;
const cached = await redis.get(cacheKey);

if (cached) {
  return JSON.parse(cached);
}

const user = await prisma.user.findUnique({...});
await redis.setex(cacheKey, 3600, JSON.stringify(user));

return user;
```

---

## Cache Invalidation

```typescript
// Invalidate on mutation
const mutation = useMutation({
  mutationFn: updateUser,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['users'] });
  },
});
```

---

## Best Practices

1. Cache static content aggressively
2. Use short TTLs for dynamic content
3. Implement cache invalidation strategy
4. Monitor cache hit rates
5. Use CDN for assets

---

*Last Updated: December 2025*

