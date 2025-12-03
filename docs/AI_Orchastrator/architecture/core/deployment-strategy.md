# Deployment Strategy - Core Architecture

## Overview

Deployment patterns and strategies for production environments.

---

## Deployment Platforms

### Vercel (Recommended for Next.js)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

**Environment Variables:**
- Set in Vercel dashboard
- Use different values for preview/production

---

## Pre-Deployment Checklist

- [ ] Run tests (`npm test`)
- [ ] Run linter (`npm run lint`)
- [ ] Build successfully (`npm run build`)
- [ ] Database migrations applied
- [ ] Environment variables configured
- [ ] Error tracking enabled (Sentry)
- [ ] Performance monitoring enabled

---

## CI/CD Pipeline

```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
```

---

## Database Migrations

```bash
# Run migrations before deployment
npx prisma migrate deploy
```

---

## Rollback Strategy

1. Keep previous deployment active
2. Use Vercel's instant rollback
3. Have database backup ready
4. Monitor error rates after deployment

---

*Last Updated: December 2025*

