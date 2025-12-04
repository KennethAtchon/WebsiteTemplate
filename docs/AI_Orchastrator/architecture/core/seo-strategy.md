# SEO Strategy & Implementation

Comprehensive guide to SEO implementation in Next.js applications, covering metadata generation, structured data, sitemaps, robots.txt, and best practices for search engine optimization.

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Metadata Generation](#metadata-generation)
4. [Structured Data (Schema.org)](#structured-data-schemaorg)
5. [Sitemap & Robots](#sitemap--robots)
6. [Web App Manifest](#web-app-manifest)
7. [Implementation Patterns](#implementation-patterns)
8. [Best Practices](#best-practices)
9. [Testing & Validation](#testing--validation)
10. [Common Patterns](#common-patterns)

---

## Overview

### Purpose

This document describes the SEO implementation strategy for Next.js applications, providing reusable patterns for:

- **Metadata Generation**: Dynamic SEO metadata for pages
- **Structured Data**: Schema.org JSON-LD markup
- **Sitemap Management**: Dynamic sitemap generation
- **Robots Configuration**: Search engine crawling rules
- **Social Media Optimization**: OpenGraph and Twitter Cards

### Key Principles

1. **Server-Side Rendering**: All SEO metadata is generated server-side
2. **Type Safety**: Full TypeScript support for metadata and schemas
3. **Reusability**: Generic functions that work across different page types
4. **Standards Compliance**: Follows Next.js Metadata API and Schema.org standards
5. **Performance**: Minimal runtime overhead with static generation where possible

---

## Architecture

### File Structure

```
project/
├── shared/
│   ├── services/
│   │   └── seo/
│   │       ├── metadata.ts          # Metadata generation functions
│   │       └── structured-data.ts   # Schema.org schema generators
│   └── components/
│       ├── marketing/
│       │   └── structured-data.tsx  # JSON-LD rendering components
│       └── navigation/
│           └── breadcrumb.tsx       # Breadcrumb with structured data
└── app/
    ├── sitemap.ts                   # Dynamic sitemap generation
    ├── robots.ts                    # Robots.txt configuration
    └── manifest.ts                  # Web app manifest
```

### Component Hierarchy

```
RootLayout
├── StructuredDataStatic (Organization + Website schemas)
└── Page Components
    ├── Metadata (via generateMetadata functions)
    └── StructuredDataStatic (page-specific schemas)
```

---

## Metadata Generation

### Core Function: `generateMetadata()`

The foundation function that generates comprehensive Next.js Metadata objects.

**Location**: `project/shared/services/seo/metadata.ts`

**Interface**:

```typescript
interface SEOConfig {
  title: string;
  description: string;
  keywords?: string[];
  canonical?: string;
  image?: string;
  noIndex?: boolean;
  noFollow?: boolean;
}
```

**Features**:

- Automatic title formatting with site name
- OpenGraph tags for social sharing
- Twitter Card support
- Canonical URL management
- Robots meta tags (index/follow control)
- Google-specific bot directives

**Example Usage**:

```typescript
import { generateMetadata } from '@/shared/services/seo/metadata';

export const metadata = generateMetadata({
  title: 'About Us',
  description: 'Learn about our company and mission.',
  keywords: ['company', 'about', 'team'],
  canonical: 'https://example.com/about',
  image: '/images/about-og.jpg',
});
```

### Specialized Functions

#### `generateBusinessMetadata()`

Optimized for business/company pages with additional business keywords.

```typescript
export const metadata = generateBusinessMetadata({
  title: 'About CalcPro',
  description: 'Professional calculator suite...',
  canonical: 'https://example.com/about',
});
```

#### `generateProductMetadata()`

For product pages with pricing and product-specific keywords.

```typescript
export const metadata = generateProductMetadata(
  'Mortgage Calculator',
  'Calculate mortgage payments with precision.',
  29.99, // Optional price
  {
    canonical: 'https://example.com/products/mortgage',
    image: '/images/mortgage-calculator.jpg',
  }
);
```

#### `generatePageMetadata()`

Simplified function for general pages.

```typescript
export const metadata = generatePageMetadata(
  'Contact Us',
  'Get in touch with our team.',
  {
    canonical: 'https://example.com/contact',
  }
);
```

### Default Configuration

The metadata service uses default configuration from environment variables:

```typescript
const DEFAULT_CONFIG = {
  siteName: BUSINESS_NAME || 'CalcPro',
  baseUrl: BASE_URL || process.env.NEXT_PUBLIC_BASE_URL,
  defaultImage: '/images/og-default.jpg',
  twitterHandle: '@calcpro',
  defaultKeywords: [
    'financial calculator',
    'mortgage calculator',
    // ... more defaults
  ],
};
```

**Environment Variables**:

- `NEXT_PUBLIC_BASE_URL`: Base URL for canonical links
- `NEXT_PUBLIC_BUSINESS_NAME`: Site name
- `NEXT_PUBLIC_BUSINESS_DESCRIPTION`: Default description

---

## Structured Data (Schema.org)

### Overview

Structured data helps search engines understand your content and enables rich snippets in search results.

**Location**: `project/shared/services/seo/structured-data.ts`

### Schema Types

#### 1. Organization Schema

For company/business information.

```typescript
import { generateOrganizationSchema, DEFAULT_BUSINESS_INFO } from '@/shared/services/seo/structured-data';

const organizationSchema = generateOrganizationSchema({
  name: 'CalcPro',
  description: 'Professional calculator suite',
  url: 'https://example.com',
  telephone: '+1-555-0123',
  email: 'support@example.com',
  address: {
    streetAddress: '123 Main St',
    addressLocality: 'City',
    addressRegion: 'State',
    postalCode: '12345',
    addressCountry: 'US',
  },
  openingHours: ['Monday 9:00-17:00', 'Tuesday 9:00-17:00'],
  priceRange: '$$',
});
```

#### 2. Website Schema

For website-level information with search action.

```typescript
const websiteSchema = generateWebsiteSchema(
  'https://example.com',
  'CalcPro',
  'Professional calculator suite'
);
```

#### 3. Product Schema

For product pages.

```typescript
const productSchema = generateProductSchema(
  {
    name: 'Mortgage Calculator',
    description: 'Calculate mortgage payments',
    price: 29.99,
    currency: 'USD',
    category: 'Financial Tools',
    availability: 'InStock',
  },
  'https://example.com',
  'CalcPro'
);
```

#### 4. Service Schema

For service pages.

```typescript
const serviceSchema = generateServiceSchema(
  {
    name: 'Financial Consulting',
    description: 'Professional financial advice',
    category: 'Consulting',
    price: 100,
    currency: 'USD',
  },
  'https://example.com',
  'CalcPro'
);
```

#### 5. FAQ Schema

For FAQ pages (enables FAQ rich snippets).

```typescript
const faqSchema = generateFAQSchema([
  {
    question: 'How does the calculator work?',
    answer: 'The calculator uses industry-standard formulas...',
  },
  // ... more FAQs
]);
```

#### 6. Breadcrumb Schema

Automatically generated by the Breadcrumb component.

```typescript
const breadcrumbSchema = generateBreadcrumbSchema([
  { name: 'Home', url: 'https://example.com' },
  { name: 'Products', url: 'https://example.com/products' },
  { name: 'Mortgage Calculator', url: 'https://example.com/products/mortgage' },
]);
```

### Rendering Structured Data

#### Server-Side Rendering (Recommended)

Use `StructuredDataStatic` for server-side rendering:

```typescript
import { StructuredDataStatic } from '@/shared/components/marketing/structured-data';

export default function Page() {
  return (
    <>
      <StructuredDataStatic
        data={[organizationSchema, websiteSchema]}
        id="global"
      />
      {/* Page content */}
    </>
  );
}
```

#### Client-Side Rendering

Use `StructuredData` for dynamic client-side updates:

```typescript
'use client';

import StructuredData from '@/shared/components/marketing/structured-data';

export default function DynamicPage() {
  const schema = generateProductSchema(/* ... */);
  
  return (
    <>
      <StructuredData data={schema} id="product" />
      {/* Page content */}
    </>
  );
}
```

### Root Layout Implementation

The root layout includes global schemas:

```typescript
import { StructuredDataStatic } from "@/shared/components/marketing/structured-data";
import {
  generateOrganizationSchema,
  generateWebsiteSchema,
  DEFAULT_BUSINESS_INFO,
} from "@/shared/services/seo/structured-data";

const organizationSchema = generateOrganizationSchema(DEFAULT_BUSINESS_INFO);
const websiteSchema = generateWebsiteSchema(
  DEFAULT_BUSINESS_INFO.url,
  DEFAULT_BUSINESS_INFO.name
);

export default function RootLayout({ children }) {
  return (
    <html>
      <head>
        <StructuredDataStatic
          data={[organizationSchema, websiteSchema]}
          id="global"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

---

## Sitemap & Robots

### Sitemap Generation

**Location**: `project/app/sitemap.ts`

Dynamic sitemap generation with Next.js MetadataRoute API.

**Features**:

- Static page inclusion
- Dynamic content support (when needed)
- Priority and change frequency configuration
- Last modified dates

**Example**:

```typescript
import { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || '[BASE_URL]';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    // ... more routes
  ];

  return routes;
}
```

**Priority Guidelines**:

- `1.0`: Homepage
- `0.8`: Important pages (About, Features)
- `0.6`: Secondary pages (FAQ, Contact)
- `0.4`: Transactional pages (Checkout)
- `0.3`: Auth pages (Sign In, Sign Up)
- `0.2`: Legal pages (Privacy, Terms)

**Change Frequency**:

- `daily`: Homepage, dynamic content
- `monthly`: Static content pages
- `yearly`: Legal pages, rarely updated content

### Robots.txt Configuration

**Location**: `project/app/robots.ts`

Controls search engine crawling behavior.

**Example**:

```typescript
import { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || '[BASE_URL]';

const COMMON_DISALLOW_PATHS = [
  '/admin/',
  '/api/',
  '/account/',
  '/payment/',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          ...COMMON_DISALLOW_PATHS,
          '/_next/',
          '/private/',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: COMMON_DISALLOW_PATHS,
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
```

**Best Practices**:

- Disallow admin, API, and private routes
- Allow public pages
- Reference sitemap location
- Set host for canonical URLs

---

## Web App Manifest

**Location**: `project/app/manifest.ts`

PWA manifest for installable web apps.

**Example**:

```typescript
import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CalcPro - Professional Services",
    short_name: "CalcPro",
    description: "Professional calculator suite",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0d9488",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.png",
        sizes: "102x109",
        type: "image/png",
      },
    ],
  };
}
```

---

## Implementation Patterns

### Pattern 1: Standard Page

```typescript
import { Metadata } from "next";
import { generateBusinessMetadata } from '@/shared/services/seo/metadata';

export const metadata: Metadata = generateBusinessMetadata({
  title: 'Page Title',
  description: 'Page description for SEO.',
  canonical: `${process.env.NEXT_PUBLIC_BASE_URL}/page-path`,
});

export default function Page() {
  return <div>Page content</div>;
}
```

### Pattern 2: Product Page

```typescript
import { Metadata } from "next";
import { generateProductMetadata } from '@/shared/services/seo/metadata';
import { StructuredDataStatic } from '@/shared/components/marketing/structured-data';
import { generateProductSchema } from '@/shared/services/seo/structured-data';

export const metadata: Metadata = generateProductMetadata(
  'Product Name',
  'Product description',
  99.99,
  {
    canonical: `${process.env.NEXT_PUBLIC_BASE_URL}/products/product-name`,
    image: '/images/product.jpg',
  }
);

export default function ProductPage() {
  const productSchema = generateProductSchema(
    {
      name: 'Product Name',
      description: 'Product description',
      price: 99.99,
      currency: 'USD',
      category: 'Category',
    },
    process.env.NEXT_PUBLIC_BASE_URL || '',
    'CalcPro'
  );

  return (
    <>
      <StructuredDataStatic data={productSchema} id="product" />
      <div>Product content</div>
    </>
  );
}
```

### Pattern 3: FAQ Page

```typescript
import { Metadata } from "next";
import { generatePageMetadata } from '@/shared/services/seo/metadata';
import { StructuredDataStatic } from '@/shared/components/marketing/structured-data';
import { generateFAQSchema } from '@/shared/services/seo/structured-data';

const faqs = [
  { question: 'Question 1?', answer: 'Answer 1' },
  { question: 'Question 2?', answer: 'Answer 2' },
];

export const metadata: Metadata = generatePageMetadata(
  'FAQ',
  'Frequently asked questions',
  {
    canonical: `${process.env.NEXT_PUBLIC_BASE_URL}/faq`,
  }
);

export default function FAQPage() {
  const faqSchema = generateFAQSchema(faqs);

  return (
    <>
      <StructuredDataStatic data={faqSchema} id="faq" />
      <div>
        {faqs.map((faq, i) => (
          <div key={i}>
            <h3>{faq.question}</h3>
            <p>{faq.answer}</p>
          </div>
        ))}
      </div>
    </>
  );
}
```

### Pattern 4: Breadcrumb Navigation

The Breadcrumb component automatically generates breadcrumb schema:

```typescript
import { Breadcrumb } from '@/shared/components/navigation/breadcrumb';

export default function Page() {
  return (
    <>
      <Breadcrumb />
      {/* Page content */}
    </>
  );
}
```

For custom breadcrumbs:

```typescript
<Breadcrumb
  items={[
    { name: 'Home', href: '/' },
    { name: 'Category', href: '/category' },
    { name: 'Page', href: '/category/page' },
  ]}
/>
```

---

## Best Practices

### 1. Metadata Best Practices

- **Unique Titles**: Each page should have a unique, descriptive title
- **Descriptive Descriptions**: Write compelling 150-160 character descriptions
- **Canonical URLs**: Always set canonical URLs to prevent duplicate content
- **Image Optimization**: Use optimized OpenGraph images (1200x630px recommended)
- **Keyword Strategy**: Include relevant keywords naturally, avoid keyword stuffing

### 2. Structured Data Best Practices

- **Required Properties**: Always include required properties for each schema type
- **Valid JSON-LD**: Ensure all schemas are valid JSON-LD
- **No Duplicates**: Don't include the same schema multiple times
- **Relevant Schemas**: Only use schemas that match your content
- **Test Schemas**: Validate schemas using Google's Rich Results Test

### 3. Sitemap Best Practices

- **Keep Updated**: Update sitemap when adding/removing pages
- **Priority Accuracy**: Set accurate priorities based on page importance
- **Change Frequency**: Reflect actual update frequency
- **Last Modified**: Use actual last modified dates when possible
- **Size Limits**: Keep sitemaps under 50,000 URLs (split if needed)

### 4. Robots.txt Best Practices

- **Protect Private Areas**: Always disallow admin, API, and account pages
- **Allow Public Content**: Ensure public pages are crawlable
- **Sitemap Reference**: Always include sitemap location
- **Host Declaration**: Set host for canonical URL resolution

### 5. Performance Considerations

- **Server-Side Rendering**: Use server-side metadata generation
- **Static Generation**: Prefer static generation for better performance
- **Minimal Client Scripts**: Keep structured data rendering server-side when possible
- **Image Optimization**: Use Next.js Image component for OG images

---

## Testing & Validation

### Metadata Testing

1. **View Page Source**: Check `<head>` section for metadata tags
2. **OpenGraph Debugger**: Use [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
3. **Twitter Card Validator**: Use [Twitter Card Validator](https://cards-dev.twitter.com/validator)
4. **Google Search Console**: Monitor indexing status

### Structured Data Testing

1. **Google Rich Results Test**: [Rich Results Test](https://search.google.com/test/rich-results)
2. **Schema.org Validator**: [Schema Markup Validator](https://validator.schema.org/)
3. **JSON-LD Playground**: [JSON-LD Playground](https://json-ld.org/playground/)

### Sitemap Testing

1. **XML Validation**: Validate XML syntax
2. **Google Search Console**: Submit and monitor sitemap
3. **Sitemap Validators**: Use online sitemap validators

### Common Issues & Solutions

**Issue**: Metadata not appearing in search results
- **Solution**: Check robots.txt, ensure page is crawlable, verify canonical URL

**Issue**: Structured data errors
- **Solution**: Validate schema, check required properties, ensure valid JSON-LD

**Issue**: Sitemap not updating
- **Solution**: Check lastModified dates, verify dynamic generation, clear cache

**Issue**: Duplicate content warnings
- **Solution**: Set canonical URLs, check for duplicate pages, verify redirects

---

## Common Patterns

### Dynamic Metadata

For pages with dynamic content:

```typescript
export async function generateMetadata({ params }): Promise<Metadata> {
  const product = await getProduct(params.id);
  
  return generateProductMetadata(
    product.name,
    product.description,
    product.price,
    {
      canonical: `${BASE_URL}/products/${product.slug}`,
      image: product.image,
    }
  );
}
```

### Conditional Metadata

For pages that should not be indexed:

```typescript
export const metadata = generateMetadata({
  title: 'Private Page',
  description: 'This page is private',
  noIndex: true,
  noFollow: true,
});
```

### Multi-Schema Pages

Pages with multiple schema types:

```typescript
export default function Page() {
  const organizationSchema = generateOrganizationSchema(businessInfo);
  const productSchema = generateProductSchema(product, baseUrl);
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbs);

  return (
    <>
      <StructuredDataStatic
        data={[organizationSchema, productSchema, breadcrumbSchema]}
        id="page-schemas"
      />
      {/* Content */}
    </>
  );
}
```

---

## Related Documentation

- [Component Architecture](./component-architecture.md) - React component patterns
- [Performance Optimization](./performance-optimization.md) - Performance best practices
- [Environment Management](./environment-management.md) - Environment variable configuration

---

## Summary

This SEO implementation provides:

✅ **Comprehensive metadata generation** for all page types  
✅ **Structured data support** with Schema.org schemas  
✅ **Dynamic sitemap generation** with proper priorities  
✅ **Robots.txt configuration** for crawl control  
✅ **Type-safe implementation** with full TypeScript support  
✅ **Reusable patterns** applicable to any Next.js project  
✅ **Best practices** following SEO industry standards  

The system is designed to be:
- **Maintainable**: Clear separation of concerns
- **Scalable**: Easy to add new page types and schemas
- **Standards-compliant**: Follows Next.js and Schema.org standards
- **Performance-optimized**: Server-side rendering with minimal overhead

---

*Last Updated: December 2025*

