# Logging & Monitoring - Core Architecture

## Overview

Comprehensive logging and monitoring system using a custom `DebugLogger` class with structured logging, PII sanitization, environment-based log levels, and automatic performance/health monitoring.

**Key Features:**
- Centralized `debugLog` utility with structured context
- PII sanitization for GDPR compliance
- Environment-based log level control (`DEBUG_ENABLED`, `LOG_LEVEL`)
- Specialized logging helpers (API calls, time conversions, component lifecycle)
- Global error handling and application monitoring
- Memory and Redis health checks

---

## Table of Contents

1. [DebugLogger Implementation](#debuglogger-implementation)
2. [Log Levels & Filtering](#log-levels--filtering)
3. [Structured Logging](#structured-logging)
4. [PII Sanitization](#pii-sanitization)
5. [Specialized Logging Helpers](#specialized-logging-helpers)
6. [Application Monitoring](#application-monitoring)
7. [Real Project Examples](#real-project-examples)
8. [Best Practices](#best-practices)

---

## DebugLogger Implementation

### Core Logger Class

**Location:** `project/shared/utils/debug/debug.ts`

```typescript
import { sanitizeObject, sanitizeString } from '../security/pii-sanitization';
import { DEBUG_ENABLED, LOG_LEVEL } from '../config/envUtil';

// Log level hierarchy
const LOG_LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  critical: 4, // Always shown
  timezone: 0,
} as const;

type LogLevel = "info" | "warn" | "error" | "debug" | "timezone" | "critical";

interface DebugContext {
  component?: string;
  function?: string;
  userId?: string;
  requestId?: string;
  service?: string;
  operation?: string;
  [key: string]: any;
}

class DebugLogger {
  private enabled: boolean;
  
  constructor(enabled: boolean = DEBUG_ENABLED) {
    this.enabled = enabled;
  }

  private formatMessage(level: LogLevel, message: string, context?: DebugContext, data?: any): void {
    // Always emit errors regardless of enabled state
    if (!this.enabled && level !== 'error') return;

    // Check if log level should be printed
    const currentLogLevel = getLogLevel();
    if (LOG_LEVELS[level] < LOG_LEVELS[currentLogLevel] && level !== 'error') return;

    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

    // Skip sanitization for error logs to preserve critical debugging info
    const shouldSanitize = level !== 'error';
    const sanitizedMessage = shouldSanitize ? sanitizeString(`${prefix} ${message}`) : `${prefix} ${message}`;
    const sanitizedContext = shouldSanitize && context ? sanitizeObject(context) : context;
    const sanitizedData = shouldSanitize && data ? sanitizeObject(data) : data;

    let logMessage = sanitizedMessage;

    if (sanitizedContext && Object.keys(sanitizedContext).length > 0) {
      const contextStr = Object.entries(sanitizedContext)
        .map(([key, value]) => `${key}=${value}`)
        .join(' ');
      logMessage += ` | ${contextStr}`;
    }

    const logMethod = level === "error" ? console.error :
                     level === "warn" ? console.warn :
                     console.log;

    if (sanitizedData !== undefined) {
      logMethod(logMessage, sanitizedData);
    } else {
      logMethod(logMessage);
    }
  }

  info(message: string, context?: DebugContext, data?: any) {
    this.formatMessage('info', message, context, data);
  }

  warn(message: string, context?: DebugContext, data?: any) {
    this.formatMessage('warn', message, context, data);
  }

  error(message: string, context?: DebugContext, data?: any) {
    this.formatMessage('error', message, context, data);
  }

  debug(message: string, context?: DebugContext, data?: any) {
    this.formatMessage('debug', message, context, data);
  }
}

// Export singleton instance
export const debugLog = new DebugLogger();
export default debugLog;
```

---

## Log Levels & Filtering

### Environment Configuration

```bash
# .env
DEBUG_ENABLED=true
NEXT_PUBLIC_LOG_LEVEL=debug  # debug | info | warn | error
```

### Log Level Hierarchy

```typescript
debug: 0    // Most verbose
info: 1     // General information
warn: 2     // Warning conditions
error: 3    // Error conditions
critical: 4 // Always shown (bypasses all filters)
```

### Runtime Control

```typescript
import { debugLog, setDebugEnabled } from '@/shared/utils/debug';

// Disable logging at runtime (e.g., in tests)
setDebugEnabled(false);

// Check if debug is enabled
if (debugLog.isEnabled()) {
  // Perform expensive logging operations
}
```

---

## Structured Logging

### Basic Usage

```typescript
debugLog.info('User profile updated', {
  service: 'customer-profile',
  operation: 'update',
  userId: user.id
});

// Output:
// [2025-12-03T10:30:45.123Z] [INFO] User profile updated | service=customer-profile operation=update userId=abc123
```

### With Context Data

```typescript
debugLog.info('Processing profile update', {
  service: 'customer-profile',
  operation: 'PUT'
}, {
  fieldsUpdated: ['name', 'email'],
  previousEmail: 'old@example.com',
  newEmail: 'new@example.com'
});

// Output includes context object in expanded format
```

---

## PII Sanitization

### Automatic PII Redaction

The logger automatically sanitizes PII from logs (except error logs for debugging):

```typescript
debugLog.info('User logged in', {
  email: 'user@example.com',
  password: 'secret123',
  creditCard: '4532-1234-5678-9010'
});

// Output (sanitized):
// [INFO] User logged in | email=[REDACTED] password=[REDACTED] creditCard=[REDACTED]
```

### PII Sanitization Implementation

**Location:** `project/shared/utils/security/pii-sanitization.ts`

```typescript
const PII_PATTERNS = {
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
  phone: /\b(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
  ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
  creditCard: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
};

const SENSITIVE_FIELD_NAMES = [
  'password', 'token', 'apiKey', 'secret', 'authorization',
  'creditCard', 'cvv', 'ssn', 'dob', 'pin'
];

export function sanitizeObject(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj;

  const sanitized: any = Array.isArray(obj) ? [] : {};

  for (const [key, value] of Object.entries(obj)) {
    // Redact sensitive fields
    if (SENSITIVE_FIELD_NAMES.some(field => key.toLowerCase().includes(field))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'string') {
      sanitized[key] = sanitizeString(value);
    } else if (typeof value === 'object') {
      sanitized[key] = sanitizeObject(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

export function sanitizeString(str: string): string {
  let sanitized = str;
  for (const [name, pattern] of Object.entries(PII_PATTERNS)) {
    sanitized = sanitized.replace(pattern, `[${name.toUpperCase()}_REDACTED]`);
  }
  return sanitized;
}
```

---

## Specialized Logging Helpers

### 1. API Call Logging

```typescript
debugLog.apiCall(
  'POST',
  '/api/customer/profile',
  'start',
  { userId: user.id }
);

// ... perform API call ...

debugLog.apiCall(
  'POST',
  '/api/customer/profile',
  'success',
  { userId: user.id, duration: '250ms' },
  { fieldsUpdated: 2 }
);
```

**Implementation:**

```typescript
class DebugLogger {
  apiCall(
    method: string,
    url: string,
    status: 'start' | 'success' | 'error',
    context?: DebugContext,
    data?: any
  ) {
    const level = status === 'error' ? 'error' : status === 'success' ? 'info' : 'debug';
    this.formatMessage(
      level as LogLevel,
      `API ${method} ${url} - ${status}`,
      { api: `${method} ${url}`, ...context },
      data
    );
  }
}

// Exported helper
export const logApiCall = (method, url, status, context?, data?) => 
  debugLog.apiCall(method, url, status, context, data);
```

### 2. Time Conversion Logging (Timezone Debugging)

```typescript
debugLog.logTimeConversion(
  'Fetched appointment',
  '2025-12-03T10:00:00Z',
  '2025-12-03T05:00:00-05:00',
  'America/New_York',
  { service: 'scheduling' }
);

// Output:
// 🕐 Fetched appointment: 2025-12-03T10:00:00Z -> 2025-12-03T05:00:00-05:00 (America/New_York)
// { original: ..., converted: ..., timezone: 'America/New_York', userTimezone: 'America/Los_Angeles', ... }
```

**Implementation:**

```typescript
class DebugLogger {
  logTimeConversion(
    operation: string,
    originalTime: string | Date,
    convertedTime: string | Date,
    timezone?: string,
    context?: DebugContext
  ) {
    const timezoneInfo = timezone ? ` (${timezone})` : '';
    this.timezone(
      `${operation}: ${originalTime} -> ${convertedTime}${timezoneInfo}`,
      context,
      {
        original: originalTime,
        converted: convertedTime,
        timezone,
        userTimezone: this.getUserTimezone(),
        timezoneOffset: this.getTimezoneOffset()
      }
    );
  }

  private getUserTimezone(): string {
    return typeof Intl !== 'undefined' ? 
      Intl.DateTimeFormat().resolvedOptions().timeZone : 'Unknown';
  }
}
```

### 3. Component Lifecycle Logging

```typescript
debugLog.componentLifecycle(
  'UserProfile',
  'mounted',
  { userId: '123' },
  { component: 'UserProfile' }
);

debugLog.componentLifecycle(
  'UserProfile',
  'updated',
  { changes: ['name', 'email'] }
);

// Output:
// [DEBUG] Component UserProfile - mounted | component=UserProfile
// [DEBUG] Component UserProfile - updated
```

### 4. Grouped Logs

```typescript
debugLog.group('Order Processing', () => {
  debugLog.info('Validating order items');
  debugLog.info('Calculating totals');
  debugLog.info('Creating Stripe session');
});

// Output:
// 🔍 Order Processing
//   [INFO] Validating order items
//   [INFO] Calculating totals
//   [INFO] Creating Stripe session
```

---

## Application Monitoring

### Global Error Handling & Health Checks

**Location:** `project/shared/utils/system/app-initialization.ts`

```typescript
import { debugLog } from '../debug';
import getRedisConnection from '@/shared/services/db/redis';

export function initializeApp() {
  // Install global error handlers
  installGlobalErrorHandlers();

  // Set up process monitoring
  setupProcessMonitoring();

  // Set up graceful shutdown
  setupGracefulShutdown();
}
```

### Process Monitoring (Memory & Redis)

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
        rssMB,
        alertCooldownMinutes: 5
      });
    }

    // Redis health check
    const redisHealth = await getRedisHealth();
    if (redisHealth.status === 'disconnected') {
      systemLogger.redis('warn', 'Redis connection issues detected', 'health-check', redisHealth);
    } else if (redisHealth.pingTime > 100) {
      systemLogger.redis('warn', 'High Redis latency detected', 'latency-check', {
        pingTime: redisHealth.pingTime
      });
    }
  }, 60000); // Check every minute
}
```

### Redis Health Check

```typescript
async function getRedisHealth() {
  try {
    const redis = getRedisConnection();

    const pingStart = Date.now();
    await redis.ping();
    const pingTime = Date.now() - pingStart;

    const info = await redis.info();
    // Parse memory, clients, keyspace metrics...

    return {
      status: 'connected',
      pingTime,
      metrics: { /* parsed metrics */ }
    };
  } catch (error) {
    return {
      status: 'disconnected',
      error: error.message
    };
  }
}
```

### Application Health Endpoint

```typescript
// app/api/health/route.ts
import { getApplicationHealthDetailed } from '@/shared/utils/system/app-initialization';

export async function GET() {
  const health = await getApplicationHealthDetailed();
  
  return NextResponse.json({
    status: health.status,
    timestamp: health.timestamp,
    uptime: health.uptime,
    memory: health.memory,
    redis: health.redis,
    nodeVersion: health.nodeVersion
  });
}
```

---

## Real Project Examples

### 1. API Route Logging (Customer Profile)

**Location:** `project/app/api/customer/profile/route.ts`

```typescript
export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const { user } = authResult;

    // Fetch user profile from database
    const profile = await prisma.user.findUnique({
      where: { firebaseUid: user.firebaseUser.uid }
    });

    return NextResponse.json({
      success: true,
      data: { user: profile }
    });
  } catch (error) {
    debugLog.error('Failed to fetch customer profile', {
      service: 'profile',
      operation: 'GET'
    }, error);

    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { user } = authResult;
  const body = await request.json();

  debugLog.info('Processing profile update', {
    service: 'customer-profile',
    operation: 'PUT',
    userId: user.userId
  }, {
    fieldsProvided: Object.keys(body)
  });

  // ... validation and update logic ...

  debugLog.info('Profile updated successfully', {
    service: 'customer-profile',
    operation: 'PUT',
    userId: user.userId,
    duration: `${Date.now() - startTime}ms`
  });

  return NextResponse.json({ success: true, data: { user: updatedUser } });
}
```

### 2. Stripe Payment Logging

**Location:** `project/features/payments/services/stripe-checkout.ts`

```typescript
export async function createStripeCheckoutSession(params: CreateCheckoutParams) {
  try {
    debugLog.info('Creating Stripe checkout session', {
      service: 'stripe-checkout',
      operation: 'createSession',
      type: params.type
    }, {
      userId: params.userId,
      itemCount: params.type === 'order' ? params.orderItems?.length : 1
    });

    const session = await stripe.checkout.sessions.create({
      mode: params.type === 'subscription' ? 'subscription' : 'payment',
      // ... session config ...
    });

    debugLog.info('Stripe session created successfully', {
      service: 'stripe-checkout',
      operation: 'createSession',
      sessionId: session.id
    });

    return { sessionId: session.id, url: session.url };
  } catch (error) {
    debugLog.error('Failed to create Stripe checkout session', {
      service: 'stripe-checkout',
      operation: 'createSession',
      type: params.type
    }, error);

    throw error;
  }
}
```

### 3. Admin Dashboard Logging

**Location:** `project/features/admin/components/dashboard/dashboard-view.tsx`

```typescript
const fetchData = async (url: string, serviceName: string) => {
  try {
    const response = await authenticatedFetchJson(url);

    if (!response.ok) {
      throw new Error(`Failed to fetch ${serviceName}`);
    }

    const json = await response.json();

    debugLog.info(`Successfully fetched ${serviceName} data`, {
      service: 'admin-dashboard',
      operation: 'fetchData',
      endpoint: url
    });

    return json.data || json;
  } catch (error) {
    debugLog.error(`Failed to fetch ${serviceName} data`, {
      service: 'admin-dashboard',
      operation: 'fetchData',
      endpoint: url
    }, error);

    throw error;
  }
};
```

---

## Best Practices

### 1. Use Structured Context

```typescript
// ✅ GOOD: Structured context
debugLog.info('Order created', {
  service: 'orders',
  operation: 'create',
  orderId: order.id,
  userId: user.id
});

// ❌ BAD: Unstructured message
debugLog.info(`Order ${order.id} created for user ${user.id}`);
```

### 2. Never Log Sensitive Data

```typescript
// ✅ GOOD: Omit sensitive fields
debugLog.info('User authenticated', {
  userId: user.id,
  email: user.email // Will be sanitized automatically
});

// ❌ BAD: Logging passwords or tokens
debugLog.info('Login attempt', {
  email: email,
  password: password // DON'T DO THIS (even with sanitization)
});
```

### 3. Use Appropriate Log Levels

```typescript
// DEBUG: Detailed debugging information
debugLog.debug('Parsing request body', { bodyLength: body.length });

// INFO: General information
debugLog.info('User logged in', { userId: user.id });

// WARN: Warning conditions
debugLog.warn('Rate limit approaching', { requests: 90, limit: 100 });

// ERROR: Error conditions
debugLog.error('Database connection failed', { service: 'prisma' }, error);
```

### 4. Monitor Performance

```typescript
const startTime = Date.now();
const result = await expensiveOperation();
const duration = Date.now() - startTime;

if (duration > 1000) {
  debugLog.warn('Slow operation detected', {
    operation: 'expensiveOperation',
    duration: `${duration}ms`
  });
}
```

### 5. Group Related Logs

```typescript
debugLog.group('Payment Processing', () => {
  debugLog.info('Validating payment details');
  debugLog.info('Creating Stripe session');
  debugLog.info('Saving order to database');
});
```

### 6. Use Service + Operation Pattern

```typescript
// Consistent pattern for all logs
debugLog.info('Action completed', {
  service: 'feature-name',     // What service/feature
  operation: 'specificAction', // What specific action
  ...additionalContext
});
```

---

## Integration with External Tools

### Sentry Error Tracking

```typescript
import * as Sentry from '@sentry/nextjs';

debugLog.error('Payment failed', {
  service: 'stripe',
  operation: 'charge'
}, error);

// Also send to Sentry for tracking
Sentry.captureException(error, {
  tags: { service: 'stripe', operation: 'charge' }
});
```

### Custom Metrics (Datadog, New Relic)

```typescript
import { sendMetric } from '@/shared/services/metrics';

const startTime = Date.now();
await operation();
const duration = Date.now() - startTime;

// Log for debugging
debugLog.info('Operation completed', { duration: `${duration}ms` });

// Send metric to monitoring service
sendMetric('operation.duration', duration, {
  operation: 'createOrder',
  status: 'success'
});
```

---

## Troubleshooting

### Logs Not Appearing

1. Check `DEBUG_ENABLED` is set to `true`
2. Check `LOG_LEVEL` is not filtering out logs
3. Verify logs aren't being sanitized incorrectly

### Too Many Logs

1. Increase `LOG_LEVEL` from `debug` to `info` or `warn`
2. Use `debugLog.group()` to collapse related logs
3. Add conditional logging for expensive operations

### PII Appearing in Logs

1. Verify `pii-sanitization.ts` patterns are comprehensive
2. Add field names to `SENSITIVE_FIELD_NAMES` array
3. Test sanitization with sample data

---

## Related Documentation

- [Error Handling](./error-handling.md)
- [Performance Optimization](./performance-optimization.md)
- [Security Implementation](./security.md)

---

*Last Updated: December 2025*
