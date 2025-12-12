# SWR (Stale-While-Revalidate) Patterns - Reference Documentation

**Status:** Archived (Replaced by Server Components + Server Actions)  
**Date:** December 2025  
**Reason:** Migrated to Next.js 15 Server Components architecture

---

## 📖 Overview

This document explains how SWR (stale-while-revalidate) was used in the application before migration to Server Components. It's kept for reference and understanding the migration.

**SWR** is a data fetching library that provides:
- Automatic caching
- Background revalidation
- Request deduplication
- Error retry
- Loading states

---

## 🔄 How SWR Works

### Core Concept

SWR uses a "stale-while-revalidate" strategy:
1. **Immediate return:** Returns cached (stale) data instantly
2. **Background fetch:** Fetches fresh data in the background
3. **Update:** Updates UI when fresh data arrives
4. **Cache:** Stores data for future requests

### Basic Usage Pattern

```typescript
import useSWR from 'swr';

function MyComponent() {
  const fetcher = (url: string) => fetch(url).then(r => r.json());
  
  const { data, error, isLoading } = useSWR('/api/data', fetcher);
  
  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  
  return <div>{data.name}</div>;
}
```

### Key Features

1. **Automatic Caching**
   - Data is cached by key (URL)
   - Multiple components using same key share cache
   - Cache persists across component unmounts

2. **Background Revalidation**
   - Fetches fresh data automatically
   - Updates UI when new data arrives
   - Configurable revalidation intervals

3. **Request Deduplication**
   - Multiple components requesting same data = 1 request
   - Prevents duplicate API calls

4. **Error Retry**
   - Automatically retries failed requests
   - Configurable retry strategy

---

## 🏗️ Architecture Patterns Used

### Pattern 1: App Context with SWR

**Location:** `shared/contexts/app-context.tsx`

```typescript
const {
  data: profileResponse,
  error: profileError,
  isLoading: profileLoading,
  mutate: mutateProfile,
} = useSWR<{
  profile: UserProfile;
  isOAuthUser: boolean;
}>(
  user && !authLoading ? "/api/customer/profile" : null,
  fetcher,
  {
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    refreshInterval: 300000, // 5 minutes
  }
);
```

**How it worked:**
- Fetched user profile on authentication
- Cached for 5 minutes
- Shared across all components via context
- Automatic background refresh

### Pattern 2: Component-Level SWR

**Location:** `features/admin/components/dashboard/dashboard-view.tsx`

```typescript
const {
  data: analyticsData,
  error: analyticsError,
  isLoading: analyticsLoading,
} = useSWR<AnalyticsResponse>(
  !authLoading && user ? "/api/admin/analytics" : null,
  fetcher
);
```

**How it worked:**
- Each component fetched its own data
- SWR deduplicated requests automatically
- Components could use `fallbackData` for initial render

### Pattern 3: Paginated Data with SWR

**Location:** `shared/hooks/use-paginated-data.ts`

```typescript
export function usePaginatedData<T>(
  endpoint: string,
  options: PaginationOptions
) {
  const fetcher = useSWRFetcher();
  
  const { data, error, isLoading } = useSWR(
    `${endpoint}?page=${options.page}&limit=${options.limit}`,
    fetcher
  );
  
  return { data, error, isLoading };
}
```

**How it worked:**
- Encapsulated pagination logic
- Reusable across components
- Automatic cache per page

---

## 🔧 Configuration Patterns

### Custom Fetcher with Authentication

**Location:** `shared/hooks/use-swr-fetcher.ts`

```typescript
export function useSWRFetcher<T = unknown>() {
  return useCallback(
    async (url: string): Promise<T> => {
      const response = await authenticatedFetch(url);
      if (!response.ok) throw new Error('Failed to fetch');
      return response.json();
    },
    []
  );
}
```

**Features:**
- Automatic authentication headers
- Error handling
- Type-safe responses

### Fallback Data Pattern

```typescript
const { data } = useSWR(
  '/api/data',
  fetcher,
  {
    fallbackData: initialData, // From Server Component
  }
);
```

**Benefits:**
- No loading state on initial render
- Instant data display
- Background refresh for updates

---

## 📊 Data Flow

### Before Migration (SWR Pattern)

```
1. Component Mounts
   ↓
2. useSWR Hook Called
   ↓
3. Check Cache (stale data)
   ↓
4. Return Stale Data Immediately (if available)
   ↓
5. Fetch Fresh Data in Background
   ↓
6. Update UI with Fresh Data
   ↓
7. Cache Fresh Data
```

### After Migration (Server Components)

```
1. Server Component Renders
   ↓
2. Fetch Data Directly (no cache needed)
   ↓
3. Return HTML with Data
   ↓
4. Client Component Receives Data as Props
   ↓
5. Server Actions for Mutations
   ↓
6. revalidatePath() Refreshes Server Component
```

---

## ⚡ Performance Characteristics

### SWR Advantages (Before)
- ✅ Instant data display (from cache)
- ✅ Background updates
- ✅ Request deduplication
- ✅ Automatic error retry

### SWR Disadvantages
- ❌ Extra network hop (client → API → database)
- ❌ JavaScript bundle size (~10KB)
- ❌ Loading states needed
- ❌ Cache management complexity

### Server Components Advantages (After)
- ✅ Faster initial load (data in HTML)
- ✅ No JavaScript needed for data fetching
- ✅ Better SEO (content in HTML)
- ✅ Simpler architecture

---

## 🔄 Migration Strategy Used

### Step 1: Create Data Access Layer
- Extracted database queries to shared services
- Services used by both API routes and Server Components

### Step 2: Migrate API Routes
- Updated API routes to use shared services
- Maintained backward compatibility

### Step 3: Create Server Components
- Pages fetch initial data server-side
- Pass data as props to client components

### Step 4: Replace SWR with Server Actions
- Mutations use Server Actions
- `revalidatePath()` refreshes Server Components
- No need for SWR cache updates

### Step 5: Remove SWR
- Delete SWR dependencies
- Remove SWR hooks and providers
- Update all components

---

## 📝 Common Patterns Reference

### Loading States

```typescript
const { data, isLoading } = useSWR('/api/data', fetcher);

if (isLoading) return <Loader />;
return <DataView data={data} />;
```

### Error Handling

```typescript
const { data, error } = useSWR('/api/data', fetcher);

if (error) return <ErrorView error={error} />;
return <DataView data={data} />;
```

### Manual Revalidation

```typescript
const { data, mutate } = useSWR('/api/data', fetcher);

const handleRefresh = () => {
  mutate(); // Revalidate
};
```

### Optimistic Updates

```typescript
const { data, mutate } = useSWR('/api/data', fetcher);

const handleUpdate = async (newData) => {
  // Optimistically update UI
  mutate({ ...data, ...newData }, false);
  
  // Update server
  await fetch('/api/data', { method: 'PUT', body: JSON.stringify(newData) });
  
  // Revalidate
  mutate();
};
```

### Conditional Fetching

```typescript
const { data } = useSWR(
  user ? '/api/user-data' : null, // Only fetch if user exists
  fetcher
);
```

---

## 🎯 When SWR Was Appropriate

SWR was a good choice when:
- ✅ Client-side data fetching was necessary
- ✅ Real-time updates were needed
- ✅ Complex cache invalidation was required
- ✅ Multiple components needed same data

---

## 🚫 Why We Migrated Away

### Reasons for Migration

1. **Performance:** Server Components eliminate network round-trips
2. **SEO:** Content in HTML improves search rankings
3. **Simplicity:** Less code, fewer moving parts
4. **Bundle Size:** Removed ~10KB of JavaScript
5. **Next.js Best Practices:** Aligns with Next.js 15 recommendations

### What We Kept

- ✅ API routes for external access (webhooks, mobile apps)
- ✅ API routes for CORS-enabled endpoints
- ✅ API routes for system routes (health checks)

### What We Replaced

- ❌ SWR for data fetching → Server Components
- ❌ API routes for internal mutations → Server Actions
- ❌ Client-side cache management → Server-side revalidation

---

## 📚 Additional Resources

- [SWR Documentation](https://swr.vercel.app/)
- [Next.js Server Components](https://nextjs.org/docs/app/building-your-application/rendering/server-components)
- [Next.js Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)

---

## 🔍 Migration Checklist

When migrating from SWR to Server Components:

- [ ] Identify data fetching patterns
- [ ] Create Server Components for pages
- [ ] Create Server Actions for mutations
- [ ] Pass initial data as props to client components
- [ ] Use `revalidatePath()` after mutations
- [ ] Remove SWR hooks
- [ ] Remove SWR providers
- [ ] Update error handling
- [ ] Update loading states
- [ ] Test all data flows

---

**Last Updated:** December 2025  
**Status:** Reference Only (No longer in use)

