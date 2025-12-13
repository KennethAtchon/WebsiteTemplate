# Session Management - Core Architecture

## Overview

Robust session management system using cookies, localStorage, and headers for tracking user sessions across requests. Sessions are used for CSRF protection, rate limiting, and maintaining state.

**⚠️ Important Distinction:**
- **`session-id`** (this document): Used for CSRF protection and rate limiting (non-authenticated tracking)
- **`firebase-session`** (see [Authentication System](./authentication-system.md)): Used for Firebase authentication in Server Components/Actions

These are **two separate systems**:
- `session-id` = Anonymous session tracking (CSRF, rate limiting)
- `firebase-session` = Authenticated user sessions (SSR authentication)

**Key Features:**
- Dual session storage (server cookies + client localStorage)
- CSRF token binding to sessions
- Rate limiting per session
- Automatic session generation
- Secure cookie configuration

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Server-Side Session Management](#server-side-session-management)
3. [Client-Side Session Management](#client-side-session-management)
4. [Session Lifecycle](#session-lifecycle)
5. [CSRF Token Binding](#csrf-token-binding)
6. [Rate Limiting Integration](#rate-limiting-integration)
7. [Best Practices](#best-practices)

---

## Architecture Overview

### Session Flow Diagram

```
┌────────────────────────────────────────────────────────────┐
│                      Client Side                           │
├────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌────────────────────┐      ┌──────────────────┐         │
│  │  localStorage      │      │  Cookies         │         │
│  │  session-id: xyz   │      │  session-id: xyz │         │
│  └────────┬───────────┘      └────────┬─────────┘         │
│           │                           │                    │
│  ┌────────▼───────────────────────────▼─────────┐         │
│  │   ClientSessionManager                       │         │
│  │   - getSessionId()                           │         │
│  │   - setSessionId()                           │         │
│  │   - clearSession()                           │         │
│  └───────────────────────┬──────────────────────┘         │
│                          │                                 │
└──────────────────────────┼─────────────────────────────────┘
                           │
                           │ Headers: X-Session-ID
                           │
┌──────────────────────────▼─────────────────────────────────┐
│                      Server Side                           │
├────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌────────────────────────────────────────┐                │
│  │  getSessionId(request)                 │                │
│  │  - Check X-Session-ID header           │                │
│  │  - Check session-id cookie             │                │
│  │  - Return sessionId or null            │                │
│  └────────┬───────────────────────────────┘                │
│           │                                                 │
│  ┌────────▼───────────────────────────────┐                │
│  │  Used By:                               │                │
│  │  - CSRF Protection (token binding)      │                │
│  │  - Rate Limiting (per-session limits)   │                │
│  │  - Analytics (session tracking)         │                │
│  └─────────────────────────────────────────┘                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Server-Side Session Management

### Core Session Functions

```typescript
// shared/services/session/session-manager.ts
import { NextRequest } from 'next/server';
import { randomBytes } from 'crypto';

const SESSION_COOKIE_NAME = 'session-id';  // NOT the same as 'firebase-session'!
const SESSION_HEADER_NAME = 'X-Session-ID';

/**
 * Generates a cryptographically secure session ID
 * Format: 64-character hex string (32 bytes)
 */
export function generateSessionId(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Extracts session ID from request
 * Priority: Header > Cookie
 */
export function getSessionId(request: NextRequest): string | null {
  // Check header first (explicit session management)
  const headerSessionId = request.headers.get(SESSION_HEADER_NAME);
  if (headerSessionId) {
    return headerSessionId;
  }

  // Fallback to cookie
  const cookieSessionId = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieSessionId) {
    return cookieSessionId;
  }

  return null;
}

/**
 * Gets existing or creates new session ID
 */
export function getOrCreateSessionId(request: NextRequest): string {
  const existingSessionId = getSessionId(request);
  return existingSessionId || generateSessionId();
}
```

### Setting Session Cookies

```typescript
import { NextResponse } from 'next/server';
import { IS_PRODUCTION } from '@/shared/utils/config/envUtil';

export function setSessionCookie(
  response: NextResponse,
  sessionId: string
): void {
  response.cookies.set('session-id', sessionId, {
    httpOnly: true,              // Prevents JavaScript access (XSS protection)
    secure: IS_PRODUCTION,       // HTTPS only in production
    sameSite: 'strict',          // CSRF protection
    maxAge: 60 * 60 * 24 * 30,  // 30 days
    path: '/',                   // Available across entire site
  });
}
```

### API Route Usage

```typescript
// app/api/csrf/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getOrCreateSessionId } from '@/shared/services/session/session-manager';
import { generateCSRFToken } from '@/shared/services/csrf/csrf-protection';

export async function GET(request: NextRequest) {
  // Get or create session
  const sessionId = getOrCreateSessionId(request);
  
  // Generate CSRF token bound to session
  const csrfToken = generateCSRFToken(sessionId);
  
  // Create response
  const response = NextResponse.json({
    csrfToken,
    expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  });
  
  // Set session cookie if new
  if (!getSessionId(request)) {
    setSessionCookie(response, sessionId);
  }
  
  return response;
}
```

---

## Client-Side Session Management

### ClientSessionManager Class

```typescript
// shared/services/session/session-manager.ts
export class ClientSessionManager {
  private sessionId: string | null = null;

  /**
   * Gets the current session ID, generating one if needed
   * Storage: localStorage for persistence
   */
  getSessionId(): string {
    if (!this.sessionId) {
      // Try to get from localStorage first
      if (typeof window !== 'undefined') {
        this.sessionId = localStorage.getItem('session-id');
      }

      // Generate new one if not found
      if (!this.sessionId) {
        this.sessionId = this.generateClientSessionId();
        if (typeof window !== 'undefined') {
          localStorage.setItem('session-id', this.sessionId);
        }
      }
    }

    return this.sessionId;
  }

  /**
   * Sets a new session ID
   * Useful after logout or session rotation
   */
  setSessionId(sessionId: string): void {
    this.sessionId = sessionId;
    if (typeof window !== 'undefined') {
      localStorage.setItem('session-id', sessionId);
    }
  }

  /**
   * Clears the current session
   * Call on logout
   */
  clearSession(): void {
    this.sessionId = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('session-id');
    }
  }

  /**
   * Generates a client-side session ID using Web Crypto API
   */
  private generateClientSessionId(): string {
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      const array = new Uint8Array(32);
      window.crypto.getRandomValues(array);
      return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
    }

    // Fallback for environments without crypto.getRandomValues
    return Array.from({ length: 64 }, () =>
      Math.floor(Math.random() * 16).toString(16)
    ).join('');
  }
}

// Export singleton for client-side use
export const clientSessionManager = new ClientSessionManager();
```

### Usage in Client Components

```typescript
'use client'

import { clientSessionManager } from '@/shared/services/session/session-manager';

export function MyComponent() {
  const fetchWithSession = async () => {
    const sessionId = clientSessionManager.getSessionId();
    
    const response = await fetch('/api/endpoint', {
      headers: {
        'X-Session-ID': sessionId
      }
    });
    
    return response.json();
  };

  return <button onClick={fetchWithSession}>Fetch Data</button>;
}
```

### Authenticated Fetch Helper

```typescript
// shared/services/api/authenticated-fetch.ts
import { clientSessionManager } from '@/shared/services/session/session-manager';

export async function authenticatedFetch(url: string, options: RequestInit = {}) {
  const user = auth.currentUser;
  const sessionId = clientSessionManager.getSessionId();
  
  // Get Firebase ID token
  const token = user ? await user.getIdToken() : null;
  
  // Merge headers
  const headers = {
    'Content-Type': 'application/json',
    'X-Session-ID': sessionId,
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(options.headers || {})
  };
  
  return fetch(url, {
    ...options,
    headers
  });
}
```

---

## Session Lifecycle

### 1. Session Creation

```mermaid
sequenceDiagram
    participant Client
    participant Server
    participant Storage
    
    Client->>Server: First request (no session)
    Server->>Server: getSessionId() → null
    Server->>Server: generateSessionId()
    Server->>Storage: Store in cookie
    Server-->>Client: Response + Set-Cookie
    Client->>Client: Store in localStorage
```

### 2. Session Persistence

```mermaid
sequenceDiagram
    participant Client
    participant localStorage
    participant Cookies
    participant Server
    
    Client->>localStorage: Retrieve session-id
    Client->>Cookies: Read session-id cookie
    
    Note over Client: Use header if localStorage,<br/>fallback to cookie
    
    Client->>Server: Request + X-Session-ID header
    Server->>Server: getSessionId() → found
    Server-->>Client: Response (no new cookie)
```

### 3. Session Rotation (Login)

```typescript
// After successful login
export async function handleLogin(email: string, password: string) {
  await signInWithEmailAndPassword(auth, email, password);
  
  // Rotate session ID for security
  const newSessionId = generateSessionId();
  clientSessionManager.setSessionId(newSessionId);
  
  // Clear old CSRF tokens
  await fetch('/api/csrf', {
    headers: { 'X-Session-ID': newSessionId }
  });
  
  router.push('/dashboard');
}
```

### 4. Session Clearing (Logout)

```typescript
// On logout
export async function handleLogout() {
  await signOut(auth);
  
  // Clear session
  clientSessionManager.clearSession();
  
  // Clear cookies (if possible)
  document.cookie = 'session-id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
  
  router.push('/sign-in');
}
```

---

## CSRF Token Binding

### Token Generation with Session

```typescript
// shared/services/csrf/csrf-protection.ts
export function generateCSRFToken(sessionId?: string): string {
  const timestamp = Date.now();
  const randomValue = randomBytes(32).toString('hex');
  const payload = `${timestamp}:${randomValue}:${sessionId || ''}`;

  // Create HMAC signature
  const hmac = createHmac('sha256', CSRF_SECRET);
  hmac.update(payload);
  const signature = hmac.digest('hex');

  // Encode as base64
  const token = Buffer.from(`${payload}:${signature}`).toString('base64');
  return token;
}
```

### Token Validation with Session

```typescript
export function validateCSRFToken(token: string, sessionId?: string): boolean {
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const [timestamp, randomValue, tokenSessionId, signature] = decoded.split(':');
    
    // Verify signature
    const payload = `${timestamp}:${randomValue}:${tokenSessionId}`;
    const hmac = createHmac('sha256', CSRF_SECRET);
    hmac.update(payload);
    const expectedSignature = hmac.digest('hex');
    
    if (signature !== expectedSignature) return false;
    
    // Check expiry (24 hours)
    const tokenTime = parseInt(timestamp, 10);
    if (Date.now() - tokenTime > 24 * 60 * 60 * 1000) return false;
    
    // Verify session ID match
    if (sessionId && tokenSessionId !== sessionId) return false;
    
    return true;
  } catch (error) {
    return false;
  }
}
```

### Usage in API Route

```typescript
export async function POST(request: NextRequest) {
  const sessionId = getSessionId(request);
  const csrfToken = await extractCSRFToken(request);
  
  // Validate CSRF token with session binding
  if (!sessionId || !csrfToken || !validateCSRFToken(csrfToken, sessionId)) {
    return NextResponse.json(
      { error: 'CSRF validation failed' },
      { status: 403 }
    );
  }
  
  // Process request
  // ...
}
```

---

## Rate Limiting Integration

### Session-Based Rate Limiting

```typescript
// shared/services/rate-limit/rate-limit-redis.ts
export async function applyRateLimit(request: NextRequest, type: RateLimitType) {
  // Get session ID for rate limiting
  const sessionId = getSessionId(request);
  
  // Build rate limit key
  const key = sessionId 
    ? `session:${sessionId}` 
    : `ip:${getClientIp(request)}`;
  
  const config = RATE_LIMIT_CONFIGS[type];
  const rateLimitKey = `${config.keyPrefix}:${key}`;
  
  // Check rate limit
  const allowed = await checkRateLimit(rateLimitKey, config);
  
  if (!allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429 }
    );
  }
  
  return null;
}
```

**Priority for Rate Limiting:**
1. Session ID (if available)
2. Firebase User ID (if authenticated)
3. IP Address (fallback)

---

## Best Practices

### 1. Use Secure Cookie Configuration

```typescript
// ✅ CORRECT: Secure cookies in production
response.cookies.set('session-id', sessionId, {
  httpOnly: true,         // No JavaScript access
  secure: IS_PRODUCTION,  // HTTPS only
  sameSite: 'strict',    // CSRF protection
  maxAge: 30 * 24 * 60 * 60, // 30 days
});

// ❌ WRONG: Insecure configuration
response.cookies.set('session-id', sessionId, {
  httpOnly: false,  // Vulnerable to XSS
  secure: false,    // Works on HTTP
});
```

### 2. Rotate Sessions on Login

```typescript
// ✅ CORRECT: New session on login
await signInWithEmailAndPassword(auth, email, password);
const newSessionId = generateSessionId();
clientSessionManager.setSessionId(newSessionId);

// ❌ WRONG: Reuse old session (session fixation attack)
await signInWithEmailAndPassword(auth, email, password);
// Keep same session
```

### 3. Clear Sessions on Logout

```typescript
// ✅ CORRECT: Complete session cleanup
await signOut(auth);
clientSessionManager.clearSession();
document.cookie = 'session-id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';

// ❌ WRONG: Partial cleanup
await signOut(auth);
// Session ID still in localStorage
```

### 4. Bind CSRF Tokens to Sessions

```typescript
// ✅ CORRECT: Session-bound tokens
const sessionId = getSessionId(request);
const csrfToken = generateCSRFToken(sessionId);
const isValid = validateCSRFToken(csrfToken, sessionId);

// ❌ WRONG: No session binding (weaker protection)
const csrfToken = generateCSRFToken();
const isValid = validateCSRFToken(csrfToken);
```

### 5. Use Dual Storage (Cookie + localStorage)

```typescript
// ✅ CORRECT: Redundant storage
// Server sets cookie
setSessionCookie(response, sessionId);

// Client stores in localStorage
clientSessionManager.setSessionId(sessionId);

// Client sends via header (from localStorage)
headers: { 'X-Session-ID': sessionId }

// ✅ Server checks both sources
const sessionId = getSessionId(request); // Checks header then cookie
```

---

## Security Considerations

### Session Fixation Prevention

**Attack:** Attacker sets victim's session ID, then waits for victim to log in

**Prevention:**
```typescript
// Rotate session on authentication state change
useEffect(() => {
  if (user) {
    const newSessionId = generateSessionId();
    clientSessionManager.setSessionId(newSessionId);
  }
}, [user]);
```

### Session Hijacking Prevention

**Protections:**
1. httpOnly cookies (prevents XSS)
2. Secure flag (HTTPS only)
3. SameSite=Strict (CSRF protection)
4. Short session expiry (30 days max)

### XSS Protection

```typescript
// ✅ httpOnly cookies prevent JavaScript access
httpOnly: true

// ❌ Don't store sensitive data in localStorage
// localStorage is vulnerable to XSS
localStorage.setItem('auth-token', token); // DON'T DO THIS
```

---

## Testing

```typescript
describe('Session Management', () => {
  it('should generate unique session IDs', () => {
    const id1 = generateSessionId();
    const id2 = generateSessionId();
    expect(id1).not.toBe(id2);
    expect(id1).toHaveLength(64);
  });

  it('should extract session from header', () => {
    const request = new NextRequest('http://localhost', {
      headers: { 'X-Session-ID': 'test-session' }
    });
    expect(getSessionId(request)).toBe('test-session');
  });

  it('should fallback to cookie', () => {
    const request = new NextRequest('http://localhost');
    request.cookies.set('session-id', 'cookie-session');
    expect(getSessionId(request)).toBe('cookie-session');
  });

  it('should rotate session on login', async () => {
    const oldSessionId = clientSessionManager.getSessionId();
    await handleLogin('user@example.com', 'password');
    const newSessionId = clientSessionManager.getSessionId();
    expect(newSessionId).not.toBe(oldSessionId);
  });
});
```

---

## Troubleshooting

### Issue: Session not persisting across requests

**Solution:** Check cookie settings and localStorage
```typescript
// Verify cookie is set
console.log(response.cookies.get('session-id'));

// Verify localStorage
console.log(localStorage.getItem('session-id'));
```

### Issue: CSRF validation failing despite valid token

**Solution:** Ensure session ID matches
```typescript
// Server-side logging
const sessionId = getSessionId(request);
const tokenSessionId = extractSessionFromToken(csrfToken);
console.log({ sessionId, tokenSessionId });
```

### Issue: Sessions not clearing on logout

**Solution:** Clear all storage locations
```typescript
// Complete cleanup
clientSessionManager.clearSession();
document.cookie = 'session-id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
sessionStorage.clear(); // If using sessionStorage
```

---

## Related Documentation

- [Authentication System](./authentication-system.md) - User authentication flows
- [CSRF Protection](./csrf-protection.md) - Detailed CSRF implementation
- [Rate Limiting](./rate-limiting.md) - Session-based rate limiting
- [Security Implementation](./security.md) - Comprehensive security layers

---

*Last Updated: December 2025*

