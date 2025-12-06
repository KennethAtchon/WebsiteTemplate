# Environment Management - Core Architecture

## Overview

Type-safe, validated environment variable management with centralized configuration, runtime validation, and clear separation between client and server variables.

**Key Features:**
- Centralized `envUtil.ts` for all environment access
- Type-safe getters with validation
- Client/server variable separation (`NEXT_PUBLIC_` prefix)
- Default values and fallbacks
- Runtime validation on startup

---

## Table of Contents

1. [Environment File Structure](#environment-file-structure)
2. [Variable Categories](#variable-categories)
3. [Centralized Configuration](#centralized-configuration)
4. [Validation & Type Safety](#validation--type-safety)
5. [Usage Patterns](#usage-patterns)
6. [Environment-Specific Config](#environment-specific-config)
7. [Best Practices](#best-practices)

---

## Environment File Structure

### File Hierarchy

```
.env                    # Committed defaults (no secrets!)
.env.local              # Local overrides (gitignored)
.env.production         # Production values (not committed)
.env.development        # Development values (can be committed)
.env.test               # Test environment values
```

### Priority Order

```
.env.local > .env.{NODE_ENV} > .env
```

### Sample `.env` File

```bash
# ============================================================================
# App & Environment
# ============================================================================
APP_ENV=development
NODE_ENV=development

# ============================================================================
# Database
# ============================================================================
DATABASE_URL="postgresql://user:password@localhost:5432/calcpro_dev"
ENABLE_DB_HEALTH_CHECKS=false

# ============================================================================
# Redis (Rate Limiting & Caching)
# ============================================================================
REDIS_URL="redis://localhost:6379"

# ============================================================================
# Firebase Client (Public - NEXT_PUBLIC_*)
# ============================================================================
NEXT_PUBLIC_FIREBASE_API_KEY="your-api-key"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-app.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project-id"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your-app.appspot.com"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="123456789"
NEXT_PUBLIC_FIREBASE_APP_ID="1:123456789:web:abcdef"

# ============================================================================
# Firebase Admin (Server-side only - NO NEXT_PUBLIC_)
# ============================================================================
FIREBASE_CLIENT_EMAIL="firebase-adminsdk@your-project.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# ============================================================================
# Security
# ============================================================================
CSRF_SECRET="random-secret-key-minimum-32-characters"
ENCRYPTION_KEY="hex-encoded-32-byte-key"
ADMIN_SPECIAL_CODE_HASH="bcrypt-hashed-admin-code"

# ============================================================================
# Stripe
# ============================================================================
STRIPE_WEBHOOK_SECRET="whsec_..."

# ============================================================================
# Email (Resend)
# ============================================================================
RESEND_API_KEY="re_..."
RESEND_FROM_EMAIL="noreply@calcpro.com"
RESEND_REPLY_TO_EMAIL="support@calcpro.com"

# ============================================================================
# Storage (Cloudflare R2)
# ============================================================================
R2_ACCOUNT_ID="your-account-id"
R2_ACCESS_KEY_ID="access-key"
R2_SECRET_ACCESS_KEY="secret-key"
R2_BUCKET_NAME="calcpro-uploads"
R2_PUBLIC_URL="https://uploads.calcpro.com"

# ============================================================================
# CORS
# ============================================================================
CORS_ALLOWED_ORIGINS="https://calcpro.com,https://www.calcpro.com"

# ============================================================================
# Debug & Logging (Public)
# ============================================================================
NEXT_PUBLIC_DEBUG=false
NEXT_PUBLIC_LOG_LEVEL=debug

# ============================================================================
# SEO & Metadata (Public)
# ============================================================================
NEXT_PUBLIC_BASE_URL="https://calcpro.com"
NEXT_PUBLIC_BUSINESS_NAME="CalcPro"
NEXT_PUBLIC_BUSINESS_DESCRIPTION="Professional calculator suite"
NEXT_PUBLIC_BUSINESS_EMAIL="support@calcpro.com"

# ============================================================================
# Testing & CI
# ============================================================================
CI=false
E2E_BASE_URL="http://localhost:3000"
```

---

## Variable Categories

### 1. Client-Side Variables (`NEXT_PUBLIC_*`)

**These are embedded in the client bundle and visible in browser:**

```bash
# Firebase Client Config
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# App Config
NEXT_PUBLIC_BASE_URL=
NEXT_PUBLIC_BUSINESS_NAME=
NEXT_PUBLIC_BUSINESS_EMAIL=

# Debug (development only)
NEXT_PUBLIC_DEBUG=
NEXT_PUBLIC_LOG_LEVEL=
```

⚠️ **Never put secrets in `NEXT_PUBLIC_*` variables!**

### 2. Server-Only Variables (No prefix)

**These are only accessible in server-side code:**

```bash
# Database
DATABASE_URL=

# Firebase Admin (secrets!)
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

# Security
CSRF_SECRET=
ENCRYPTION_KEY=

# APIs & Services
RESEND_API_KEY=
STRIPE_WEBHOOK_SECRET=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
```

---

## Centralized Configuration

### The `envUtil.ts` Pattern

All environment variable access goes through `shared/utils/config/envUtil.ts`:

```typescript
// shared/utils/config/envUtil.ts

/**
 * Type-safe getter with validation
 * 
 * Handles client/server separation automatically:
 * - On client: Only NEXT_PUBLIC_* variables are accessible
 * - On server: All variables are accessible
 * - Validates required variables on server
 * - Returns empty string or default on client for server-only vars
 */
function getEnvVar(
  name: string,
  required = true,
  defaultValue?: string,
  value?: string
): string {
  const envValue = value !== undefined ? value : process.env[name];

  // Check if we are on the client side
  const isClient = typeof window !== "undefined";
  const isPublicVar = name.startsWith("NEXT_PUBLIC_");

  // If on client and not a public var, it's a server secret that won't be available.
  // We shouldn't throw an error in this case.
  if (isClient && !isPublicVar) {
    return envValue || defaultValue || "";
  }

  // Server-side validation
  if (required && (!envValue || envValue.length === 0)) {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`Environment variable ${name} is required but not set.`);
  }
  return envValue || defaultValue || "";
}

/**
 * Boolean getter
 */
function getEnvVarAsBoolean(name: string, defaultValue = false): boolean {
  const envValue = process.env[name];
  if (!envValue) return defaultValue;
  return envValue.toLowerCase() === 'true' || envValue === '1';
}

/**
 * Number getter
 */
function getEnvVarAsNumber(name: string, defaultValue?: number): number | undefined {
  const envValue = process.env[name];
  if (!envValue) return defaultValue;
  const parsed = parseInt(envValue, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Array getter (comma-separated)
 */
function getEnvVarAsArray(name: string, defaultValue: string[] = []): string[] {
  const envValue = process.env[name];
  if (!envValue) return defaultValue;
  return envValue.split(',').map(item => item.trim()).filter(Boolean);
}

// ============================================================================
// Exported Variables
// ============================================================================

// App & Environment
export const APP_ENV = getEnvVar("APP_ENV", false) || "development";
export const NODE_ENV = getEnvVar("NODE_ENV", false) || "development";
export const IS_PRODUCTION = NODE_ENV === 'production';
export const IS_DEVELOPMENT = NODE_ENV === 'development';
export const IS_TEST = NODE_ENV === 'test';

// Database
export const DATABASE_URL = getEnvVar("DATABASE_URL", false);
export const ENABLE_DB_HEALTH_CHECKS = getEnvVarAsBoolean("ENABLE_DB_HEALTH_CHECKS", false);

// Firebase Client (Public)
export const FIREBASE_API_KEY = getEnvVar("NEXT_PUBLIC_FIREBASE_API_KEY", true);
export const FIREBASE_AUTH_DOMAIN = getEnvVar("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", true);
export const FIREBASE_PROJECT_ID = getEnvVar("NEXT_PUBLIC_FIREBASE_PROJECT_ID", true);

// Firebase Admin (Server-only)
export const FIREBASE_CLIENT_EMAIL = getEnvVar("FIREBASE_CLIENT_EMAIL", true);
export const FIREBASE_PRIVATE_KEY = getEnvVar("FIREBASE_PRIVATE_KEY", true);

// Security
export const CSRF_SECRET = getEnvVar("CSRF_SECRET", true);
export const ENCRYPTION_KEY = getEnvVar("ENCRYPTION_KEY", false);

// CORS
export const CORS_ALLOWED_ORIGINS = getEnvVarAsArray("CORS_ALLOWED_ORIGINS", [
  'https://calcpro.com',
  'https://www.calcpro.com'
]);

// Debug
export const DEBUG_ENABLED = getEnvVarAsBoolean("NEXT_PUBLIC_DEBUG", false);
export const LOG_LEVEL = getEnvVar("NEXT_PUBLIC_LOG_LEVEL", false, "debug") as "debug" | "info" | "warn" | "error";

// SEO & Metadata
export const BASE_URL = getEnvVar("NEXT_PUBLIC_BASE_URL", false, "http://localhost:3000");
export const BUSINESS_NAME = getEnvVar("NEXT_PUBLIC_BUSINESS_NAME", false, "CalcPro");
```

---

## Validation & Type Safety

### Runtime Validation

```typescript
// Variables are validated on first import
import { FIREBASE_API_KEY, DATABASE_URL } from '@/shared/utils/config/envUtil'

// If FIREBASE_API_KEY is missing and required, app will throw:
// Error: Environment variable NEXT_PUBLIC_FIREBASE_API_KEY is required but not set.
```

### Type Safety

```typescript
// ✅ Typed constants
export const IS_PRODUCTION: boolean
export const LOG_LEVEL: "debug" | "info" | "warn" | "error"
export const DATABASE_URL: string

// ✅ Type-safe usage
if (IS_PRODUCTION) {
  // TypeScript knows this is boolean
}
```

### Startup Validation

```typescript
// app/layout.tsx or middleware.ts
import { FIREBASE_API_KEY, DATABASE_URL, CSRF_SECRET } from '@/shared/utils/config/envUtil'

// These imports will throw if variables are missing
// App won't start with invalid configuration
```

---

## Usage Patterns

### In API Routes

```typescript
// app/api/example/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { DATABASE_URL, CSRF_SECRET } from '@/shared/utils/config/envUtil'

export async function POST(request: NextRequest) {
  // Use validated environment variables
  const connectionString = DATABASE_URL  // Type-safe, validated
  
  // ...
}
```

### In Client Components

```tsx
// components/MyComponent.tsx
'use client'

import { BASE_URL, BUSINESS_NAME } from '@/shared/utils/config/envUtil'

export function MyComponent() {
  // Only NEXT_PUBLIC_* variables are available
  return <div>Visit us at {BASE_URL}</div>
}
```

### In Server Components

```tsx
// app/page.tsx (Server Component)
import { DATABASE_URL, IS_PRODUCTION } from '@/shared/utils/config/envUtil'

export default async function Page() {
  // All variables available (server-side)
  const data = await fetchFromDB(DATABASE_URL)
  
  return <div>...</div>
}
```

---

## Environment-Specific Config

### Helper Functions

```typescript
// shared/utils/config/envUtil.ts

/**
 * Get allowed CORS origins based on environment
 */
export function getAllowedCorsOrigins(): string[] {
  if (IS_DEVELOPMENT) {
    return [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3000'
    ];
  }
  return CORS_ALLOWED_ORIGINS;
}

/**
 * Should use secure cookies (HTTPS only)
 */
export function shouldUseSecureCookies(): boolean {
  return IS_PRODUCTION;
}

/**
 * Get database connection pool size
 */
export function getDatabasePoolSize(): number {
  return IS_PRODUCTION ? 20 : 5;
}
```

### Usage

```typescript
// middleware.ts
import { getAllowedCorsOrigins, shouldUseSecureCookies } from '@/shared/utils/config/envUtil'

const allowedOrigins = getAllowedCorsOrigins()
// Development: ['http://localhost:3000', ...]
// Production: ['https://calcpro.com', ...]

response.cookies.set('session', sessionId, {
  secure: shouldUseSecureCookies(),  // true in production
  httpOnly: true
})
```

---

## Best Practices

### 1. Never Commit Secrets

```bash
# ✅ CORRECT: .gitignore
.env.local
.env.production
.env*.local

# ✅ CAN commit: Default config (no secrets)
.env
.env.development
```

### 2. Use `NEXT_PUBLIC_` Only When Necessary

```bash
# ✅ CORRECT: Public config
NEXT_PUBLIC_BASE_URL=https://calcpro.com
NEXT_PUBLIC_BUSINESS_NAME=CalcPro

# ❌ WRONG: Secret in public variable
NEXT_PUBLIC_DATABASE_URL=postgresql://...  # DON'T DO THIS!
NEXT_PUBLIC_API_KEY=secret-key            # DON'T DO THIS!
```

### 3. Validate Required Variables

```typescript
// ✅ CORRECT: Fail fast if missing
export const FIREBASE_API_KEY = getEnvVar("NEXT_PUBLIC_FIREBASE_API_KEY", true);

// ❌ WRONG: Silent failure
export const FIREBASE_API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '';
```

### 4. Use Defaults for Optional Config

```typescript
// ✅ CORRECT: Sensible defaults
export const LOG_LEVEL = getEnvVar("NEXT_PUBLIC_LOG_LEVEL", false, "debug");
export const BASE_URL = getEnvVar("NEXT_PUBLIC_BASE_URL", false, "http://localhost:3000");

// ❌ WRONG: No fallback
export const LOG_LEVEL = getEnvVar("NEXT_PUBLIC_LOG_LEVEL", true);  // Unnecessarily required
```

### 5. Use Centralized Configuration

```typescript
// ✅ CORRECT: Import from envUtil
import { DATABASE_URL } from '@/shared/utils/config/envUtil'

// ❌ WRONG: Direct process.env access
const dbUrl = process.env.DATABASE_URL  // No validation, not type-safe
```

### 6. Document Required Variables

```typescript
// Create .env.example with all required variables
# Copy this to .env.local and fill in values

# Required
DATABASE_URL=
FIREBASE_API_KEY=
FIREBASE_PRIVATE_KEY=

# Optional
ENABLE_DB_HEALTH_CHECKS=false
DEBUG_ENABLED=false
```

---

## Troubleshooting

### Issue: "Environment variable X is required but not set"

**Solution:** Add the variable to `.env.local`

```bash
# .env.local
FIREBASE_API_KEY="your-api-key-here"
```

### Issue: Server variable is undefined on client

**Solution:** Add `NEXT_PUBLIC_` prefix if it needs to be client-accessible

```bash
# Before (server-only)
BASE_URL=https://example.com

# After (client-accessible)
NEXT_PUBLIC_BASE_URL=https://example.com
```

### Issue: Variable not updating after change

**Solution:** Restart Next.js dev server

```bash
# Stop and restart
Ctrl+C
npm run dev
```

---

## Related Documentation

- [Security Implementation](./security.md) - Securing secrets
- [Deployment Strategy](./deployment-strategy.md) - Production environment setup
- [Code Organization](./code-organization.md) - Where envUtil.ts fits

---

*Last Updated: December 2025*

