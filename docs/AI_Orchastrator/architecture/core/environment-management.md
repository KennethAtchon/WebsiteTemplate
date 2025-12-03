# Environment Management - Core Architecture

## Overview

Environment variable management for different deployment environments.

---

## Environment Variables

```bash
# .env.local
DATABASE_URL="postgresql://..."
FIREBASE_API_KEY="..."
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

---

## Configuration

```typescript
// utils/config/envUtil.ts
export const APP_ENV = process.env.NODE_ENV || 'development';
export const IS_PRODUCTION = APP_ENV === 'production';
export const IS_DEVELOPMENT = APP_ENV === 'development';

export const DATABASE_URL = process.env.DATABASE_URL!;
export const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY!;
export const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY!;
```

---

## Best Practices

1. Never commit `.env.local` to version control
2. Use `NEXT_PUBLIC_` prefix for client-side variables
3. Validate required environment variables at startup
4. Use different keys for development and production

---

*Last Updated: December 2025*

