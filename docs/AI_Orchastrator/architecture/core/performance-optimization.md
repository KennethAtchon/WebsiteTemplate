# Performance Optimization - Core Architecture

## Overview

Performance optimization strategies for React, Next.js, and database queries.

---

## React Optimization

### 1. Memoization

```tsx
// Memoize component
const MemoizedComponent = memo(ExpensiveComponent);

// Memoize callback
const handleClick = useCallback(() => {
  doSomething();
}, [dependencies]);

// Memoize value
const expensiveValue = useMemo(() => {
  return computeExpensiveValue(data);
}, [data]);
```

### 2. Code Splitting

```tsx
// Dynamic import
const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
  loading: () => <Spinner />,
});
```

---

## Database Optimization

### 1. Indexes

```prisma
@@index([email])
@@index([createdAt, status])
```

### 2. Select Only Needed Fields

```typescript
const users = await prisma.user.findMany({
  select: {
    id: true,
    name: true,
    email: true,
  }
});
```

### 3. Batch Queries

```typescript
const [users, orders] = await Promise.all([
  prisma.user.findMany(),
  prisma.order.findMany(),
]);
```

---

## Image Optimization

```tsx
import Image from 'next/image';

<Image
  src="/hero.jpg"
  width={800}
  height={600}
  alt="Hero"
  priority  // For above-the-fold images
/>
```

---

## Caching

```typescript
// API route caching
export const revalidate = 3600; // 1 hour

// React Query caching
useQuery({
  queryKey: ['users'],
  queryFn: fetchUsers,
  staleTime: 5 * 60 * 1000, // 5 minutes
});
```

---

## Best Practices

1. Use Next.js Image component
2. Implement code splitting for large components
3. Add database indexes for frequent queries
4. Cache static content
5. Monitor with Web Vitals

---

*Last Updated: December 2025*

