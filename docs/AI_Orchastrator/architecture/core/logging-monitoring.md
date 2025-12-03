# Logging & Monitoring - Core Architecture

## Overview

Application logging and monitoring strategies for debugging, performance tracking, and error detection.

---

## Logging Utilities

```typescript
export const debugLog = {
  info(message: string, context?: Record<string, any>, data?: any) {
    console.log(`[INFO] ${message}`, { ...context, data });
  },
  
  warn(message: string, context?: Record<string, any>, data?: any) {
    console.warn(`[WARN] ${message}`, { ...context, data });
  },
  
  error(message: string, context?: Record<string, any>, error?: unknown) {
    console.error(`[ERROR] ${message}`, { ...context, error });
  }
};
```

---

## Structured Logging

```typescript
debugLog.info('User created', {
  service: 'user-service',
  action: 'createUser',
  userId: user.id
});
```

---

## Performance Monitoring

```typescript
const start = Date.now();
await operation();
const duration = Date.now() - start;

if (duration > 1000) {
  debugLog.warn('Slow operation detected', {
    operation: 'fetchData',
    duration: `${duration}ms`
  });
}
```

---

## Best Practices

1. Use structured logging with context
2. Never log sensitive data (passwords, tokens)
3. Monitor slow operations
4. Set up error tracking (Sentry, Datadog)
5. Use appropriate log levels

---

## Related Documentation

- [Error Handling](./error-handling.md)
- [Performance Optimization](./performance-optimization.md)

---

*Last Updated: December 2025*

