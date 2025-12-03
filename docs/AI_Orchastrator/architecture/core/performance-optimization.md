# Performance Optimization - Core Architecture

## Overview

Comprehensive performance optimization strategies for React, Next.js, database queries, and asset loading. Includes real-world implementations from the CalcPro project with memoization, code splitting, caching, image optimization, and performance monitoring.

**Key Optimization Areas:**
1. **React Component Optimization:** Memoization, lazy loading, and code splitting
2. **Next.js Optimization:** SSG, ISR, image optimization, and package tree-shaking
3. **Database Optimization:** Indexes, selective queries, connection pooling
4. **Asset Optimization:** Image formats, compression, CDN caching
5. **Performance Monitoring:** Web Vitals, memory tracking, Redis health checks

---

## Table of Contents

1. [React Component Optimization](#react-component-optimization)
2. [Next.js Optimization](#nextjs-optimization)
3. [Database Optimization](#database-optimization)
4. [Asset & Image Optimization](#asset--image-optimization)
5. [Performance Monitoring](#performance-monitoring)
6. [Real Project Examples](#real-project-examples)
7. [Best Practices](#best-practices)

---

## React Component Optimization

### 1. Memoization

#### `React.memo` for Component Memoization

```tsx
import { memo } from 'react';

// Expensive component that re-renders only when props change
const ExpensiveUserCard = memo(function UserCard({ user }: { user: User }) {
  // Complex rendering logic...
  return (
    <div>
      <h2>{user.name}</h2>
      <p>{user.email}</p>
    </div>
  );
});

// Parent component - UserCard only re-renders when user changes
function UserList({ users }: { users: User[] }) {
  const [filter, setFilter] = useState('');

  return (
    <div>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} />
      {users.map(user => (
        <ExpensiveUserCard key={user.id} user={user} />
      ))}
    </div>
  );
}
```

#### `useMemo` for Expensive Calculations

```tsx
import { useMemo } from 'react';

function CalculatorResults({ inputs }: { inputs: MortgageInputs }) {
  // Memoize expensive calculation
  const result = useMemo(() => {
    // Only recalculates when inputs change
    return calculateMortgage(inputs);
  }, [inputs]);

  const formattedPayment = useMemo(() => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(result.monthlyPayment);
  }, [result.monthlyPayment]);

  return (
    <div>
      <h3>Monthly Payment: {formattedPayment}</h3>
      <p>Total Interest: ${result.totalInterest.toFixed(2)}</p>
    </div>
  );
}
```

#### `useCallback` for Stable Function References

```tsx
import { useCallback, memo } from 'react';

// Child component that receives callback
const OrderRow = memo(function OrderRow({ order, onDelete }: {
  order: Order;
  onDelete: (id: string) => void;
}) {
  return (
    <tr>
      <td>{order.id}</td>
      <td>{order.totalAmount}</td>
      <td>
        <button onClick={() => onDelete(order.id)}>Delete</button>
      </td>
    </tr>
  );
});

// Parent component
function OrderList({ orders }: { orders: Order[] }) {
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());

  // Memoize callback to prevent OrderRow re-renders
  const handleDelete = useCallback((id: string) => {
    setDeletedIds(prev => new Set(prev).add(id));
  }, []);

  const visibleOrders = orders.filter(order => !deletedIds.has(order.id));

  return (
    <table>
      <tbody>
        {visibleOrders.map(order => (
          <OrderRow key={order.id} order={order} onDelete={handleDelete} />
        ))}
      </tbody>
    </table>
  );
}
```

### 2. Code Splitting & Lazy Loading

#### Dynamic Imports with Next.js

```tsx
import dynamic from 'next/dynamic';

// Lazy load heavy component
const HeavyCalculatorChart = dynamic(
  () => import('@/features/calculator/components/CalculatorChart'),
  {
    loading: () => <div>Loading chart...</div>,
    ssr: false, // Disable SSR if component uses browser-only APIs
  }
);

function CalculatorPage() {
  const [showChart, setShowChart] = useState(false);

  return (
    <div>
      <button onClick={() => setShowChart(true)}>Show Chart</button>
      
      {/* Chart only loaded when needed */}
      {showChart && <HeavyCalculatorChart data={calculationData} />}
    </div>
  );
}
```

#### Lazy Load with React.lazy (Client-side only)

```tsx
import { lazy, Suspense } from 'react';

// Lazy load admin dashboard components
const AdminDashboard = lazy(() => import('@/features/admin/components/dashboard/dashboard-view'));
const CustomersList = lazy(() => import('@/features/admin/components/customers/customers-list'));

function AdminPage() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'customers'>('dashboard');

  return (
    <div>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="customers">Customers</TabsTrigger>
        </TabsList>
        
        <Suspense fallback={<div>Loading...</div>}>
          <TabsContent value="dashboard">
            <AdminDashboard />
          </TabsContent>
          <TabsContent value="customers">
            <CustomersList />
          </TabsContent>
        </Suspense>
      </Tabs>
    </div>
  );
}
```

### 3. Avoid Unnecessary Re-renders

```tsx
// ✅ GOOD: Primitive dependency
const handleClick = useCallback(() => {
  console.log('Clicked');
}, []); // Empty deps - stable reference

// ❌ BAD: Object dependency creates new reference every render
const handleClick = useCallback(() => {
  console.log('Clicked');
}, [{ userId: user.id }]); // New object every render!

// ✅ GOOD: Extract primitive
const userId = user.id;
const handleClick = useCallback(() => {
  console.log('User:', userId);
}, [userId]);
```

---

## Next.js Optimization

### 1. Static Site Generation (SSG)

```tsx
// Pre-render at build time
export default function FeaturesPage() {
  // Rendered once at build time
  return (
    <div>
      <h1>Features</h1>
      <FeatureList features={STATIC_FEATURES} />
    </div>
  );
}
```

### 2. Incremental Static Regeneration (ISR)

```tsx
// Revalidate every hour
export const revalidate = 3600;

export default async function PricingPage() {
  // Fetches fresh data every hour
  const tiers = await getPricingTiers();
  
  return (
    <div>
      <h1>Pricing</h1>
      {tiers.map(tier => <PricingCard key={tier.id} tier={tier} />)}
    </div>
  );
}
```

### 3. Package Import Optimization

**next.config.ts:**

```typescript
export default {
  experimental: {
    optimizePackageImports: [
      'lucide-react',        // Tree-shake icon library
      '@radix-ui/react-icons',
      'framer-motion',       // Reduce animation library size
      'recharts'             // Tree-shake chart library
    ],
  },
};
```

**Before optimization:**
- `lucide-react`: 2.5 MB (entire library)
- Bundle size: 450 KB

**After optimization:**
- `lucide-react`: 50 KB (only used icons)
- Bundle size: 320 KB (29% reduction)

### 4. Image Optimization

**next.config.ts:**

```typescript
export default {
  images: {
    formats: ['image/webp', 'image/avif'], // Modern formats
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60, // Cache optimized images for 60 seconds
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.r2.cloudflarestorage.com",
        pathname: "**",
      },
    ],
  },
};
```

**Usage:**

```tsx
import Image from 'next/image';

// ✅ GOOD: Next.js Image component with optimization
<Image
  src="/hero.jpg"
  width={800}
  height={600}
  alt="Hero"
  priority  // Load immediately for above-the-fold images
  placeholder="blur"
  blurDataURL="/hero-blur.jpg"
/>

// ❌ BAD: Regular img tag (no optimization)
<img src="/hero.jpg" alt="Hero" />
```

### 5. Turbopack for Development

```json
{
  "scripts": {
    "dev": "next dev --turbopack"
  }
}
```

**Performance Improvement:**
- **Cold start:** 5x faster
- **Hot reload:** 10x faster
- **File changes:** Instant updates

---

## Database Optimization

### 1. Indexes for Frequent Queries

**infrastructure/database/prisma/schema.prisma:**

```prisma
model User {
  id          String   @id @default(cuid())
  firebaseUid String   @unique
  email       String   @unique
  name        String
  role        String   @default("customer")
  createdAt   DateTime @default(now())
  
  // Indexes for common queries
  @@index([email])
  @@index([firebaseUid])
  @@index([role, createdAt])
  @@map("users")
}

model Order {
  id          String   @id @default(cuid())
  userId      String
  status      String
  createdAt   DateTime @default(now())
  
  // Indexes for filtering and sorting
  @@index([userId, createdAt])
  @@index([status])
  @@index([createdAt])
  @@map("orders")
}

model CalculatorUsage {
  id              String   @id @default(cuid())
  userId          String
  calculationType String
  createdAt       DateTime @default(now())
  
  // Composite index for usage limits
  @@index([userId, createdAt])
  @@index([userId, calculationType, createdAt])
  @@map("calculator_usage")
}
```

### 2. Select Only Needed Fields

```typescript
// ✅ GOOD: Select specific fields
const users = await prisma.user.findMany({
  select: {
    id: true,
    name: true,
    email: true,
  }
});
// Returns: { id, name, email }

// ❌ BAD: Fetch all fields (including large TEXT columns, relations, etc.)
const users = await prisma.user.findMany();
// Returns: All fields, even if not needed
```

### 3. Batch Queries with Promise.all

```typescript
// ✅ GOOD: Parallel queries
const [totalCustomers, totalOrders, revenue] = await Promise.all([
  prisma.user.count({ where: { role: 'customer' } }),
  prisma.order.count(),
  prisma.order.aggregate({
    _sum: { totalAmount: true },
    where: { status: 'completed' }
  })
]);

// ❌ BAD: Sequential queries (3x slower)
const totalCustomers = await prisma.user.count({ where: { role: 'customer' } });
const totalOrders = await prisma.order.count();
const revenue = await prisma.order.aggregate({
  _sum: { totalAmount: true },
  where: { status: 'completed' }
});
```

### 4. Connection Pooling

**shared/services/db/prisma.ts:**

```typescript
function getDatabaseUrlWithPooling(): string {
  const originalUrl = DATABASE_URL;
  
  if (!originalUrl) {
    throw new Error('DATABASE_URL is not defined');
  }

  // Add connection pooling parameters
  const url = new URL(originalUrl);
  
  // Set connection pool limits
  url.searchParams.set('connection_limit', '10');
  url.searchParams.set('pool_timeout', '10');
  url.searchParams.set('connect_timeout', '10');
  
  return url.toString();
}

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: getDatabaseUrlWithPooling(),
    },
  },
});
```

### 5. Avoid N+1 Queries

```typescript
// ❌ BAD: N+1 query problem
const users = await prisma.user.findMany();
for (const user of users) {
  const orders = await prisma.order.findMany({ where: { userId: user.id } });
  // 1 query for users + N queries for orders = N+1 queries
}

// ✅ GOOD: Single query with include
const usersWithOrders = await prisma.user.findMany({
  include: {
    orders: true
  }
});
// 1 query with JOIN
```

---

## Asset & Image Optimization

### 1. Image Compression & Modern Formats

Next.js automatically converts images to WebP/AVIF:

```tsx
<Image
  src="/hero.jpg"         // Input: JPEG (500 KB)
  width={800}
  height={600}
  alt="Hero"
/>
// Output: WebP (150 KB, 70% smaller) or AVIF (100 KB, 80% smaller)
```

### 2. Responsive Images

```tsx
<Image
  src="/banner.jpg"
  width={1200}
  height={600}
  alt="Banner"
  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 1200px"
/>
```

Generates:
- 640px for mobile
- 828px for tablet
- 1200px for desktop

### 3. Font Optimization

```typescript
// app/layout.tsx
import { Inter, Lora } from 'next/font/google';

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap", // Prevent FOIT (Flash of Invisible Text)
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  display: "swap",
});
```

### 4. Compression

**next.config.ts:**

```typescript
export default {
  compress: true, // Enable gzip compression
};
```

---

## Performance Monitoring

### 1. Web Vitals Tracking

**shared/components/analytics/web-vitals-reporter.tsx:**

```tsx
'use client';

import { useEffect } from 'react';

export function WebVitalsReporter() {
  useEffect(() => {
    // Dynamically import web-vitals library
    import('web-vitals').then(({ onCLS, onINP, onFCP, onLCP, onTTFB }) => {
      onCLS(console.log);  // Cumulative Layout Shift
      onINP(console.log);  // Interaction to Next Paint
      onFCP(console.log);  // First Contentful Paint
      onLCP(console.log);  // Largest Contentful Paint
      onTTFB(console.log); // Time to First Byte
    });
  }, []);

  return null;
}
```

**app/layout.tsx:**

```tsx
import { WebVitalsReporter } from '@/shared/components/analytics/web-vitals-reporter';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <WebVitalsReporter />
      </body>
    </html>
  );
}
```

### 2. Memory Monitoring

**shared/utils/system/app-initialization.ts:**

```typescript
function setupProcessMonitoring() {
  const monitoringInterval = setInterval(async () => {
    // Memory monitoring
    const memUsage = process.memoryUsage();
    const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
    const rssMB = Math.round(memUsage.rss / 1024 / 1024);

    // Alert on high memory usage (over 1GB heap or 2GB RSS)
    if (heapUsedMB > 1024 || rssMB > 2048) {
      systemLogger.memory('High memory usage detected', 'check', {
        heapUsedMB,
        heapTotalMB: Math.round(memUsage.heapTotal / 1024 / 1024),
        rssMB,
      });
    }

    // Redis health check
    const redisHealth = await getRedisHealth();
    if (redisHealth.pingTime > 100) {
      systemLogger.redis('warn', 'High Redis latency detected', 'latency-check', {
        pingTime: redisHealth.pingTime
      });
    }
  }, 60000); // Check every minute
}
```

### 3. Performance API

```typescript
// Measure operation performance
const startTime = performance.now();
await expensiveOperation();
const duration = performance.now() - startTime;

if (duration > 1000) {
  debugLog.warn('Slow operation detected', {
    operation: 'expensiveOperation',
    duration: `${duration.toFixed(2)}ms`
  });
}
```

---

## Real Project Examples

### 1. Calculator Service Optimization

```typescript
// Cache expensive calculations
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
    return JSON.parse(cached); // Cache hit - instant result
  }
  
  // Perform calculation
  const result = calculateFn();
  
  // Cache result
  await redis.setex(cacheKey, ttl, JSON.stringify(result));
  
  return result;
}
```

### 2. Admin Dashboard Data Fetching

```tsx
// Parallel data fetching for dashboard metrics
const fetchDashboardData = async () => {
  const [customers, analytics, orders, subscriptions] = await Promise.all([
    fetch('/api/users/customers-count').then(r => r.json()),
    fetch('/api/admin/analytics').then(r => r.json()),
    fetch('/api/customer/orders/total-revenue').then(r => r.json()),
    fetch('/api/admin/subscriptions/analytics').then(r => r.json()),
  ]);

  return { customers, analytics, orders, subscriptions };
};
```

---

## Best Practices

### 1. Measure Before Optimizing

```bash
# Build analysis
npm run build
# Check bundle sizes in .next/analyze/

# Lighthouse audit
npx lighthouse https://your-app.com --view

# Web Vitals
# Monitor in production via WebVitalsReporter
```

### 2. Lazy Load Heavy Components

```tsx
// ✅ GOOD: Lazy load charts/heavy UI
const HeavyChart = dynamic(() => import('./HeavyChart'), { ssr: false });

// ❌ BAD: Import everything upfront
import HeavyChart from './HeavyChart'; // Increases initial bundle
```

### 3. Use Server Components

```tsx
// ✅ GOOD: Server Component (default in Next.js 15)
export default async function Page() {
  const data = await fetchData(); // Runs on server
  return <div>{data}</div>;
}

// ❌ BAD: Client Component for static content
'use client';
export default function Page() {
  const [data, setData] = useState(null);
  useEffect(() => { fetchData().then(setData); }, []);
  return <div>{data}</div>;
}
```

### 4. Add Database Indexes

```prisma
// ✅ GOOD: Indexed frequently queried fields
@@index([userId, createdAt])
@@index([email])

// ❌ BAD: No indexes on filtered/sorted fields
```

### 5. Cache Aggressively

```typescript
// Static content - long TTL
response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');

// Dynamic content - short TTL
response.headers.set('Cache-Control', 'public, max-age=60, s-maxage=60');
```

---

## Related Documentation

- [Caching Strategies](./caching-strategies.md)
- [Database Patterns](./database-patterns.md)
- [Deployment Strategy](./deployment-strategy.md)
- [Logging & Monitoring](./logging-monitoring.md)

---

*Last Updated: December 2025*
