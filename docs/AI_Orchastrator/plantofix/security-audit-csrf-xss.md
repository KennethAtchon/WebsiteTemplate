# Security Audit: CSRF & XSS Protection + Session Management

**Date:** January 2026  
**Status:** 🔴 Critical Issues Found - Refactor Required

---

## Executive Summary

This audit identifies **critical security vulnerabilities** in the current CSRF protection and session management implementation. The primary issues are:

1. **Client-side session ID generation** - Session IDs can be manipulated by attackers
2. **Session ID trust model** - Server accepts client-provided session IDs via headers
3. **Weak CSRF token binding** - Optional session ID validation weakens protection
4. **XSS vulnerabilities** - Session IDs stored in localStorage (XSS-accessible)
5. **CSP weaknesses** - 'unsafe-inline' and 'unsafe-eval' reduce XSS protection
6. **Ineffective rate limiting** - Uses token substring instead of stable user IDs

---

## Critical Security Issues

### 🔴 Issue #1: Client-Side Session ID Generation

**Location:** `shared/services/session/session-manager.ts` (lines 49-111)

**Problem:**
```typescript
// Client can generate its own session IDs
export class ClientSessionManager {
  private generateClientSessionId(): string {
    // Client generates session ID using browser crypto
    const array = new Uint8Array(32);
    window.crypto.getRandomValues(array);
    return Array.from(array, ...).join("");
  }
}
```

**Security Impact:**
- ❌ Client-generated session IDs can be manipulated
- ❌ No server validation that session ID was server-issued
- ❌ Attackers can create arbitrary session IDs
- ❌ Session IDs stored in localStorage (XSS-accessible)

**Attack Scenario:**
1. Attacker generates predictable session ID
2. Attacker sends requests with their session ID
3. Server accepts it because it checks headers first
4. CSRF token is bound to attacker's session ID

---

### 🔴 Issue #2: Server Accepts Client-Provided Session IDs

**Location:** `shared/services/session/session-manager.ts` (lines 22-36)

**Problem:**
```typescript
export function getSessionId(request: NextRequest): string | null {
  // Checks header FIRST (client-controlled)
  const headerSessionId = request.headers.get(SESSION_HEADER_NAME);
  if (headerSessionId) {
    return headerSessionId; // ❌ Trusts client-provided value
  }
  
  // Only checks cookie as fallback
  const cookieSessionId = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  // ...
}
```

**Security Impact:**
- ❌ Server prioritizes `X-Session-ID` header over httpOnly cookie
- ❌ Headers are client-controlled and easily spoofed
- ❌ httpOnly cookies (XSS-safe) are only checked as fallback
- ❌ Allows session ID hijacking via header manipulation

**Attack Scenario:**
1. Attacker sends request with `X-Session-ID: attacker-controlled-id`
2. Server uses attacker's session ID instead of cookie
3. CSRF token validation uses attacker's session ID
4. Attack succeeds if token matches attacker's session

---

### 🔴 Issue #3: Weak CSRF Token Session Binding

**Location:** `shared/services/csrf/csrf-protection.ts` (lines 40-118)

**Problem:**
```typescript
export function validateCSRFToken(token: string, sessionId?: string): boolean {
  // ...
  
  // Check session ID if provided
  if (sessionId && tokenSessionId !== sessionId) {
    return false; // ❌ Only validates if sessionId is provided
  }
  
  return true; // ❌ Returns true if sessionId is undefined
}
```

**Security Impact:**
- ❌ Session ID validation is optional
- ❌ Token can be validated without session ID match
- ❌ Weakens CSRF protection when session ID is missing
- ❌ Allows token reuse across different sessions

**Attack Scenario:**
1. Attacker obtains valid CSRF token (without session binding)
2. Attacker uses token in cross-site request
3. Server validates token without checking session ID
4. Request succeeds despite being from different session

---

### 🔴 Issue #4: Session IDs in localStorage (XSS Vulnerability)

**Location:** `shared/services/session/session-manager.ts` (lines 55-81)

**Problem:**
```typescript
getSessionId(): string {
  // Stores session ID in localStorage
  if (typeof window !== "undefined") {
    this.sessionId = localStorage.getItem("session-id");
    // ...
    localStorage.setItem("session-id", this.sessionId);
  }
}
```

**Security Impact:**
- ❌ localStorage is accessible via XSS attacks
- ❌ Session IDs can be stolen by malicious scripts
- ❌ No httpOnly protection (unlike cookies)
- ❌ Persists across browser sessions (increases attack window)

**Attack Scenario:**
1. XSS vulnerability in application
2. Malicious script reads `localStorage.getItem("session-id")`
3. Attacker steals session ID
4. Attacker uses session ID to make authenticated requests

---

### 🔴 Issue #5: CSRF Endpoint Accepts Client Session IDs

**Location:** `app/api/csrf/route.ts` (lines 70-75)

**Problem:**
```typescript
async function getHandler(request: NextRequest) {
  // Gets session ID from request (could be client-provided header)
  const existingSessionId = getSessionId(request);
  
  // Creates or uses existing session ID
  const sessionId = getOrCreateSessionId(request);
  const tokenData = getCSRFTokenResponse(sessionId);
  // ...
}
```

**Security Impact:**
- ❌ Endpoint accepts `X-Session-ID` header from client
- ❌ Server generates CSRF token for client-provided session ID
- ❌ No validation that session ID was server-issued
- ❌ Allows token generation for arbitrary session IDs

**Attack Scenario:**
1. Attacker sends `X-Session-ID: attacker-id` header
2. Server generates CSRF token bound to attacker's session ID
3. Attacker uses token with their session ID
4. Server validates token successfully

---

### 🟡 Issue #6: Content Security Policy - Needs Review

**Location:** `middleware.ts` (lines 132-146)

**Current Configuration:**
```typescript
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://js.stripe.com https://apis.google.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  // ... Firebase domains properly configured
  "connect-src 'self' https://api.stripe.com https://www.google-analytics.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://accounts.google.com",
  "frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://www.google.com https://accounts.google.com https://*.firebaseapp.com",
].join("; ");
```

**Potential Security Impact:**
- ⚠️ `'unsafe-inline'` allows inline scripts (XSS risk if not needed)
- ⚠️ `'unsafe-eval'` allows eval() (XSS risk if not needed)
- ⚠️ Reduces effectiveness of CSP for XSS prevention
- ✅ Firebase domains are properly configured
- ✅ Stripe domains are properly configured

**Why These Might Be Necessary:**
- **Next.js**: May require `'unsafe-inline'` for hydration scripts
- **Firebase SDK**: May require `'unsafe-eval'` for some functionality
- **Third-party libraries**: Some may require these directives
- **Development**: May be needed for hot module replacement

**Recommendation:**
1. **Test if they're actually needed:**
   - Remove `'unsafe-inline'` and test Firebase authentication
   - Remove `'unsafe-eval'` and test Firebase operations
   - Check browser console for CSP violations
   - Test in production build (not just development)

2. **If required, use more secure alternatives:**
   - **For inline scripts**: Use nonces (Next.js supports this)
     ```typescript
     // Generate nonce per request
     const nonce = crypto.randomBytes(16).toString('base64');
     "script-src 'self' 'nonce-{nonce}' https://apis.google.com ..."
     ```
   - **For inline styles**: Use hashes
     ```typescript
     "style-src 'self' 'sha256-{hash}' https://fonts.googleapis.com"
     ```

3. **If they must stay:**
   - Document why they're necessary
   - Add comments explaining which service requires them
   - Consider environment-specific CSP (stricter in production)
   - Monitor CSP violations in production

4. **Firebase-specific considerations:**
   - Firebase domains are already properly configured ✅
   - Firebase Authentication should work with nonces
   - Firestore should work without `'unsafe-eval'` in most cases
   - Test each Firebase service individually

**Action Items:**
- [ ] Test removing `'unsafe-inline'` and verify Firebase/Next.js still works
- [ ] Test removing `'unsafe-eval'` and verify Firebase/Next.js still works
- [ ] If required, implement nonces for inline scripts
- [ ] If required, implement hashes for inline styles
- [ ] Document which services require these directives
- [ ] Consider stricter CSP for production environment

---

### 🟡 Issue #7: Ineffective Rate Limiting for Authenticated Users

**Location:** `shared/services/rate-limit/comprehensive-rate-limiter.ts` (lines 365-387)

**Problem:**
```typescript
function getRateLimitKey(request: NextRequest): string {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    // ❌ Uses token substring instead of actual user ID
    return `user:${token.substring(0, 16)}`;
  }
  // ...
}
```

**Security Impact:**
- ⚠️ Rate limit keys change when tokens refresh (same user gets different limits)
- ⚠️ Cannot track abuse across token refreshes
- ⚠️ No proper user identification for rate limiting
- ⚠️ Session ID used for both authenticated and unauthenticated users
- ⚠️ Users can bypass rate limits by waiting for token refresh

**Attack Scenario:**
1. User hits rate limit with current token
2. Token refreshes (happens every hour automatically)
3. User gets new rate limit key (different from previous)
4. User can continue making requests, bypassing rate limits
5. Cannot correlate abuse across token refreshes

**Recommendation:**
- Extract Firebase UID from JWT tokens (decode properly)
- Use Firebase UID for authenticated users (stable identifier)
- Use session ID only for unauthenticated users
- User ID persists across token refreshes (matches auth session lifetime)
- Implement token caching to reduce Firebase Admin API calls

---

## Current Flow Analysis

### Current Session ID Flow (❌ Insecure)

```
1. Client: ClientSessionManager.getSessionId()
   → Generates session ID client-side
   → Stores in localStorage
   
2. Client: Sends request with X-Session-ID header
   → Header contains client-generated session ID
   
3. Server: getSessionId(request)
   → Checks X-Session-ID header FIRST
   → Returns client-provided session ID
   → Falls back to cookie if header missing
   
4. Server: getOrCreateSessionId(request)
   → Uses existing session ID from header
   → OR generates new one if missing
   
5. Server: Sets httpOnly cookie
   → But client already has session ID in localStorage
   → Cookie may not match localStorage value
```

**Problems:**
- Client controls session ID generation
- Server trusts client-provided headers
- Two sources of truth (localStorage + cookie)
- No validation of session ID origin

---

### Current CSRF Token Flow (❌ Insecure)

```
1. Client: Requests /api/csrf
   → Sends X-Session-ID header (client-generated)
   
2. Server: getSessionId(request)
   → Returns client-provided session ID from header
   
3. Server: generateCSRFToken(sessionId)
   → Creates token bound to client's session ID
   
4. Client: Stores token in memory
   → Uses token for subsequent requests
   
5. Server: validateCSRFToken(token, sessionId?)
   → Validates token (session ID optional)
   → May skip session ID validation
```

**Problems:**
- Token bound to client-provided session ID
- Session ID validation is optional
- No guarantee session ID was server-issued

---

## Secure Architecture Design

### ✅ Secure Session ID Flow (Proposed)

```
1. Client: First request (no session)
   → No session ID in localStorage
   → No session ID in cookie
   
2. Server: Detects no session
   → Generates cryptographically secure session ID
   → Sets httpOnly, secure, sameSite: 'strict' cookie
   → Cookie expires in 60 days (long-lived, matches Firebase refresh token)
   → NEVER returns session ID in response body
   
3. Client: Receives response
   → Cookie automatically set by browser
   → JavaScript CANNOT read httpOnly cookie
   → No session ID in localStorage
   → Cookie persists across browser sessions (60 days)
   
4. Client: Subsequent requests
   → Browser automatically sends cookie
   → No X-Session-ID header needed
   → Server reads session ID from cookie ONLY
   → Server refreshes cookie expiration on each request
```

**Key Principles:**
- ✅ Session IDs ONLY generated server-side
- ✅ Session IDs ONLY stored in httpOnly cookies
- ✅ **COOKIES ONLY** - NO headers, NO localStorage, NO response bodies
- ✅ NEVER accept session IDs from headers (including `X-Session-ID`)
- ✅ NEVER return session IDs in response bodies
- ✅ JavaScript cannot access session IDs (XSS protection)
- ✅ Session IDs are long-lived (60 days) to match Firebase refresh token lifetime
- ✅ Cookie expiration refreshed on each request to maintain session

**Transport Method Decision:**
- ✅ **Cookies**: Single, exclusive method for session ID transport
- ❌ **Headers**: Completely removed - not used, not accepted, not trusted
- ❌ **localStorage**: Completely removed - XSS vulnerable
- ❌ **Response Bodies**: Never returned - security risk

---

### ✅ Secure CSRF Token Flow (Proposed)

```
1. Client: Requests /api/csrf
   → Browser automatically sends session cookie
   → NO X-Session-ID header
   
2. Server: getSessionId(request)
   → Reads session ID from httpOnly cookie ONLY
   → Rejects if no cookie present
   → Generates new session if needed
   
3. Server: generateCSRFToken(sessionId)
   → Creates token bound to server-issued session ID
   → Token includes session ID in payload
   
4. Server: Returns token in response body
   → Client stores in memory (NOT localStorage)
   → Token expires after 24 hours
   
5. Client: State-changing request
   → Sends X-CSRF-Token header
   → Browser automatically sends session cookie
   
6. Server: validateCSRFToken(token, sessionId)
   → Extracts session ID from token
   → Validates against session ID from cookie
   → REQUIRES session ID match (not optional)
```

**Key Principles:**
- ✅ CSRF tokens bound to server-issued session IDs
- ✅ Session ID validation is MANDATORY
- ✅ Tokens stored in memory only (not localStorage)
- ✅ Server controls session ID lifecycle

---

### ✅ Secure Rate Limiting Flow (Proposed)

```
1. Authenticated User Request:
   → Authorization: Bearer {token}
   → Server: Extract Firebase UID from token (decode JWT)
   → Rate Limit Key: user:{firebaseUid}
   → UID is stable across token refreshes
   → Token cached for performance (55 minutes)
   
2. Unauthenticated User Request:
   → Browser sends session cookie
   → Server: Extract session ID from cookie
   → Rate Limit Key: session:{sessionId}
   → Session ID is long-lived (60 days)
   
3. Fallback:
   → No session or auth token
   → Rate Limit Key: ip:{clientIp}
   → IP-based limiting
```

**Key Principles:**
- ✅ Firebase UID for authenticated users (stable, persists across token refreshes)
- ✅ Session ID for unauthenticated users (long-lived, 60 days)
- ✅ IP as fallback for anonymous requests
- ✅ User ID matches auth session lifetime (naturally handled by Firebase UID stability)
- ✅ Token caching reduces Firebase Admin API calls
- ✅ Proper abuse tracking across token refreshes

**Benefits:**
- ✅ Stable rate limiting keys prevent bypass via token refresh
- ✅ Better abuse correlation (same user tracked across sessions)
- ✅ Clear separation between authenticated and unauthenticated users
- ✅ User ID naturally persists as long as auth session (Firebase UID is stable)

---

## Refactor Plan

### Phase 1: Remove Client-Side Session Generation

**Files to Modify:**
- `shared/services/session/session-manager.ts`

**Changes:**
1. Remove `ClientSessionManager` class entirely
2. Remove `generateClientSessionId()` method
3. Remove localStorage usage for session IDs
4. Keep only server-side session management functions

**Impact:**
- ✅ No client-side session ID generation
- ✅ Eliminates localStorage XSS vulnerability
- ⚠️ Breaking change: Remove `clientSessionManager` export

---

### Phase 2: Enforce Server-Only Session ID Reading

**Files to Modify:**
- `shared/services/session/session-manager.ts`
- `app/api/csrf/route.ts`
- `shared/services/api/authenticated-fetch.ts`

**Changes:**
1. Modify `getSessionId()` to ONLY read from cookies (NO HEADERS)
2. **CRITICAL**: Remove ALL `X-Session-ID` header support (cookies only)
3. Remove ALL header checks from session extraction
4. Update CSRF endpoint to not accept headers (cookies only)
5. Remove `X-Session-ID` header from authenticated-fetch (cookies only)
6. Remove `SESSION_HEADER_NAME` constant and all header-related code

**Impact:**
- ✅ Server ONLY trusts httpOnly cookies (single method)
- ✅ Headers cannot be used to spoof session IDs (headers ignored)
- ✅ Eliminates dual transport method confusion
- ⚠️ Breaking change: Remove ALL header-based session management

**Decision: Cookies Only**
- We have chosen cookies as the **single, exclusive method**
- Headers are completely removed and will be ignored
- No dual transport methods - cookies only

---

### Phase 3: Strengthen CSRF Token Validation

**Files to Modify:**
- `shared/services/csrf/csrf-protection.ts`
- `shared/middleware/api-route-protection.ts`

**Changes:**
1. Make session ID validation MANDATORY in `validateCSRFToken()`
2. Require session ID parameter (remove optional `?`)
3. Always validate token session ID matches cookie session ID
4. Reject tokens without valid session binding

**Impact:**
- ✅ CSRF tokens must be bound to valid sessions
- ✅ Prevents token reuse across sessions
- ⚠️ Breaking change: Session ID now required for validation

---

### Phase 4: Update Client-Side Code

**Files to Modify:**
- `shared/services/api/authenticated-fetch.ts`
- All components using `clientSessionManager`

**Changes:**
1. Remove `clientSessionManager` imports
2. Remove `X-Session-ID` header from requests
3. Rely on automatic cookie sending
4. Update CSRF token fetching to not send session ID

**Impact:**
- ✅ Client code simplified (no session management)
- ✅ Relies on browser cookie handling
- ⚠️ Breaking change: Remove client session manager usage

---

### Phase 5: Review and Improve Content Security Policy

**Files to Modify:**
- `middleware.ts`

**Current Status:**
- Firebase domains are properly configured ✅
- Stripe domains are properly configured ✅
- `'unsafe-inline'` and `'unsafe-eval'` may be required for Next.js/Firebase

**Changes:**
1. **Test if directives are needed:**
   - Remove `'unsafe-inline'` and test Firebase authentication
   - Remove `'unsafe-eval'` and test Firebase operations
   - Check browser console for CSP violations
   - Test in production build

2. **If required, implement secure alternatives:**
   - Use nonces for inline scripts (Next.js supports this)
   - Use hashes for inline styles
   - Document which services require these directives

3. **If they must stay:**
   - Add comments explaining why they're necessary
   - Consider environment-specific CSP (stricter in production)
   - Monitor CSP violations in production

**Impact:**
- ✅ Better XSS protection (if directives can be removed)
- ✅ More secure if nonces/hashes can be used
- ⚠️ May require code changes for inline scripts/styles
- ⚠️ May need to keep directives if Firebase/Next.js requires them

**Note:** This is lower priority than other issues. Firebase integration may legitimately require these directives. The priority is to verify they're actually needed.

---

## Implementation Checklist

### Critical (Must Fix)
- [ ] Remove `ClientSessionManager` class
- [ ] Remove client-side session ID generation
- [ ] Remove localStorage session ID storage
- [ ] Remove `X-Session-ID` header support
- [ ] Make session ID validation mandatory in CSRF
- [ ] Update `getSessionId()` to only read cookies
- [ ] Remove header from authenticated-fetch
- [ ] Update CSRF endpoint to not accept headers
- [ ] Implement long-lived session IDs (60 days)
- [ ] Extract Firebase UID from tokens for rate limiting
- [ ] Use Firebase UID for authenticated user rate limiting
- [ ] Use session ID for unauthenticated user rate limiting

### Important (Should Fix)
- [ ] Update all components using `clientSessionManager`
- [ ] Add session ID validation tests
- [ ] Add CSRF token binding tests
- [ ] Document secure session flow
- [ ] Review CSP - test if `'unsafe-inline'` and `'unsafe-eval'` are needed for Firebase/Next.js
- [ ] Add rate limiting tests for authenticated users
- [ ] Add rate limiting tests for unauthenticated users
- [ ] Test rate limit key stability across token refreshes
- [ ] Implement token cache cleanup

### Nice to Have
- [ ] Add session expiration handling
- [ ] Add session rotation on sensitive operations
- [ ] Add rate limiting per session (already implemented)
- [ ] Add session activity logging
- [ ] Add rate limiting metrics and monitoring
- [ ] Add user-based rate limit analytics

---

## Testing Requirements

### Unit Tests
- [ ] Session ID generation (server-only)
- [ ] Session ID extraction (cookie-only)
- [ ] CSRF token generation with session binding
- [ ] CSRF token validation with mandatory session check
- [ ] Rejection of client-provided session IDs
- [ ] Firebase UID extraction from JWT tokens
- [ ] Rate limit key generation for authenticated users
- [ ] Rate limit key generation for unauthenticated users
- [ ] Rate limit key stability across token refreshes
- [ ] Token cache functionality

### Integration Tests
- [ ] CSRF token flow end-to-end
- [ ] Session cookie handling
- [ ] Header-based session ID rejection
- [ ] Token validation with session mismatch
- [ ] Rate limiting with authenticated users
- [ ] Rate limiting with unauthenticated users
- [ ] Rate limit persistence across token refreshes
- [ ] Long-lived session cookie expiration

### Security Tests
- [ ] XSS attack simulation (localStorage access)
- [ ] CSRF attack simulation (token reuse)
- [ ] Session ID spoofing attempts
- [ ] Cookie manipulation attempts
- [ ] Rate limit bypass via token refresh
- [ ] Rate limit key manipulation attempts
- [ ] Token cache poisoning attempts

---

## Migration Strategy

### Step 1: Backward Compatibility (Optional)
1. Keep `ClientSessionManager` but mark as deprecated
2. Log warnings when client session IDs are used
3. Prefer cookie-based session IDs when both present

### Step 2: Gradual Migration
1. Update CSRF endpoint first (server-side)
2. Update session manager (server-side)
3. Update client code to remove session manager
4. Remove deprecated code

### Step 3: Validation
1. Test all authentication flows
2. Test CSRF protection
3. Verify no localStorage session IDs
4. Verify no header-based session IDs

---

## Risk Assessment

### High Risk (Fix Immediately)
- Client-side session ID generation
- Header-based session ID acceptance
- Optional session ID validation in CSRF
- Ineffective rate limiting (token substring instead of user ID)

### Medium Risk (Fix Soon)
- localStorage session ID storage
- CSP configuration review (may be necessary for Firebase/Next.js, but should be tested)
- Short-lived session IDs (should be 60 days)

### Low Risk (Monitor)
- Session expiration handling
- Session rotation
- Rate limiting metrics and analytics

---

## References

- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [MDN: HTTP Cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies)
- [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)

---

**Next Steps:**
1. Review this audit with the team
2. Prioritize fixes based on risk assessment
3. Create implementation tickets
4. Begin Phase 1 refactoring

---

*Last Updated: January 2026*
