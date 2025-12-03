# Session Management - Core Architecture

## Overview

Session management using cookies and server-side session tracking.

---

## Session Creation

```typescript
export function createSessionId(): string {
  return randomBytes(32).toString('hex');
}

export function setSessionCookie(response: NextResponse, sessionId: string) {
  response.cookies.set('session_id', sessionId, {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}
```

---

## Session Retrieval

```typescript
export function getSessionId(request: NextRequest): string | null {
  const sessionId = request.cookies.get('session_id')?.value;
  
  if (!sessionId) {
    return null;
  }
  
  return sessionId;
}
```

---

## Best Practices

1. Use httpOnly cookies for session IDs
2. Set secure flag in production
3. Implement session expiry
4. Rotate session IDs on login
5. Clear sessions on logout

---

## Related Documentation

- [Authentication System](./authentication-system.md)
- [Security Implementation](./security.md)

---

*Last Updated: December 2025*

