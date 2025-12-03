# Deployment Strategy - Core Architecture

## Overview

Production deployment strategy for a Next.js 15 SaaS application with Prisma (PostgreSQL), Firebase, Redis, and Stripe integrations. Optimized for Vercel deployment with proper environment management and CI/CD patterns.

---

## Table of Contents

1. [Deployment Platform (Vercel)](#deployment-platform-vercel)
2. [Environment Configuration](#environment-configuration)
3. [Pre-Deployment Checklist](#pre-deployment-checklist)
4. [Database Migrations](#database-migrations)
5. [Build Configuration](#build-configuration)
6. [CI/CD Best Practices](#cicd-best-practices)
7. [Rollback Strategy](#rollback-strategy)

---

## Deployment Platform (Vercel)

### Why Vercel for Next.js

- **Zero-configuration deployment** for Next.js
- **Automatic HTTPS** and CDN
- **Edge Network** for global distribution
- **Serverless Functions** for API routes
- **Preview deployments** for every PR
- **Built-in monitoring** and analytics

### Deployment Commands

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy to preview
vercel

# Deploy to production
vercel --prod

# Automatic deployment (via Git integration)
git push origin main  # Auto-deploys to production
```

###Vercel Configuration

**vercel.json** (optional, Next.js auto-detects most settings):

```json
{
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "nextjs",
  "regions": ["iad1"],
  "env": {
    "OTEL_SDK_DISABLED": "true",
    "PRISMA_DISABLE_TRACING": "true"
  }
}
```

---

## Environment Configuration

### Environment Variables Structure

```bash
# === DATABASE ===
DATABASE_URL="postgresql://user:pass@host:5432/dbname"

# === FIREBASE (Server-side Admin SDK) ===
FIREBASE_PROJECT_ID="your-project-id"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk@your-project.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# === FIREBASE (Client-side) ===
NEXT_PUBLIC_FIREBASE_API_KEY="AIzaSy..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project-id"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your-project.appspot.com"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="123456789"
NEXT_PUBLIC_FIREBASE_APP_ID="1:123:web:abc"

# === STRIPE ===
STRIPE_SECRET_KEY="sk_live_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# === REDIS ===
REDIS_URL="redis://default:password@host:port"

# === SECURITY ===
CSRF_SECRET="your-csrf-secret-min-32-chars"
ENCRYPTION_KEY="your-encryption-key-32-chars"

# === AWS S3 / R2 ===
AWS_ACCESS_KEY_ID="your-access-key"
AWS_SECRET_ACCESS_KEY="your-secret"
AWS_REGION="auto"
AWS_ENDPOINT_URL="https://your-account-id.r2.cloudflarestorage.com"
S3_BUCKET_NAME="your-bucket"

# === DEBUG / LOGGING ===
DEBUG_ENABLED="false"
NEXT_PUBLIC_LOG_LEVEL="info"

# === CORS ===
CORS_ALLOWED_ORIGINS="https://yourdomain.com,https://www.yourdomain.com"

# === EMAIL (Optional) ===
RESEND_API_KEY="re_..."
CONTACT_EMAIL_TO="support@yourdomain.com"
```

### Setting Variables in Vercel

```bash
# Via CLI
vercel env add DATABASE_URL production
vercel env add STRIPE_SECRET_KEY production

# Via Dashboard
# 1. Go to Vercel Dashboard > Project > Settings > Environment Variables
# 2. Add each variable with appropriate scope:
#    - Production: production deployments
#    - Preview: branch/PR previews
#    - Development: local development (pulled via `vercel env pull`)
```

### Syncing Environment Variables Locally

```bash
# Pull environment variables from Vercel
vercel env pull .env.local

# This creates/updates .env.local with production variables
# DO NOT commit .env.local to Git (already in .gitignore)
```

---

## Pre-Deployment Checklist

### Before Every Production Deployment

- [ ] **Run Tests**
  ```bash
  npm run test:ci
  npm run test:e2e
  ```

- [ ] **Run Linter**
  ```bash
  npm run lint
  ```

- [ ] **Test Build Locally**
  ```bash
  npm run build
  npm run start
  ```

- [ ] **Database Migrations Applied**
  ```bash
  npm run db:deploy  # Applies pending migrations
  ```

- [ ] **Environment Variables Verified**
  - Check Vercel dashboard for all required variables
  - Ensure no placeholders or test values in production

- [ ] **Error Tracking Enabled**
  - Sentry/Datadog configured (if using)

- [ ] **Performance Monitoring**
  - Web Vitals tracking enabled
  - Application monitoring configured

- [ ] **Security Review**
  - CORS origins correct for production
  - API rate limits enabled
  - CSRF protection active

---

## Database Migrations

### Migration Strategy

```bash
# === DEVELOPMENT (Local) ===
# Create a new migration
npm run db:migrate
# This runs: prisma migrate dev
# - Creates migration file in prisma/migrations/
# - Applies migration to dev database
# - Regenerates Prisma Client

# === PRODUCTION (Vercel) ===
# Apply pending migrations (non-interactive)
npm run db:deploy
# This runs: prisma migrate deploy
# - Applies all pending migrations
# - Does NOT create new migrations
# - Safe for CI/CD pipelines
```

### Build Command with Migrations

**package.json:**

```json
{
  "scripts": {
    "build": "prisma generate && next build",
    "vercel-build": "prisma generate && prisma migrate deploy && next build"
  }
}
```

### Vercel Build Settings

Set the **Build Command** in Vercel Dashboard:

```bash
npm run db:deploy && npm run build
```

Or use `vercel-build` script (Vercel automatically runs this if it exists):

```bash
npm run vercel-build
```

---

## Build Configuration

### Next.js Build Optimization

**next.config.ts:**

```typescript
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,  // Security: Hide Next.js header
  compress: true,          // Enable gzip compression
  
  // Disable OpenTelemetry for Prisma compatibility
  env: {
    OTEL_SDK_DISABLED: 'true',
    PRISMA_DISABLE_TRACING: 'true',
  },
  
  // Image optimization
  images: {
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60,
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
  },
  
  // Package optimization
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-icons',
      'framer-motion',
      'recharts'
    ],
  },
  
  // CORS headers
  async headers() {
    return [
      {
        source: '/api/(.*)',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: process.env.CORS_ALLOWED_ORIGINS || 'https://yourdomain.com'
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS'
          },
          {
            key: 'Access-Control-Allow-Credentials',
            value: 'true'
          }
        ]
      }
    ];
  },
};
```

### Build Performance Tips

1. **Use `turbopack` in development:**
   ```json
   {
     "scripts": {
       "dev": "next dev --turbopack"
     }
   }
   ```

2. **Optimize package imports:**
   - Reduces bundle size by tree-shaking
   - Configured in `next.config.ts` under `experimental.optimizePackageImports`

3. **Enable compression:**
   - `compress: true` in `next.config.ts`

---

## CI/CD Best Practices

### Git Workflow for Deployments

```
main (production)          ← Vercel auto-deploys to production
  ├── develop (staging)    ← Vercel auto-deploys to preview
  │   ├── feature/auth     ← Vercel creates preview URL
  │   ├── feature/payments ← Vercel creates preview URL
  │   └── bugfix/login     ← Vercel creates preview URL
```

### Automatic Deployments (Vercel Git Integration)

1. **Connect Repository:**
   - Vercel Dashboard > Add New Project > Import Git Repository

2. **Branch Configuration:**
   - **Production Branch:** `main` → Auto-deploys to production domain
   - **Preview Branches:** All other branches → Auto-deploys to unique preview URLs

3. **Preview Deployments:**
   - Every PR gets a unique URL: `https://your-app-git-branch-name-user.vercel.app`
   - Allows testing before merging to `main`

### GitHub Actions (Optional CI)

If you want additional checks before deployment:

**.github/workflows/ci.yml:**

```yaml
name: CI

on:
  pull_request:
    branches: [main, develop]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run linter
        run: npm run lint
      
      - name: Run tests
        run: npm run test:ci
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
      
      - name: Build
        run: npm run build
```

---

## Rollback Strategy

### Vercel Instant Rollback

1. **Via Dashboard:**
   - Go to Vercel Dashboard > Deployments
   - Find previous working deployment
   - Click "..." menu > "Promote to Production"
   - Instant rollback (no rebuild required)

2. **Via CLI:**
   ```bash
   # List recent deployments
   vercel ls
   
   # Promote a specific deployment
   vercel promote <deployment-url>
   ```

### Database Rollback (Prisma)

**⚠️ Warning:** Database rollbacks are risky. Always test migrations in staging first.

```bash
# Rollback last migration (DESTRUCTIVE)
npx prisma migrate resolve --rolled-back "20231203_migration_name"

# Re-apply if needed
npm run db:deploy
```

### Best Practices for Safe Rollbacks

1. **Keep previous deployment active** (Vercel does this automatically)
2. **Use feature flags** for risky features
3. **Have database backup** ready before major migrations
4. **Monitor error rates** after deployment
5. **Test rollback procedure** in staging

---

## Post-Deployment Monitoring

### Health Check Endpoint

```typescript
// app/api/health/route.ts
export async function GET() {
  const health = await getApplicationHealthDetailed();
  
  return NextResponse.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: health.uptime,
    memory: health.memory,
    redis: health.redis,
    nodeVersion: health.nodeVersion
  });
}
```

### Monitoring Checklist

- [ ] **Application Health:** `/api/health` returns 200
- [ ] **Error Rates:** Check Vercel Analytics or Sentry
- [ ] **Performance:** Monitor Web Vitals (LCP, FID, CLS)
- [ ] **Database:** Check connection pool and query performance
- [ ] **Redis:** Verify connectivity and latency
- [ ] **Stripe Webhooks:** Ensure events are being received

---

## Troubleshooting

### Common Deployment Issues

1. **Build Fails with Prisma Error:**
   ```bash
   # Ensure Prisma Client is generated
   npm run db:generate
   ```

2. **Environment Variables Not Loading:**
   - Check variable names match exactly (case-sensitive)
   - Verify scope (Production vs Preview vs Development)
   - Redeploy after adding variables

3. **CORS Errors in Production:**
   - Verify `CORS_ALLOWED_ORIGINS` includes production domain
   - Check `next.config.ts` headers configuration

4. **Database Connection Timeout:**
   - Verify `DATABASE_URL` is correct
   - Check database firewall allows Vercel IPs
   - Ensure connection pooling is configured

---

## Related Documentation

- [Environment Configuration](./environment-configuration.md)
- [Database Patterns](./database-patterns.md)
- [Performance Optimization](./performance-optimization.md)
- [Security Implementation](./security.md)

---

*Last Updated: December 2025*
