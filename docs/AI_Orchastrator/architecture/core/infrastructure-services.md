# Infrastructure Services - Core Architecture

## Overview

Comprehensive documentation for infrastructure services including file storage, timezone handling, safe HTTP fetching, and SEO utilities.

**Key Services:**
- **Storage Service** - Cloudflare R2 file storage
- **Timezone Service** - IANA timezone handling
- **Safe Fetch** - HTTP client with timeout and retry logic
- **SEO Services** - Metadata generation and structured data

---

## Table of Contents

1. [Storage Service (R2)](#storage-service-r2)
2. [Timezone Service](#timezone-service)
3. [Safe Fetch](#safe-fetch)
4. [SEO Services](#seo-services)

---

## Storage Service (R2)

### Cloudflare R2 File Storage

**Location:** `project/shared/services/storage/`

The Storage Service provides a unified interface for file uploads and management using Cloudflare R2 (S3-compatible storage).

### Implementation

```typescript
// shared/services/storage/index.ts
import * as r2 from "./r2";
import { APP_ENV, R2_PUBLIC_URL } from "@/shared/utils/config/envUtil";

export interface StorageService {
  uploadFile(
    file: File | Buffer,
    path: string,
    contentType: string
  ): Promise<string>;
  deleteFile(url: string): Promise<void>;
  getPublicUrl(path: string): string;
}

class R2Storage implements StorageService {
  async uploadFile(
    file: File | Buffer,
    path: string,
    contentType: string
  ): Promise<string> {
    return r2.uploadFile(file, path, contentType);
  }

  async deleteFile(url: string): Promise<void> {
    const key = r2.extractKeyFromUrl(url);
    if (key) {
      await r2.deleteFile(key);
    }
  }

  getPublicUrl(path: string): string {
    const finalPath =
      APP_ENV === "development" ? `testing/${path}` : path;
    return `${R2_PUBLIC_URL}/${finalPath}`;
  }
}

export const storage: StorageService = new R2Storage();
```

### R2 Implementation

```typescript
// shared/services/storage/r2.ts
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET_NAME,
  R2_PUBLIC_URL,
  APP_ENV,
} from "@/shared/utils/config/envUtil";

const s3Client = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID || "",
    secretAccessKey: R2_SECRET_ACCESS_KEY || "",
  },
});

export async function uploadFile(
  file: File | Buffer,
  key: string,
  contentType: string
): Promise<string> {
  // Add /testing prefix in development mode
  const finalKey = APP_ENV === "development" ? `testing/${key}` : key;

  const upload = new Upload({
    client: s3Client,
    params: {
      Bucket: R2_BUCKET_NAME,
      Key: finalKey,
      Body: file instanceof File ? file.stream() : file,
      ContentType: contentType,
    },
  });

  await upload.done();
  return `${R2_PUBLIC_URL || ""}/${finalKey}`.replace(/([^:]\/)\/+/g, "$1");
}

export async function deleteFile(key: string): Promise<void> {
  const finalKey = APP_ENV === "development" ? `testing/${key}` : key;
  
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: finalKey,
    })
  );
}

export function extractKeyFromUrl(url: string): string | null {
  if (!url || !R2_PUBLIC_URL) return null;
  return url.replace(R2_PUBLIC_URL + "/", "").replace(/^testing\//, "");
}
```

### Usage

```typescript
import { storage } from "@/shared/services/storage";

// Upload file
const file = new File([blob], "image.jpg", { type: "image/jpeg" });
const publicUrl = await storage.uploadFile(
  file,
  "uploads/images/image.jpg",
  "image/jpeg"
);

// Delete file
await storage.deleteFile(publicUrl);

// Get public URL
const url = storage.getPublicUrl("uploads/images/image.jpg");
```

### File Upload API Route

```typescript
// app/api/shared/upload/route.ts
import { storage } from "@/shared/services/storage";
import { validateFile, generateSecureFilename } from "@/shared/utils/validation/file-validation";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("file") as File;

  // Validate file
  const validation = await validateFile(file, {
    maxSizeBytes: 10 * 1024 * 1024, // 10MB
    allowedTypes: [".jpg", ".jpeg", ".png", ".gif", ".webp"],
    allowedMimeTypes: ["image/jpeg", "image/png", "image/gif", "image/webp"],
  });

  if (!validation.isValid) {
    return NextResponse.json(
      { error: "File validation failed", details: validation.errors },
      { status: 400 }
    );
  }

  // Generate secure filename
  const fileName = generateSecureFilename(file.name, "uploads");
  const filePath = `uploads/${fileName}`;

  // Upload
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const publicUrl = await storage.uploadFile(buffer, filePath, file.type);

  return NextResponse.json({ url: publicUrl });
}
```

### Environment Variables

```bash
R2_ACCOUNT_ID=your-account-id
R2_ACCESS_KEY_ID=your-access-key
R2_SECRET_ACCESS_KEY=your-secret-key
R2_BUCKET_NAME=your-bucket-name
R2_PUBLIC_URL=https://your-cdn-domain.com
```

---

## Timezone Service

### IANA Timezone Handling

**Location:** `project/shared/services/timezone/TimeService.ts`

Comprehensive timezone service for handling IANA timezone conversions and validation.

### Key Features

- **IANA Timezone Validation** - Validates timezone identifiers
- **Timezone Conversion** - Convert between timezones
- **ISO 8601 Support** - Parse and format ISO datetime strings
- **Common Timezones** - Pre-defined list of common timezones

### Implementation

```typescript
import { toZonedTime, fromZonedTime, format } from "date-fns-tz";
import { isValid, parseISO } from "date-fns";

export class TimeService {
  static readonly COMMON_TIMEZONES = Object.freeze([
    "UTC",
    "America/New_York",
    "America/Chicago",
    "America/Denver",
    "America/Los_Angeles",
    "Europe/London",
    "Europe/Paris",
    "Asia/Tokyo",
    // ... more
  ] as const);

  /**
   * Validates if a string is a valid IANA timezone identifier
   */
  static isValidTimezone(timezone: string): boolean {
    if (!timezone || typeof timezone !== "string") return false;
    
    const trimmed = timezone.trim();
    if (trimmed !== timezone || trimmed.length === 0) return false;

    try {
      Intl.DateTimeFormat("en", { timeZone: timezone });
      const basicPattern = /^(UTC|[A-Za-z]+\/[A-Za-z_]+(?:\/[A-Za-z_]+)*)$/;
      return basicPattern.test(timezone);
    } catch {
      return false;
    }
  }

  /**
   * Convert UTC date to timezone
   */
  static toTimezone(date: Date | string, timezone: string): Date {
    if (!this.isValidTimezone(timezone)) {
      throw new Error(`Invalid timezone: ${timezone}`);
    }

    const dateObj = typeof date === "string" ? parseISO(date) : date;
    if (!isValid(dateObj)) {
      throw new Error(`Invalid date: ${date}`);
    }

    return toZonedTime(dateObj, timezone);
  }

  /**
   * Convert timezone date to UTC
   */
  static fromTimezone(date: Date | string, timezone: string): Date {
    if (!this.isValidTimezone(timezone)) {
      throw new Error(`Invalid timezone: ${timezone}`);
    }

    const dateObj = typeof date === "string" ? parseISO(date) : date;
    if (!isValid(dateObj)) {
      throw new Error(`Invalid date: ${date}`);
    }

    return fromZonedTime(dateObj, timezone);
  }

  /**
   * Format date in timezone
   */
  static formatInTimezone(
    date: Date | string,
    formatStr: string,
    timezone: string
  ): string {
    const dateObj = typeof date === "string" ? parseISO(date) : date;
    return format(toZonedTime(dateObj, timezone), formatStr, { timeZone: timezone });
  }
}
```

### Usage

```typescript
import { TimeService } from "@/shared/services/timezone/TimeService";

// Validate timezone
if (TimeService.isValidTimezone("America/New_York")) {
  // Valid
}

// Convert UTC to timezone
const utcDate = new Date("2025-12-03T10:00:00Z");
const nyDate = TimeService.toTimezone(utcDate, "America/New_York");

// Format in timezone
const formatted = TimeService.formatInTimezone(
  utcDate,
  "yyyy-MM-dd HH:mm:ss",
  "America/New_York"
);
```

### API Integration

```typescript
// shared/utils/api/add-timezone-header.ts
import { TimeService } from "@/shared/services/timezone/TimeService";
import { useApp } from "@/shared/contexts/app-context";

export function addTimezoneHeader(headers: HeadersInit): HeadersInit {
  const timezone = typeof window !== "undefined"
    ? Intl.DateTimeFormat().resolvedOptions().timeZone
    : "UTC";

  return {
    ...headers,
    "X-User-Timezone": TimeService.isValidTimezone(timezone) ? timezone : "UTC",
  };
}
```

---

## Safe Fetch

### HTTP Client with Timeout and Retry

**Location:** `project/shared/services/api/safe-fetch.ts`

Safe fetch wrapper that adds timeout, retry logic, and comprehensive error handling to prevent hanging requests.

### Key Features

- **Timeout Protection** - Prevents hanging requests
- **Retry Logic** - Automatic retry on transient failures
- **Error Handling** - Comprehensive error reporting
- **Request Logging** - Optional request/response logging
- **Pre-configured Clients** - Stripe, Firebase, Zoom, etc.

### Implementation

```typescript
export interface SafeFetchOptions extends RequestInit {
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  retryOn?: (error: Error) => boolean;
  validateResponse?: (response: Response) => boolean;
  logRequests?: boolean;
}

export async function safeFetch(
  url: string,
  options: SafeFetchOptions = {}
): Promise<Response> {
  const {
    timeout = 10000, // 10 seconds default
    retryAttempts = 0,
    retryDelay = 1000,
    retryOn = () => true,
    validateResponse,
    logRequests = false,
    ...fetchOptions
  } = options;

  const requestId = generateRequestId();

  if (logRequests) {
    debugLog.info("Making safe fetch request", {
      service: "safe-fetch",
      operation: "request",
      url,
      requestId,
    });
  }

  try {
    const response = await withTimeout(
      fetch(url, fetchOptions),
      timeout,
      "api"
    );

    if (validateResponse && !validateResponse(response)) {
      throw new Error("Response validation failed");
    }

    return response;
  } catch (error) {
    if (retryAttempts > 0 && retryOn(error as Error)) {
      await new Promise((resolve) => setTimeout(resolve, retryDelay));
      return safeFetch(url, {
        ...options,
        retryAttempts: retryAttempts - 1,
      });
    }

    reportError(error as Error, {
      category: "api",
      severity: "medium",
    });

    throw error;
  }
}
```

### Pre-configured Clients

```typescript
export const externalServiceFetch = {
  stripe: (url: string, options: SafeFetchOptions = {}) =>
    safeFetch(url, {
      timeout: 15000,
      retryAttempts: 2,
      ...options,
    }),

  firebase: (url: string, options: SafeFetchOptions = {}) =>
    safeFetch(url, {
      timeout: 8000,
      retryAttempts: 2,
      ...options,
    }),

  general: (url: string, options: SafeFetchOptions = {}) =>
    safeFetch(url, {
      timeout: 5000,
      retryAttempts: 1,
      ...options,
    }),
};
```

### Usage

```typescript
import { safeFetch, externalServiceFetch } from "@/shared/services/api/safe-fetch";

// Basic usage
const response = await safeFetch("https://api.example.com/data", {
  timeout: 5000,
  retryAttempts: 3,
});

// Pre-configured client
const stripeResponse = await externalServiceFetch.stripe(
  "https://api.stripe.com/v1/customers",
  {
    method: "POST",
    headers: { Authorization: `Bearer ${stripeKey}` },
  }
);
```

---

## SEO Services

### Metadata and Structured Data

**Location:** `project/shared/services/seo/`

Comprehensive SEO utilities for generating metadata, structured data, and page-specific SEO configurations.

### Services

1. **Metadata Service** - Generate Next.js metadata objects
2. **Structured Data** - JSON-LD structured data generation
3. **Page Metadata** - Page-specific metadata helpers

### Metadata Service

```typescript
// shared/services/seo/metadata.ts
import { Metadata } from "next";
import { BUSINESS_NAME, BUSINESS_DESCRIPTION, BASE_URL } from "@/shared/utils/config/envUtil";

export interface SEOConfig {
  title: string;
  description: string;
  keywords?: string[];
  canonical?: string;
  image?: string;
  noIndex?: boolean;
  noFollow?: boolean;
}

export function generateMetadata(config: SEOConfig): Metadata {
  const {
    title,
    description,
    keywords = [],
    canonical,
    image,
    noIndex = false,
    noFollow = false,
  } = config;

  const fullTitle = `${title} | ${BUSINESS_NAME}`;
  const canonicalUrl = canonical || BASE_URL;

  return {
    title: fullTitle,
    description,
    keywords: keywords.length > 0 ? keywords : undefined,
    openGraph: {
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName: BUSINESS_NAME,
      images: image ? [{ url: image }] : undefined,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: image ? [image] : undefined,
    },
    robots: {
      index: !noIndex,
      follow: !noFollow,
    },
    alternates: {
      canonical: canonicalUrl,
    },
  };
}
```

### Structured Data Service

```typescript
// shared/services/seo/structured-data.ts
export interface OrganizationStructuredData {
  name: string;
  url: string;
  logo?: string;
  contactPoint?: {
    telephone: string;
    contactType: string;
    email?: string;
  };
}

export function generateOrganizationStructuredData(
  data: OrganizationStructuredData
): object {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: data.name,
    url: data.url,
    logo: data.logo,
    contactPoint: data.contactPoint
      ? {
          "@type": "ContactPoint",
          telephone: data.contactPoint.telephone,
          contactType: data.contactPoint.contactType,
          email: data.contactPoint.email,
        }
      : undefined,
  };
}
```

### Usage

```typescript
// app/pricing/page.tsx
import { generateMetadata } from "@/shared/services/seo/metadata";
import { generateOrganizationStructuredData } from "@/shared/services/seo/structured-data";

export const metadata = generateMetadata({
  title: "Pricing",
  description: "Choose the perfect plan for your financial calculation needs",
  keywords: ["pricing", "subscription", "plans"],
  canonical: "/pricing",
});

export default function PricingPage() {
  const structuredData = generateOrganizationStructuredData({
    name: "CalcPro",
    url: "https://calcpro.com",
    logo: "https://calcpro.com/logo.png",
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      {/* Page content */}
    </>
  );
}
```

---

## Related Documentation

- [Environment Management](./environment-management.md) - Environment variable configuration
- [Error Handling](./error-handling.md) - Error handling patterns
- [Logging & Monitoring](./logging-monitoring.md) - Application observability
- [Security Implementation](./security.md) - Security best practices

---

*Last Updated: December 2025*

