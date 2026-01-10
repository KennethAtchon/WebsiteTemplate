# Security Refactor Plan: CSRF & Session Management

**Status:** Ready for Implementation  
**Priority:** 🔴 Critical  
**Estimated Time:** 6-8 hours

---

## Overview

This document provides a step-by-step implementation plan to fix critical security vulnerabilities in CSRF protection and session management. The refactor ensures:

1. ✅ Session IDs are ONLY generated server-side
2. ✅ Session IDs are ONLY stored in httpOnly cookies
3. ✅ Server NEVER accepts client-provided session IDs
4. ✅ CSRF tokens are MANDATORY bound to server-issued session IDs
5. ✅ JavaScript cannot access session IDs (XSS protection)
6. ✅ Session IDs are long-lived (60 days) to match Firebase refresh token lifetime
7. ✅ Rate limiting uses Firebase UID for authenticated users (stable identifier)
8. ✅ Rate limiting uses session ID for unauthenticated users

### 🔒 Session ID Transport Method Decision

**Decision: Cookies ONLY (No Headers)**

We have chosen **httpOnly cookies** as the **single, exclusive method** for passing session IDs. This decision is final and non-negotiable.

**Why Cookies:**
- ✅ **XSS Protection**: httpOnly cookies cannot be accessed by JavaScript
- ✅ **Automatic Handling**: Browser automatically sends cookies with requests
- ✅ **Security**: SameSite attribute provides CSRF protection
- ✅ **Standard Practice**: Industry-standard for session management
- ✅ **No Client Code**: No need for client-side session management

**Why NOT Headers:**
- ❌ **XSS Vulnerable**: Headers can be read/manipulated by JavaScript
- ❌ **Client-Controlled**: Headers are easily spoofed by attackers
- ❌ **Manual Management**: Requires client-side code to send headers
- ❌ **Security Risk**: Allows session ID hijacking via header manipulation

**Implementation Rule:**
- ✅ **ONLY** read session IDs from httpOnly cookies
- ❌ **NEVER** read session IDs from headers (including `X-Session-ID`)
- ❌ **NEVER** accept client-provided session IDs
- ❌ **NEVER** return session IDs in response bodies

---

## Phase 1: Refactor Session Manager (Server-Only)

### File: `shared/services/session/session-manager.ts`

**Current Issues:**
- Client-side session ID generation
- localStorage storage
- Header-based session ID acceptance (❌ REMOVING - using cookies only)
- Dual transport methods (headers + cookies) causing confusion

**Changes Required:**

```typescript
// REMOVE: ClientSessionManager class (lines 49-115)
// REMOVE: clientSessionManager export (line 115)
// REMOVE: generateClientSessionId() method

// MODIFY: getSessionId() to ONLY read from cookies (NO HEADERS)
export function getSessionId(request: NextRequest): string | null {
  // CRITICAL: ONLY check httpOnly cookie - NEVER check headers
  // Headers are client-controlled and can be spoofed
  const cookieSessionId = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieSessionId) {
    return cookieSessionId;
  }
  
  // No session ID found - return null (do NOT check headers)
  return null;
}

// KEEP: generateSessionId() - server-side only
export function generateSessionId(): string {
  return randomBytes(32).toString("hex");
}

// KEEP: getOrCreateSessionId() - but ensure it only uses cookies
export function getOrCreateSessionId(request: NextRequest): string {
  const existingSessionId = getSessionId(request);
  return existingSessionId || generateSessionId();
}

// ADD: Helper to set session cookie in response
export function setSessionCookie(
  response: NextResponse,
  sessionId: string,
  options?: {
    maxAge?: number;
    secure?: boolean;
    sameSite?: "strict" | "lax" | "none";
    longLived?: boolean; // NEW: Enable long-lived sessions (60 days)
  }
): void {
  const {
    longLived = false,
    maxAge = longLived
      ? 60 * 24 * 60 * 60  // 60 days for long-lived (matches Firebase refresh token)
      : 24 * 60 * 60,      // 24 hours for regular sessions
    secure = shouldUseSecureCookies(),
    sameSite = "strict",
  } = options || {};

  response.cookies.set(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true, // JavaScript cannot read (XSS protection)
    secure, // HTTPS only in production
    sameSite, // CSRF protection
    maxAge,
    path: "/",
  });
}

// ADD: Helper to refresh session cookie (extend lifetime)
export function refreshSessionCookie(
  response: NextResponse,
  sessionId: string,
  options?: {
    longLived?: boolean;
  }
): void {
  setSessionCookie(response, sessionId, {
    ...options,
    longLived: options?.longLived ?? true, // Default to long-lived
  });
}
```

**Action Items:**
1. Delete `ClientSessionManager` class (lines 49-111)
2. Delete `clientSessionManager` export (line 115)
3. **CRITICAL**: Remove ALL header checks from `getSessionId()` (lines 23-27)
   - Remove `X-Session-ID` header reading
   - Remove `SESSION_HEADER_NAME` constant usage
   - Ensure function ONLY reads from cookies
4. Add `setSessionCookie()` helper function with long-lived support
5. Add `refreshSessionCookie()` helper function
6. Remove any header-related constants or imports
7. Update imports if needed

**Validation:**
- ✅ Verify `getSessionId()` has ZERO header-related code
- ✅ Verify no `X-Session-ID` or `SESSION_HEADER_NAME` references remain
- ✅ Verify function ONLY reads from `request.cookies`

---

## Phase 2: Update CSRF Endpoint

### File: `app/api/csrf/route.ts`

**Current Issues:**
- Accepts `X-Session-ID` header (❌ REMOVING - cookies only)
- Uses `getOrCreateSessionId()` which may use headers (❌ FIXING - cookies only)
- Dual transport methods causing security vulnerabilities

**Changes Required:**

```typescript
async function getHandler(request: NextRequest) {
  try {
    const isSameOrigin = isSameOriginRequest(request);

    // Reject cross-origin requests
    if (!isSameOrigin) {
      // ... existing rejection logic ...
      return NextResponse.json(/* ... */, { status: 403 });
    }

    // CRITICAL: Get session ID from cookie ONLY (NO HEADER SUPPORT)
    // Headers are client-controlled and can be spoofed - we ONLY trust cookies
    const existingSessionId = getSessionId(request);
    
    // Generate new session ID if needed (server-side only)
    const sessionId = existingSessionId || generateSessionId();
    
    // Generate CSRF token bound to session ID
    const tokenData = getCSRFTokenResponse(sessionId);

    const response = NextResponse.json(tokenData, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });

    // Set httpOnly cookie if new session (use long-lived for persistence)
    if (!existingSessionId) {
      setSessionCookie(response, sessionId, { longLived: true });
    } else {
      // Refresh existing session cookie to extend lifetime
      refreshSessionCookie(response, sessionId);
    }

    return response;
  } catch (error) {
    // ... existing error handling ...
  }
}
```

**Action Items:**
1. **CRITICAL**: Remove ALL `X-Session-ID` header usage (cookies only)
2. Use `getSessionId()` (cookie-only) instead of `getOrCreateSessionId()`
3. Use `setSessionCookie()` helper with long-lived option for new sessions
4. Use `refreshSessionCookie()` to extend existing session lifetime
5. Ensure session ID is always server-generated
6. Verify no header reading code remains in this file

**Validation:**
- ✅ No `X-Session-ID` header references in file
- ✅ No `SESSION_HEADER_NAME` constant usage
- ✅ Only cookie-based session ID reading

---

## Phase 3: Strengthen CSRF Token Validation

### File: `shared/services/csrf/csrf-protection.ts`

**Current Issues:**
- Session ID validation is optional
- Token can be validated without session ID

**Changes Required:**

```typescript
// MODIFY: Make session ID validation MANDATORY
export function validateCSRFToken(
  token: string,
  sessionId: string // Remove optional ? - make required
): boolean {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");

    if (parts.length !== 4) {
      debugLog.debug(
        "CSRF token validation failed - Invalid token format",
        { service: "csrf-protection" },
        { partsLength: parts.length }
      );
      return false;
    }

    const [timestamp, randomValue, tokenSessionId, signature] = parts;
    const payload = `${timestamp}:${randomValue}:${tokenSessionId}`;

    // Verify signature
    const hmac = createHmac("sha256", csrfSecret);
    hmac.update(payload);
    const expectedSignature = hmac.digest("hex");

    if (signature !== expectedSignature) {
      debugLog.debug("CSRF token validation failed - Signature mismatch", {
        service: "csrf-protection",
      });
      return false;
    }

    // Check expiry
    const tokenTime = parseInt(timestamp, 10);
    if (Date.now() - tokenTime > TOKEN_EXPIRY) {
      debugLog.debug(
        "CSRF token validation failed - Token expired",
        { service: "csrf-protection" },
        {
          tokenTime,
          currentTime: Date.now(),
          expiry: TOKEN_EXPIRY,
        }
      );
      return false;
    }

    // MANDATORY: Session ID validation (no longer optional)
    if (!sessionId) {
      debugLog.debug(
        "CSRF token validation failed - Session ID required",
        { service: "csrf-protection" }
      );
      return false;
    }

    if (tokenSessionId !== sessionId) {
      debugLog.debug(
        "CSRF token validation failed - Session ID mismatch",
        { service: "csrf-protection" },
        {
          expected: sessionId,
          actual: tokenSessionId,
        }
      );
      return false;
    }

    debugLog.debug("CSRF token validation successful", {
      service: "csrf-protection",
    });
    return true;
  } catch (error) {
    debugLog.error(
      "CSRF token validation error",
      { service: "csrf-protection" },
      error
    );
    return false;
  }
}

// MODIFY: requireCSRFToken to always require session ID
export async function requireCSRFToken(
  request: NextRequest,
  sessionId: string // Remove optional ? - make required
): Promise<boolean> {
  const method = request.method.toUpperCase();

  // Skip CSRF validation for safe methods
  if (["GET", "HEAD", "OPTIONS"].includes(method)) {
    return true;
  }

  // Require session ID for state-changing operations
  if (!sessionId) {
    debugLog.debug(
      "CSRF validation failed - Session ID required",
      { service: "csrf-protection" }
    );
    return false;
  }

  const token = await extractCSRFToken(request);
  
  if (!token) {
    debugLog.debug("CSRF validation failed - No token found in request", {
      service: "csrf-protection",
    });
    return false;
  }

  // Session ID is now required (not optional)
  const isValid = validateCSRFToken(token, sessionId);
  
  return isValid;
}

// MODIFY: getCSRFTokenResponse to require session ID
export function getCSRFTokenResponse(sessionId: string) { // Remove optional ?
  const token = generateCSRFToken(sessionId);
  return {
    csrfToken: token,
    expires: new Date(Date.now() + TOKEN_EXPIRY).toISOString(),
  };
}
```

**Action Items:**
1. Remove `?` from `sessionId` parameter in `validateCSRFToken()`
2. Add explicit check for missing session ID
3. Remove `?` from `sessionId` parameter in `requireCSRFToken()`
4. Remove `?` from `sessionId` parameter in `getCSRFTokenResponse()`
5. Update all call sites to provide session ID

---

## Phase 4: Update API Route Protection

### File: `shared/middleware/api-route-protection.ts`

**Current Issues:**
- May pass undefined session ID to CSRF validation

**Changes Required:**

```typescript
async function validateCSRF(
  request: NextRequest,
  pathname: string
): Promise<NextResponse | null> {
  const sensitiveEndpoints = [
    "/api/admin/",
    "/api/customer/",
    "/api/users/",
    "/api/payments/",
  ];
  const isSensitiveEndpoint = sensitiveEndpoints.some((endpoint) =>
    pathname.startsWith(endpoint)
  );

  // Skip CSRF for GET requests and non-sensitive endpoints
  if (
    request.method === "GET" ||
    !isSensitiveEndpoint ||
    pathname.endsWith("/csrf")
  ) {
    return null;
  }

  // Get session ID from cookie ONLY
  const sessionId = getSessionId(request);
  
  // Require session ID for CSRF validation
  if (!sessionId) {
    return new NextResponse(
      JSON.stringify({
        error: "Session required for CSRF validation",
        code: "SESSION_REQUIRED",
      }),
      {
        status: 403,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  // Session ID is now required (not optional)
  const isValidCSRF = await requireCSRFToken(request, sessionId);
  if (!isValidCSRF) {
    return new NextResponse(
      JSON.stringify({
        error: "CSRF token validation failed",
        code: "CSRF_TOKEN_INVALID",
      }),
      {
        status: 403,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  return null;
}
```

**Action Items:**
1. Add explicit session ID check before CSRF validation
2. Return error if session ID is missing
3. Pass session ID (not optional) to `requireCSRFToken()`

---

## Phase 5: Update Client-Side Code

### File: `shared/services/api/authenticated-fetch.ts`

**Current Issues:**
- Uses `clientSessionManager` (to be removed)
- Sends `X-Session-ID` header (❌ REMOVING - cookies only)
- Manual header management instead of automatic cookie handling

**Changes Required:**

```typescript
// REMOVE: clientSessionManager import
// import { clientSessionManager } from "@/shared/services/session/session-manager";

// MODIFY: getCSRFToken to not send session ID
async function getCSRFToken(): Promise<string> {
  // Return cached token if still valid
  if (csrfTokenCache && csrfTokenCache.expires > new Date()) {
    return csrfTokenCache.token;
  }

  // Request CSRF token (browser automatically sends session cookie)
  // CRITICAL: NO X-Session-ID header - cookies only!
  const response = await fetch("/api/csrf", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      // ❌ REMOVED: "X-Session-ID" header - using cookies only
    },
    credentials: "include", // CRITICAL: Automatically sends httpOnly cookies
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch CSRF token: ${response.status}`);
  }

  const tokenData = await response.json();

  csrfTokenCache = {
    token: tokenData.csrfToken,
    expires: new Date(tokenData.expires),
  };

  return csrfTokenCache.token;
}

// MODIFY: authenticatedFetch to not send session ID header
export async function authenticatedFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("User not authenticated");
  }

  const token = await user.getIdToken();
  
  // REMOVE: const sessionId = clientSessionManager.getSessionId();

  const headers = {
    ...DEFAULT_HEADERS,
    Authorization: `Bearer ${token}`,
    // REMOVE: "X-Session-ID": sessionId,
    ...options.headers,
  } as Record<string, string>;

  // Add CSRF token for state-changing requests
  const method = options.method || "GET";
  const needsToken = needsCSRFToken(method);

  if (needsToken) {
    try {
      // REMOVE: sessionId parameter
      const csrfToken = await getCSRFToken();
      headers["X-CSRF-Token"] = csrfToken;
    } catch (error) {
      debugLog.error(
        "Failed to get CSRF token",
        { service: "auth-fetch" },
        error
      );
      throw new Error("Failed to get CSRF token");
    }
  }

  // ... rest of function unchanged ...
}
```

**Action Items:**
1. Remove `clientSessionManager` import
2. **CRITICAL**: Remove ALL `X-Session-ID` header usage (cookies only)
3. Remove session ID parameter from `getCSRFToken()` (not needed - cookies auto-sent)
4. Rely on automatic cookie sending via `credentials: "include"`
5. Verify no header-related code remains

**Validation:**
- ✅ No `X-Session-ID` header in any fetch requests
- ✅ No `clientSessionManager` imports
- ✅ All requests use `credentials: "include"` for automatic cookie sending

---

## Phase 6: Search and Remove Client Session Manager Usage

**Files to Check:**
- All files importing `clientSessionManager`
- All files importing `ClientSessionManager`

**Action Items:**
1. Search codebase for `clientSessionManager` usage
2. Remove all imports
3. Remove all usage
4. Verify no references remain

**Command to find usages:**
```bash
grep -r "clientSessionManager" project/
grep -r "ClientSessionManager" project/
```

---

## Phase 7: Update Tests

### Files to Update:
- `__tests__/unit/middleware/api-route-protection.test.ts`
- `__tests__/integration/api-security.test.ts`
- Any other tests using session management

**Changes Required:**
1. Remove `ClientSessionManager` mocks
2. Update tests to use cookie-based sessions
3. Remove header-based session ID tests
4. Add tests for cookie-only session extraction
5. Add tests for mandatory session ID validation

---

## Phase 8: Update Documentation

### Files to Update:
- `docs/AI_Orchastrator/architecture/core/security.md`
- `docs/AI_Orchastrator/architecture/core/authentication.md`
- `docs/AI_Orchastrator/architecture/core/api.md`

**Changes Required:**
1. Update session management documentation
2. Remove client-side session management references
3. Document cookie-only session flow
4. Update CSRF protection documentation
5. Add security best practices
6. Document long-lived session strategy (60 days)
7. Document rate limiting improvements

---

## Phase 9: Improve Rate Limiting with Proper User ID Extraction

### File: `shared/services/rate-limit/comprehensive-rate-limiter.ts`

**Current Issues:**
- Uses token substring instead of actual Firebase UID
- No proper user ID extraction from JWT
- Rate limiting keys change when tokens refresh (same user gets different limits)
- No differentiation between authenticated and unauthenticated users
- Cannot track abuse across token refreshes

**Changes Required:**

```typescript
// ADD: Import Firebase admin for token verification
import { adminAuth } from "@/shared/services/firebase/admin";

// ADD: Extract Firebase UID from token (with caching)
const tokenCache = new Map<string, { uid: string; expires: number }>();

async function extractUserIdFromToken(
  token: string
): Promise<string | null> {
  try {
    // Check cache first
    const cached = tokenCache.get(token);
    if (cached && cached.expires > Date.now()) {
      return cached.uid;
    }

    // Verify and decode token
    const decodedToken = await adminAuth.verifyIdToken(token);
    const uid = decodedToken.uid;

    // Cache for token lifetime (tokens expire in ~1 hour)
    tokenCache.set(token, {
      uid,
      expires: Date.now() + 55 * 60 * 1000, // 55 minutes
    });

    return uid;
  } catch (error) {
    debugLog.error(
      "Failed to extract user ID from token",
      { service: "rate-limiter" },
      error
    );
    return null;
  }
}

// MODIFY: getRateLimitKey to properly extract user IDs (now async)
async function getRateLimitKey(request: NextRequest): Promise<string> {
  // Try to get user ID from Authorization header (if authenticated)
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    if (token && token.length > 10) {
      // Extract actual Firebase UID from token
      const userId = await extractUserIdFromToken(token);
      if (userId) {
        // Use Firebase UID for authenticated users
        // This persists across token refreshes (UID is stable)
        return `user:${userId}`;
      }
    }
  }

  // Get session ID using session manager (for unauthenticated users)
  const sessionId = getSessionId(request);
  if (sessionId) {
    return `session:${sessionId}`;
  }

  // Fallback to IP-based limiting
  const ip = getClientIp(request);
  return `ip:${ip}`;
}

// MODIFY: applyRateLimit to be async and use proper user ID
export async function applyRateLimit(
  request: NextRequest,
  customType?: RateLimitType,
  customConfig?: { window?: number; maxRequests?: number; keyPrefix?: string }
): Promise<NextResponse | null> {
  try {
    // Get rate limit key (now async)
    const rateLimitKey = await getRateLimitKey(request);
    const securityIp = getSecurityIp(request);
    const pathname = new URL(request.url).pathname;

    // Determine rate limit type
    const limitType = customType || determineRateLimitType(pathname);
    const baseConfig = getRateLimitConfig(limitType);
    const config = customConfig || {
      window: baseConfig.window,
      maxRequests: baseConfig.maxRequests,
      keyPrefix: baseConfig.keyPrefix,
    };

    // ... rest of function unchanged ...
  }
}

// MODIFY: applyUserBasedRateLimit to extract user ID properly
export async function applyUserBasedRateLimit(
  request: NextRequest,
  userId?: string, // Optional - will extract from token if not provided
  limitType?: RateLimitType
): Promise<NextResponse | null> {
  // Extract user ID from token if not provided
  if (!userId) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      userId = await extractUserIdFromToken(token) || undefined;
    }
  }

  // ... rest of function unchanged ...
}

// ADD: Cleanup function for token cache (prevent memory leaks)
export function cleanupTokenCache(): void {
  const now = Date.now();
  for (const [token, data] of tokenCache.entries()) {
    if (data.expires <= now) {
      tokenCache.delete(token);
    }
  }
}

// Call cleanup periodically (e.g., every 10 minutes)
// This should be called from a background job or middleware
```

**Key Benefits:**
- ✅ Stable rate limiting keys for authenticated users (Firebase UID doesn't change)
- ✅ User ID persists across token refreshes (matches auth session lifetime)
- ✅ Proper separation: user ID for authenticated, session ID for unauthenticated
- ✅ Better abuse tracking (can correlate across sessions for same user)
- ✅ Token caching reduces Firebase Admin API calls

**Action Items:**
1. Add `extractUserIdFromToken()` function with caching
2. Make `getRateLimitKey()` async
3. Update `applyRateLimit()` to await key extraction
4. Update `applyUserBasedRateLimit()` to extract user ID if not provided
5. Update all call sites to handle async rate limiting
6. Add token cache cleanup function
7. Integrate cache cleanup into background job or middleware

**Files to Update:**
- `shared/services/rate-limit/comprehensive-rate-limiter.ts`
- All files calling `applyRateLimit()` (must handle async)
- All files calling `applyUserBasedRateLimit()` (must handle async)
- Background job or middleware for cache cleanup

---

## Implementation Order

### Step 1: Server-Side Changes (Non-Breaking)
1. ✅ Phase 1: Refactor Session Manager (with long-lived support)
2. ✅ Phase 2: Update CSRF Endpoint (with long-lived sessions)
3. ✅ Phase 3: Strengthen CSRF Validation
4. ✅ Phase 4: Update API Route Protection
5. ✅ Phase 9: Improve Rate Limiting (can be done in parallel)

**Why First:** These changes are server-side only and maintain backward compatibility temporarily.

### Step 2: Client-Side Changes (Breaking)
6. ✅ Phase 5: Update Client-Side Code
7. ✅ Phase 6: Remove Client Session Manager

**Why Second:** These changes break client code, so do after server is ready.

### Step 3: Testing & Documentation
8. ✅ Phase 7: Update Tests
9. ✅ Phase 8: Update Documentation

**Why Last:** Ensure everything works before documenting.

---

## Rollback Plan

If issues arise:

1. **Keep old code commented** during refactor
2. **Feature flag** for new session management (optional)
3. **Gradual rollout** - test on staging first
4. **Monitor logs** for session-related errors

---

## Validation Checklist

After implementation, verify:

- [ ] No `ClientSessionManager` in codebase
- [ ] No `clientSessionManager` imports
- [ ] **CRITICAL**: No `X-Session-ID` headers anywhere in codebase (cookies only)
- [ ] No localStorage session ID storage
- [ ] Session IDs **ONLY** in httpOnly cookies (no headers, no localStorage)
- [ ] All `getSessionId()` calls only read from cookies
- [ ] No `SESSION_HEADER_NAME` or `X-Session-ID` constants remain
- [ ] Session IDs persist for 60 days (long-lived)
- [ ] CSRF validation requires session ID
- [ ] Rate limiting uses Firebase UID for authenticated users
- [ ] Rate limiting uses session ID for unauthenticated users
- [ ] User ID extraction works correctly from JWT tokens
- [ ] Rate limit keys are stable across token refreshes
- [ ] Token cache cleanup is implemented
- [ ] All tests passing
- [ ] Documentation updated

---

## Testing Strategy

### Manual Testing
1. Clear all cookies and localStorage
2. Make first request (should create session cookie)
3. Verify cookie is httpOnly (cannot read via JavaScript)
4. Verify cookie has 60-day expiration (long-lived)
5. Request CSRF token (should work with cookie)
6. Make POST request with CSRF token (should succeed)
7. Try to send fake session ID in header (should be completely ignored - cookies only)
8. Verify no code attempts to read session ID from headers
8. Try to validate CSRF token without session (should fail)
9. Test rate limiting with authenticated user (should use Firebase UID)
10. Test rate limiting with unauthenticated user (should use session ID)
11. Verify rate limit keys don't change when token refreshes

### Automated Testing
1. Unit tests for session manager
2. Unit tests for CSRF validation
3. Integration tests for full flow
4. Security tests for attack scenarios

---

## Estimated Timeline

- **Phase 1-4 (Server):** 2-3 hours
- **Phase 5-6 (Client):** 1-2 hours
- **Phase 7 (Tests):** 1 hour
- **Phase 8 (Docs):** 30 minutes
- **Phase 9 (Rate Limiting):** 1-2 hours
- **Testing & Validation:** 1 hour

**Total:** 6-8 hours

---

## Risk Mitigation

### High Risk Areas
1. **Breaking client code** - Test thoroughly before deployment
2. **Session loss** - Ensure cookie is set correctly
3. **CSRF token failures** - Monitor error logs

### Mitigation Strategies
1. Deploy to staging first
2. Monitor error rates
3. Have rollback plan ready
4. Test with real browsers (not just automated tests)

---

*Last Updated: January 2026*
