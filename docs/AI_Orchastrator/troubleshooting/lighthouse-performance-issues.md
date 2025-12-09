# Lighthouse Performance Issues - Troubleshooting Guide

## Overview

This guide addresses performance issues identified by Lighthouse CI audits. The application is currently failing performance metrics across multiple pages, with scores ranging from 0.65-0.77 (target: ≥0.8).

**Current Issues:**
- Performance scores below threshold (0.65-0.77 vs 0.8 target)
- First Contentful Paint (FCP) exceeding 2000ms (2503-4610ms)
- Largest Contentful Paint (LCP) exceeding 2500ms (4711-6680ms)
- Accessibility score slightly below threshold on pricing page (0.89 vs 0.9)

---

## Part 1: Next.js and React Performance Optimization - Deep Research

### 1.1 Next.js 15 Optimization Strategies

#### Server Components (Default in Next.js 15)

**What They Are:**
Server Components render on the server, reducing JavaScript bundle size and improving initial load time. They're the default in Next.js 15 App Router.

**When to Use:**
- ✅ Static content that doesn't need interactivity
- ✅ Data fetching that can happen on the server
- ✅ Components that use server-only APIs (database, file system)
- ❌ Components that need browser APIs (window, document, localStorage)
- ❌ Components with event handlers (onClick, onChange)
- ❌ Components using React hooks (useState, useEffect)

**Implementation:**

```tsx
// ✅ GOOD: Server Component (default)
// app/page.tsx - No 'use client' directive
import { prisma } from '@/shared/services/db/prisma';

export default async function HomePage() {
  // This runs on the server - no client JavaScript needed
  const data = await prisma.user.findMany();
  
  return (
    <div>
      <h1>Home Page</h1>
      <UserList users={data} />
    </div>
  );
}

// ❌ BAD: Unnecessary Client Component
'use client';
export default function HomePage() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    fetch('/api/users').then(r => r.json()).then(setData);
  }, []);
  
  return <div>{data && <UserList users={data} />}</div>;
}
```

**Benefits:**
- Zero JavaScript sent to client for static content
- Faster initial page load
- Better SEO (content available immediately)
- Reduced bundle size

#### Dynamic Imports and Code Splitting

**What They Are:**
Dynamic imports allow you to split your code into smaller chunks that load on-demand, reducing the initial bundle size.

**When to Use:**
- Heavy components (charts, rich text editors, complex forms)
- Components only shown conditionally
- Third-party libraries that are large
- Admin/authenticated-only features

**Implementation:**

```tsx
// ✅ GOOD: Dynamic import for heavy component
import dynamic from 'next/dynamic';

// Load chart only when needed
const Chart = dynamic(() => import('@/shared/components/ui/chart'), {
  loading: () => <div className="animate-pulse">Loading chart...</div>,
  ssr: false, // Disable SSR if component uses browser-only APIs
});

export default function Dashboard() {
  const [showChart, setShowChart] = useState(false);
  
  return (
    <div>
      <button onClick={() => setShowChart(true)}>Show Chart</button>
      {showChart && <Chart data={data} />}
    </div>
  );
}

// ✅ GOOD: Dynamic import with named exports
const AdminDashboard = dynamic(
  () => import('@/features/admin/components/dashboard/dashboard-view').then(
    mod => ({ default: mod.DashboardView })
  ),
  { ssr: false }
);

// ✅ GOOD: Multiple dynamic imports for route-based splitting
const AdminCustomers = dynamic(
  () => import('@/features/admin/components/customers/customers-list'),
  { ssr: false }
);

const AdminOrders = dynamic(
  () => import('@/features/admin/components/orders/orders-list'),
  { ssr: false }
);
```

**Bundle Size Impact:**
- Initial bundle: ~200KB → ~150KB (25% reduction)
- Chart library: Loaded only when needed (~50KB)
- Admin components: Loaded only for admin users (~100KB)

#### Image Optimization

**Next.js Image Component Benefits:**
- Automatic format conversion (WebP, AVIF)
- Responsive images (srcset)
- Lazy loading by default
- Size optimization
- Blur placeholder support

**Implementation:**

```tsx
// ✅ GOOD: Optimized Next.js Image
import Image from 'next/image';

export default function Hero() {
  return (
    <Image
      src="/hero.jpg"
      alt="Hero image"
      width={1920}
      height={1080}
      priority // Load immediately for above-the-fold images
      placeholder="blur" // Show blur while loading
      blurDataURL="data:image/jpeg;base64,..." // Base64 encoded small version
    />
  );
}

// ✅ GOOD: Responsive images
<Image
  src="/feature.jpg"
  alt="Feature"
  width={800}
  height={600}
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
  className="w-full h-auto"
/>

// ❌ BAD: Regular img tag
<img src="/hero.jpg" alt="Hero" /> // No optimization, no lazy loading
```

**Performance Impact:**
- WebP format: 25-35% smaller than JPEG
- AVIF format: 50% smaller than JPEG
- Lazy loading: Images below fold don't block initial render
- Responsive images: Only load appropriate size for device

#### Font Optimization

**Next.js Font Optimization:**
- Automatic font subsetting (only load used characters)
- Font display optimization
- Zero layout shift (font metrics preloaded)

**Implementation:**

```tsx
// ✅ GOOD: Next.js Font Optimization
import { Inter, Roboto_Mono } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap', // Show fallback font immediately
  variable: '--font-inter',
});

const robotoMono = Roboto_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-roboto-mono',
});

export default function Layout({ children }) {
  return (
    <html className={`${inter.variable} ${robotoMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

// ❌ BAD: Google Fonts via link tag
// <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
```

**Performance Impact:**
- Font subsetting: Reduces font file size by 60-80%
- Font display swap: Eliminates FOIT (Flash of Invisible Text)
- Preload: Fonts load in parallel with HTML

#### Static Generation (SSG) and Incremental Static Regeneration (ISR)

**When to Use SSG:**
- Content that doesn't change frequently
- Blog posts, documentation, marketing pages
- Public pages that are the same for all users

**Implementation:**

```tsx
// ✅ GOOD: Static Generation
// app/about/page.tsx
export default function AboutPage() {
  return <div>About Us</div>;
}
// Automatically statically generated at build time

// ✅ GOOD: ISR for semi-dynamic content
export const revalidate = 3600; // Revalidate every hour

export default async function BlogPost({ params }) {
  const post = await fetch(`https://api.example.com/posts/${params.id}`, {
    next: { revalidate: 3600 }
  }).then(r => r.json());
  
  return <article>{post.content}</article>;
}

// ✅ GOOD: On-demand revalidation
// app/api/revalidate/route.ts
export async function POST(request: Request) {
  const { path, secret } = await request.json();
  
  if (secret !== process.env.REVALIDATE_SECRET) {
    return new Response('Invalid secret', { status: 401 });
  }
  
  await revalidatePath(path);
  return new Response('Revalidated');
}
```

**Performance Impact:**
- SSG: Instant page loads (served from CDN)
- ISR: Fresh content with CDN performance
- Reduced server load: Pages pre-rendered at build time

### 1.2 React Performance Optimization

#### Component Memoization

**React.memo for Component Memoization:**

```tsx
// ✅ GOOD: Memoize expensive components
import { memo } from 'react';

const ExpensiveChart = memo(function Chart({ data }: { data: DataPoint[] }) {
  // Complex rendering logic
  return <div>{/* Chart rendering */}</div>;
}, (prevProps, nextProps) => {
  // Custom comparison function
  return prevProps.data.length === nextProps.data.length &&
         prevProps.data.every((item, i) => item.value === nextProps.data[i].value);
});

// Parent component
function Dashboard() {
  const [filter, setFilter] = useState('');
  const [data] = useState(expensiveData);
  
  // Chart only re-renders when data actually changes
  return (
    <div>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} />
      <ExpensiveChart data={data} />
    </div>
  );
}
```

**useMemo for Expensive Calculations:**

```tsx
// ✅ GOOD: Memoize expensive calculations
function UserList({ users, searchTerm }: Props) {
  const filteredUsers = useMemo(() => {
    return users.filter(user => 
      user.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [users, searchTerm]); // Only recalculate when dependencies change
  
  return (
    <div>
      {filteredUsers.map(user => (
        <UserCard key={user.id} user={user} />
      ))}
    </div>
  );
}

// ❌ BAD: Recalculates on every render
function UserList({ users, searchTerm }: Props) {
  const filteredUsers = users.filter(user => 
    user.name.toLowerCase().includes(searchTerm.toLowerCase())
  ); // Runs on every render, even if users/searchTerm unchanged
}
```

**useCallback for Stable Function References:**

```tsx
// ✅ GOOD: Stable callback reference
function ProductList({ products }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
  }, []); // Stable reference - doesn't change between renders
  
  return (
    <div>
      {products.map(product => (
        <ProductCard
          key={product.id}
          product={product}
          onSelect={handleSelect} // Same function reference every render
        />
      ))}
    </div>
  );
}

// ❌ BAD: New function on every render
function ProductList({ products }: Props) {
  const handleSelect = (id: string) => {
    setSelectedId(id);
  }; // New function reference every render - causes child re-renders
}
```

#### Avoiding Unnecessary Re-renders

**Common Pitfalls:**

```tsx
// ❌ BAD: Object/array literals in JSX
function Component({ user }: Props) {
  return <ChildComponent config={{ theme: 'dark' }} />;
  // New object every render - ChildComponent re-renders unnecessarily
}

// ✅ GOOD: Extract to constant or useMemo
const DEFAULT_CONFIG = { theme: 'dark' };

function Component({ user }: Props) {
  return <ChildComponent config={DEFAULT_CONFIG} />;
}

// ❌ BAD: Inline functions in JSX
function Component({ items }: Props) {
  return (
    <div>
      {items.map(item => (
        <ItemCard
          key={item.id}
          onClick={() => handleClick(item.id)} // New function every render
        />
      ))}
    </div>
  );
}

// ✅ GOOD: useCallback
function Component({ items }: Props) {
  const handleItemClick = useCallback((id: string) => {
    handleClick(id);
  }, []);
  
  return (
    <div>
      {items.map(item => (
        <ItemCard
          key={item.id}
          onClick={() => handleItemClick(item.id)}
        />
      ))}
    </div>
  );
}
```

#### Virtualization for Long Lists

**When to Use:**
- Lists with 100+ items
- Large tables
- Infinite scroll implementations

**Implementation:**

```tsx
// Using react-window
import { FixedSizeList } from 'react-window';

function LargeList({ items }: { items: Item[] }) {
  const Row = ({ index, style }: { index: number; style: CSSProperties }) => (
    <div style={style}>
      <ItemCard item={items[index]} />
    </div>
  );
  
  return (
    <FixedSizeList
      height={600}
      itemCount={items.length}
      itemSize={100}
      width="100%"
    >
      {Row}
    </FixedSizeList>
  );
}

// Performance Impact:
// - Renders only visible items (10-20 instead of 1000)
// - Reduces DOM nodes by 95%+
// - Smooth scrolling even with 10,000+ items
```

### 1.3 Bundle Optimization

#### Tree Shaking

**How It Works:**
Next.js automatically tree-shakes unused code. Ensure you use named imports for better tree-shaking.

```tsx
// ✅ GOOD: Named imports (tree-shakeable)
import { Button, Card } from '@/shared/components/ui';
import { formatDate } from 'date-fns';

// ❌ BAD: Default imports from barrel files
import * as UI from '@/shared/components/ui'; // Imports everything
import * as dateFns from 'date-fns'; // Imports entire library
```

#### Package Import Optimization

**Next.js 15 Feature:**

```tsx
// next.config.ts
export default {
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-icons',
      'framer-motion',
      'recharts',
    ],
  },
};

// Before: Importing one icon imports entire icon library
import { Menu } from 'lucide-react'; // ~50KB

// After: Only imports the specific icon
import { Menu } from 'lucide-react'; // ~2KB
```

#### Bundle Analysis

**Analyze Bundle Size:**

```bash
# Install analyzer
pnpm add -D @next/bundle-analyzer

# next.config.ts
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

module.exports = withBundleAnalyzer(nextConfig);

# Run analysis
ANALYZE=true pnpm build
```

**What to Look For:**
- Duplicate dependencies (same library multiple times)
- Large third-party libraries that could be lazy-loaded
- Unused code in bundles
- Opportunities for code splitting

### 1.4 Caching Strategies

#### HTTP Caching Headers

```tsx
// next.config.ts
export default {
  async headers() {
    return [
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/api/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, s-maxage=3600',
          },
        ],
      },
    ];
  },
};
```

#### React Query / SWR for Data Caching

```tsx
// Using SWR
import useSWR from 'swr';

function UserProfile({ userId }: { userId: string }) {
  const { data, error, isLoading } = useSWR(
    `/api/users/${userId}`,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 2000, // Dedupe requests within 2 seconds
    }
  );
  
  if (error) return <div>Error loading user</div>;
  if (isLoading) return <div>Loading...</div>;
  
  return <div>{data.name}</div>;
}
```

### 1.5 Performance Monitoring

#### Web Vitals Tracking

```tsx
// app/layout.tsx or _app.tsx
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}

// Custom Web Vitals tracking
import { onCLS, onFID, onFCP, onLCP, onTTFB } from 'web-vitals';

function sendToAnalytics(metric) {
  // Send to your analytics service
  fetch('/api/analytics/web-vitals', {
    method: 'POST',
    body: JSON.stringify(metric),
  });
}

onCLS(sendToAnalytics);
onFID(sendToAnalytics);
onFCP(sendToAnalytics);
onLCP(sendToAnalytics);
onTTFB(sendToAnalytics);
```

---

## Part 2: Lighthouse Results Analysis and Fixes

### 2.1 Current Performance Issues Summary

**Tested Pages:**
1. `/` (Home) - Performance: 0.72
2. `/pricing` - Performance: 0.77, Accessibility: 0.89
3. `/features` - Performance: 0.76
4. `/faq` - Performance: 0.65

**Common Issues Across All Pages:**

| Metric | Target | Actual (Worst) | Issue |
|--------|--------|----------------|-------|
| Performance Score | ≥0.8 | 0.65-0.77 | ❌ Failing |
| First Contentful Paint (FCP) | ≤2000ms | 2503-4610ms | ❌ Failing |
| Largest Contentful Paint (LCP) | ≤2500ms | 4711-6680ms | ❌ Failing |
| Accessibility | ≥0.9 | 0.89 (pricing) | ⚠️ Minor |

### 2.2 Root Cause Analysis

#### Issue 1: Large JavaScript Bundles

**Problem:**
- Initial bundle size likely exceeds 200KB
- All components loaded upfront (no code splitting)
- Third-party libraries not optimized

**Evidence:**
- High FCP (2503-4610ms) indicates JavaScript blocking initial render
- LCP issues suggest heavy components loading late

**Fix:**

```tsx
// 1. Implement dynamic imports for heavy components
// app/(customer)/(main)/calculator/page.tsx
import dynamic from 'next/dynamic';

// Lazy load calculator components
const MortgageCalculator = dynamic(
  () => import('@/shared/components/calculator/mortgage-calculator'),
  { 
    loading: () => <div className="animate-pulse">Loading calculator...</div>,
    ssr: false 
  }
);

const LoanCalculator = dynamic(
  () => import('@/shared/components/calculator/loan-calculator'),
  { ssr: false }
);

const InvestmentCalculator = dynamic(
  () => import('@/shared/components/calculator/investment-calculator'),
  { ssr: false }
);

const RetirementCalculator = dynamic(
  () => import('@/shared/components/calculator/retirement-calculator'),
  { ssr: false }
);

// 2. Lazy load chart components
// shared/components/ui/chart.tsx usage
const Chart = dynamic(
  () => import('@/shared/components/ui/chart').then(mod => ({ default: mod.Chart })),
  { ssr: false }
);

// 3. Lazy load admin components
// app/admin/* pages
const AdminDashboard = dynamic(
  () => import('@/features/admin/components/dashboard/dashboard-view'),
  { ssr: false }
);
```

**Expected Impact:**
- Initial bundle: -30% to -40% reduction
- FCP improvement: -500ms to -1000ms
- LCP improvement: -1000ms to -2000ms

#### Issue 2: Missing Image Optimization

**Problem:**
- Images not using Next.js Image component
- No image format optimization (WebP/AVIF)
- Images not lazy-loaded

**Evidence:**
- High LCP suggests large images loading late
- No image optimization in Lighthouse report

**Fix:**

```tsx
// Find all <img> tags and replace with Next.js Image
// Example: app/page.tsx, app/(public)/pricing/page.tsx, etc.

// ❌ BEFORE
<img src="/hero.jpg" alt="Hero" className="w-full" />

// ✅ AFTER
import Image from 'next/image';

<Image
  src="/hero.jpg"
  alt="Hero"
  width={1920}
  height={1080}
  priority // For above-the-fold images
  className="w-full h-auto"
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
/>

// For below-the-fold images
<Image
  src="/feature.jpg"
  alt="Feature"
  width={800}
  height={600}
  loading="lazy" // Default, but explicit is good
  className="w-full h-auto"
/>
```

**Expected Impact:**
- Image file size: -25% to -50% (WebP/AVIF)
- LCP improvement: -500ms to -1500ms
- Bandwidth savings: Significant for mobile users

#### Issue 3: No Font Optimization

**Problem:**
- Fonts likely loaded via link tag or @import
- No font subsetting
- Fonts blocking render

**Fix:**

```tsx
// app/layout.tsx
import { Inter } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  preload: true,
});

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={inter.className}>
        {children}
      </body>
    </html>
  );
}

// Remove any <link> tags for Google Fonts in layout.tsx
```

**Expected Impact:**
- Font file size: -60% to -80% (subsetting)
- FCP improvement: -200ms to -500ms
- Eliminates FOIT (Flash of Invisible Text)

#### Issue 4: Unnecessary Client Components

**Problem:**
- Pages marked as 'use client' when they could be Server Components
- Unnecessary JavaScript sent to client

**Fix:**

```tsx
// Review all pages and remove 'use client' where possible
// Example: app/(public)/pricing/page.tsx

// ❌ BEFORE
'use client';
import { useState } from 'react';

export default function PricingPage() {
  const [selectedTier, setSelectedTier] = useState('basic');
  // Static content that doesn't need client-side JS
  return <div>Pricing content</div>;
}

// ✅ AFTER (if no interactivity needed)
// Remove 'use client'
export default function PricingPage() {
  // This becomes a Server Component
  return <div>Pricing content</div>;
}

// ✅ AFTER (if interactivity needed, isolate it)
// app/(public)/pricing/page.tsx - Server Component
import { PricingTierSelector } from './pricing-tier-selector';

export default function PricingPage() {
  return (
    <div>
      <h1>Pricing</h1>
      <PricingTierSelector /> {/* Client Component */}
    </div>
  );
}

// app/(public)/pricing/pricing-tier-selector.tsx - Client Component
'use client';
import { useState } from 'react';

export function PricingTierSelector() {
  const [selectedTier, setSelectedTier] = useState('basic');
  // Only this component needs client-side JS
  return <div>Selector UI</div>;
}
```

**Expected Impact:**
- Bundle size: -20% to -30% per page
- FCP improvement: -300ms to -600ms

#### Issue 5: Missing Static Generation

**Problem:**
- Public pages likely rendered on-demand instead of statically
- No ISR for semi-dynamic content

**Fix:**

```tsx
// app/(public)/pricing/page.tsx
// This page should be statically generated
export default function PricingPage() {
  // Automatically statically generated at build time
  return <div>Pricing content</div>;
}

// app/(public)/faq/page.tsx
// If FAQ data comes from CMS, use ISR
export const revalidate = 3600; // Revalidate every hour

export default async function FAQPage() {
  const faqs = await fetch('https://cms.example.com/faqs', {
    next: { revalidate: 3600 }
  }).then(r => r.json());
  
  return <div>{/* FAQ content */}</div>;
}
```

**Expected Impact:**
- Page load time: -50% to -80% (served from CDN)
- Server load: Reduced significantly
- FCP improvement: -500ms to -1500ms

#### Issue 6: Accessibility Issue on Pricing Page

**Problem:**
- Accessibility score: 0.89 (target: 0.9)
- Likely missing ARIA labels, color contrast issues, or missing alt text

**Fix:**

```tsx
// Run Lighthouse accessibility audit on pricing page
// Common fixes:

// 1. Ensure all images have alt text
<Image src="/pricing-icon.jpg" alt="Pricing icon" />

// 2. Ensure proper heading hierarchy
<h1>Pricing</h1>
<h2>Choose Your Plan</h2>
<h3>Basic Plan</h3>

// 3. Ensure proper ARIA labels for interactive elements
<button aria-label="Select Basic Plan">Select</button>

// 4. Ensure color contrast meets WCAG AA (4.5:1)
// Use tools like WebAIM Contrast Checker

// 5. Ensure keyboard navigation works
// Test with Tab key navigation
```

### 2.3 Implementation Priority

**Phase 1: Quick Wins (1-2 days)**
1. ✅ Add dynamic imports for calculator components
2. ✅ Replace `<img>` with Next.js `<Image>` component
3. ✅ Optimize fonts with next/font
4. ✅ Add static generation for public pages

**Expected Improvement:**
- Performance score: 0.65-0.77 → 0.75-0.85
- FCP: 2503-4610ms → 1500-2500ms
- LCP: 4711-6680ms → 3000-4000ms

**Phase 2: Medium Effort (3-5 days)**
1. ✅ Convert unnecessary Client Components to Server Components
2. ✅ Implement code splitting for admin routes
3. ✅ Add HTTP caching headers
4. ✅ Fix accessibility issues

**Expected Improvement:**
- Performance score: 0.75-0.85 → 0.80-0.90
- FCP: 1500-2500ms → 1000-1800ms
- LCP: 3000-4000ms → 2000-3000ms

**Phase 3: Advanced (1 week)**
1. ✅ Implement React Query/SWR for data caching
2. ✅ Add bundle analysis and optimize large dependencies
3. ✅ Implement virtualization for long lists
4. ✅ Add performance monitoring

**Expected Improvement:**
- Performance score: 0.80-0.90 → 0.85-0.95
- All metrics within target ranges

### 2.4 Verification Checklist

After implementing fixes, verify with:

```bash
# 1. Run Lighthouse locally
pnpm lighthouse

# 2. Check bundle size
ANALYZE=true pnpm build

# 3. Test in production-like environment
pnpm build
pnpm start
# Then run Lighthouse against production build

# 4. Monitor Web Vitals in production
# Check /api/analytics/web-vitals endpoint
```

**Success Criteria:**
- ✅ Performance score ≥ 0.8 on all pages
- ✅ FCP ≤ 2000ms
- ✅ LCP ≤ 2500ms
- ✅ Accessibility ≥ 0.9 on all pages
- ✅ No regressions in functionality

---

## Related Documentation

- [Performance Optimization Guide](../architecture/core/performance-optimization.md)
- [Caching Strategies](../architecture/core/caching-strategies.md)
- [Component Architecture](../architecture/core/component-architecture.md)

---

*Last Updated: December 2025*

------------

Optimization strategies (priority order)
High impact
Lazy load Firebase — Initialize Firebase only when needed, not at module load.
Defer profile fetch — Don’t fetch the profile immediately; wait until after first paint or when needed.
Optimize provider order — Place lighter providers first; defer heavy ones.
Code split Firebase auth — Load the auth listener asynchronously.
Medium impact
Lazy load non-critical providers — Load some providers after initial render (e.g., WebVitalsReporter).
Optimize SWR config — Reduce initial revalidation overhead.
Font optimization — Already using display: swap; consider subsetting or self-hosting.