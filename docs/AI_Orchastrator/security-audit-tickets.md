# Security Audit Tickets

**Date:** 2025-01-27  
**Auditor:** Security Engineer Role  
**Scope:** Full codebase security audit based on security-engineer.md guidelines  
**Status:** Open Issues

---

## Critical Issues (P0)

### SEC-001: CORS Wildcard with Credentials ✅ FIXED
**Severity:** Critical  
**Category:** CORS Configuration  
**Location:** `project/middleware.ts:34,59`  
**Status:** ✅ **COMPLETED** - Fixed on 2025-01-27

**Issue:**
The middleware sets `Access-Control-Allow-Origin` to `origin || "*"` when credentials are enabled. According to CORS specification, you cannot use wildcard (`*`) with `Access-Control-Allow-Credentials: true`.

**Risk:**
- Allows any origin to make authenticated requests
- Bypasses CORS protection
- Enables cross-origin attacks with credentials

**Resolution:**
✅ Removed wildcard fallback - only set origin if explicitly allowed
✅ Updated `handleCorsPreflightRequest` to never use wildcard
✅ Updated `applyCorsHeaders` to never use wildcard
✅ Added security comments documenting the fix
✅ Updated `api-route-protection.ts` to handle custom origins without wildcards

**Files Updated:**
- ✅ `project/middleware.ts` - Fixed wildcard usage in CORS headers
- ✅ `project/shared/middleware/api-route-protection.ts` - Updated CORS handling

---

### SEC-002: CSP Allows Unsafe-Inline and Unsafe-Eval
**Severity:** Critical  
**Category:** Security Headers  
**Location:** `project/middleware.ts:163`

**Issue:**
Content Security Policy includes `'unsafe-inline'` and `'unsafe-eval'` which significantly weakens XSS protection.

**Current Code:**
```typescript
"script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://apis.google.com",
```

**Risk:**
- Allows inline scripts (XSS vulnerability)
- Allows `eval()` and `Function()` (code injection)
- Defeats primary XSS protection mechanism

**Recommendation:**
1. Remove `'unsafe-inline'` and `'unsafe-eval'` if possible
2. Use nonces or hashes for required inline scripts
3. Test thoroughly to ensure Firebase/Stripe/Next.js still work
4. If removal is not possible, document why and add monitoring

**Files to Update:**
- `project/middleware.ts` (line 163)

**Testing Required:**
- Verify Firebase Auth still works
- Verify Stripe payment forms still work
- Verify Next.js hydration still works

---

### SEC-003: Rate Limiting Fails Open ✅ FIXED
**Severity:** Critical  
**Category:** Rate Limiting  
**Location:** `project/shared/services/rate-limit/rate-limit-redis.ts:62`  
**Status:** ✅ **COMPLETED** - Fixed on 2025-01-27

**Issue:**
Rate limiting allows requests to proceed when Redis errors occur (fail-open behavior).

**Risk:**
- DoS attacks succeed when Redis is down
- No protection during infrastructure failures
- Attackers can exploit Redis downtime

**Resolution:**
✅ Changed to fail-secure behavior - block requests when rate limiting unavailable
✅ `checkRateLimit` now returns `false` on error (blocks request)
✅ `checkRateLimitWithDetails` now returns `allowed: false` on error
✅ `applyRateLimit` now returns `503 Service Unavailable` on error
✅ Prevents DoS attacks during Redis outages

**Files Updated:**
- ✅ `project/shared/services/rate-limit/rate-limit-redis.ts` - Fail-secure on errors
- ✅ `project/shared/services/rate-limit/comprehensive-rate-limiter.ts` - Returns 503 on errors

**Recommendation:**
Implement fail-secure behavior with circuit breaker:
```typescript
} catch (error) {
  debugLog.error("Rate limit check failed", { service: "rate-limit", ip }, error);
  
  // Fail secure: Block requests when rate limiting is unavailable
  // Optionally implement circuit breaker pattern
  if (isCircuitBreakerOpen()) {
    return false; // Block request
  }
  
  // Or implement degraded rate limiting (in-memory fallback)
  return checkInMemoryRateLimit(ip);
}
```

**Files to Update:**
- `project/shared/services/rate-limit/rate-limit-redis.ts` (line 62)
- `project/shared/services/rate-limit/comprehensive-rate-limiter.ts` (line 548)

**Considerations:**
- May cause legitimate users to be blocked during outages
- Consider implementing in-memory fallback rate limiting
- Add monitoring/alerting for rate limit failures

---

## High Priority Issues (P1)

### SEC-004: Duplicate CORS Configuration ✅ FIXED
**Severity:** High  
**Category:** CORS Configuration  
**Location:** `project/next.config.ts:51-82`, `project/middleware.ts`  
**Status:** ✅ **COMPLETED** - Fixed on 2025-01-27

**Issue:**
CORS headers are configured in both `next.config.ts` (static headers) and `project/middleware.ts` (dynamic headers). This creates confusion and potential conflicts.

**Risk:**
- Conflicting configurations
- Maintenance burden
- Potential security misconfigurations
- Hardcoded origins in config file

**Resolution:**
✅ Removed static CORS configuration from `next.config.ts`
✅ CORS now handled dynamically in middleware and api-route-protection
✅ Middleware handles preflight (OPTIONS) requests and early validation
✅ API route protection handles per-route custom origins
✅ Single source of truth for CORS logic

**Files Updated:**
- ✅ `project/next.config.ts` - Removed static CORS headers
- ✅ `project/shared/middleware/api-route-protection.ts` - Enhanced to handle custom origins properly

---

### SEC-005: Missing Input Validation in Some API Routes
**Severity:** High  
**Category:** Input Validation  
**Location:** Multiple API routes

**Issue:**
Some API routes manually parse request bodies instead of using validated data from the protection middleware.

**Example:**
```typescript
// project/app/api/admin/orders/route.ts:176
const body: { userId: string; totalAmount: number; status?: string } = await request.json();
```

**Risk:**
- Bypasses middleware validation
- Potential for type confusion attacks
- Inconsistent validation across routes

**Recommendation:**
1. Ensure all routes use `bodySchema` in protection wrapper
2. Use validated data from middleware (if available)
3. Remove manual JSON parsing when schema is provided
4. Audit all API routes to ensure consistent validation

**Files to Audit:**
- `project/app/api/admin/orders/route.ts` (POST, PUT, DELETE handlers)
- `project/app/api/customer/orders/create/route.ts`
- Other routes that manually parse bodies

---

### SEC-006: XSS Risk in dangerouslySetInnerHTML Usage
**Severity:** High  
**Category:** XSS Protection  
**Location:** `project/shared/components/marketing/structured-data.tsx:105`, `project/shared/components/ui/chart.tsx:81`

**Issue:**
`dangerouslySetInnerHTML` is used with sanitization, but the sanitization may not be comprehensive enough.

**Current Code:**
```typescript
// structured-data.tsx
dangerouslySetInnerHTML={{ __html: safeSanitize(jsonLdContent) }}

// chart.tsx
dangerouslySetInnerHTML={{ __html: Object.entries(THEMES).map(...) }}
```

**Risk:**
- If sanitization fails, XSS vulnerability exists
- Chart component uses template literals without sanitization
- JSON-LD content is trusted but should still be validated

**Recommendation:**
1. **For structured-data.tsx:**
   - Ensure `safeSanitize` uses DOMPurify properly
   - Validate JSON-LD structure before sanitization
   - Consider server-side rendering for structured data

2. **For chart.tsx:**
   - Sanitize the generated HTML
   - Use CSS-in-JS or styled-components instead of inline styles
   - Validate theme data structure

**Files to Update:**
- `project/shared/components/marketing/structured-data.tsx` (line 105)
- `project/shared/components/ui/chart.tsx` (line 81)

---

### SEC-007: CSRF Protection May Skip Some Endpoints
**Severity:** High  
**Category:** CSRF Protection  
**Location:** `project/shared/middleware/api-route-protection.ts:167-188`

**Issue:**
CSRF validation only applies to specific endpoint prefixes. If new endpoints are added outside these prefixes, they may not be protected.

**Current Code:**
```typescript
const sensitiveEndpoints = [
  "/api/admin/",
  "/api/customer/",
  "/api/users/",
  "/api/payments/",
];
```

**Risk:**
- New mutation endpoints may not have CSRF protection
- Inconsistent protection across API
- Potential CSRF attacks on unprotected endpoints

**Recommendation:**
1. Default to requiring CSRF for all mutation operations (POST, PUT, PATCH, DELETE)
2. Explicitly opt-out for endpoints that don't need it
3. Add automated tests to ensure all mutation endpoints have CSRF
4. Document which endpoints skip CSRF and why

**Files to Update:**
- `project/shared/middleware/api-route-protection.ts` (lines 167-188)

---

### SEC-008: Error Messages May Leak Sensitive Information
**Severity:** High  
**Category:** Information Disclosure  
**Location:** Multiple API routes

**Issue:**
Error messages may expose internal details, stack traces, or sensitive information to clients.

**Current Code:**
```typescript
// Example from various routes
return createInternalErrorResponse("Failed to update profile", error);
```

**Risk:**
- Stack traces exposed to clients
- Database errors may leak schema information
- Internal system details revealed

**Recommendation:**
1. Sanitize all error messages before sending to client
2. Log detailed errors server-side only
3. Return generic messages to clients
4. Use error codes instead of detailed messages
5. Implement centralized error handling

**Files to Audit:**
- All API routes using `createInternalErrorResponse`
- Ensure error objects are not serialized in responses

---

## Medium Priority Issues (P2)

### SEC-009: Hardcoded Fallback Values in Environment Variables
**Severity:** Medium  
**Category:** Configuration Security  
**Location:** Multiple files

**Issue:**
Some environment variables have hardcoded fallback values that may be insecure in production.

**Examples:**
```typescript
// project/app/api/subscriptions/portal-link/route.ts:37
const projectId = process.env.FIREBASE_PROJECT_ID || "gamma-didiservices";
```

**Risk:**
- Hardcoded secrets/IDs in code
- Different behavior in dev vs production
- Potential for accidental exposure

**Recommendation:**
1. Remove hardcoded fallbacks for sensitive values
2. Fail fast if required environment variables are missing
3. Use different fallbacks for development only
4. Document required environment variables

**Files to Update:**
- `project/app/api/subscriptions/portal-link/route.ts` (line 37)
- Audit all `process.env.* || "fallback"` patterns

---

### SEC-010: Missing Authorization Checks in Some Routes
**Severity:** Medium  
**Category:** Authorization  
**Location:** Various API routes

**Issue:**
Some routes may not verify that users can only access their own resources.

**Example:**
Routes that accept `userId` or resource IDs should verify the authenticated user has permission to access that resource.

**Risk:**
- Users may access other users' data
- Horizontal privilege escalation
- Unauthorized data access

**Recommendation:**
1. Audit all routes that accept resource IDs
2. Ensure routes verify user ownership/authorization
3. Use middleware to extract user context
4. Add authorization checks before data access

**Files to Audit:**
- Routes accepting `userId`, `orderId`, `customerId` parameters
- Admin routes that should verify admin role
- Customer routes that should verify resource ownership

---

### SEC-011: PII Sanitization Disabled in Development
**Severity:** Medium  
**Category:** Data Protection  
**Location:** `project/shared/utils/security/pii-sanitization.ts:129`

**Issue:**
PII sanitization is disabled in development mode, which is fine for development but should be documented and tested.

**Current Code:**
```typescript
if (IS_DEVELOPMENT) {
  return text; // Skip sanitization
}
```

**Risk:**
- Developers may forget PII is logged in development
- Test data may contain real PII
- Accidental PII exposure in development logs

**Recommendation:**
1. Document this behavior clearly
2. Add warnings in development logs when PII is detected
3. Ensure production always sanitizes
4. Add tests to verify production sanitization works

**Files to Update:**
- `project/shared/utils/security/pii-sanitization.ts` (add documentation)

---

### SEC-012: Missing Security Headers in Some Responses
**Severity:** Medium  
**Category:** Security Headers  
**Location:** API route responses

**Issue:**
Some API routes may not include all security headers. The protection middleware adds headers, but need to verify all routes use it.

**Risk:**
- Inconsistent security headers
- Missing protection on some endpoints

**Recommendation:**
1. Audit all API routes to ensure they use protection middleware
2. Verify security headers are added to all responses
3. Add automated tests to check headers

**Files to Audit:**
- All API routes in `project/app/api/`

---

## Low Priority Issues (P3)

### SEC-013: CSP Style-Src Allows Unsafe-Inline
**Severity:** Low  
**Category:** Security Headers  
**Location:** `project/middleware.ts:166`

**Issue:**
CSP allows `'unsafe-inline'` for styles, which is less critical than scripts but still a security concern.

**Current Code:**
```typescript
"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
```

**Risk:**
- CSS injection attacks (less severe than XSS)
- Potential for style-based attacks

**Recommendation:**
1. Consider using nonces for inline styles
2. Move inline styles to external stylesheets where possible
3. Document why unsafe-inline is needed

**Files to Update:**
- `project/middleware.ts` (line 166)

---

### SEC-014: Missing Rate Limit Headers in Some Responses
**Severity:** Low  
**Category:** Rate Limiting  
**Location:** API route responses

**Issue:**
Rate limit headers may not be consistently added to all responses.

**Risk:**
- Clients can't implement proper retry logic
- Inconsistent API behavior

**Recommendation:**
1. Ensure all protected routes include rate limit headers
2. Verify headers are added by middleware
3. Add tests to verify headers

---

### SEC-015: CORS Max-Age Set to 24 Hours
**Severity:** Low  
**Category:** CORS Configuration  
**Location:** `project/middleware.ts:44`

**Issue:**
CORS preflight cache is set to 24 hours, which is reasonable but could be reduced for better security.

**Current Code:**
```typescript
response.headers.set("Access-Control-Max-Age", "86400");
```

**Risk:**
- Long cache time means origin changes take time to propagate
- Less flexibility for security updates

**Recommendation:**
1. Consider reducing to 1 hour (3600) for better flexibility
2. Document the trade-off between performance and security

**Files to Update:**
- `project/middleware.ts` (line 44)

---

## Recommendations Summary

### Immediate Actions (This Week)
1. **SEC-001:** Fix CORS wildcard issue (Critical)
2. **SEC-002:** Review and harden CSP (Critical)
3. **SEC-003:** Implement fail-secure rate limiting (Critical)

### Short Term (This Month)
4. **SEC-004:** Consolidate CORS configuration
5. **SEC-005:** Audit and fix input validation
6. **SEC-006:** Review XSS protection in components
7. **SEC-007:** Improve CSRF protection coverage
8. **SEC-008:** Implement error message sanitization

### Medium Term (Next Quarter)
9. **SEC-009:** Remove hardcoded fallbacks
10. **SEC-010:** Add comprehensive authorization checks
11. **SEC-011:** Improve PII sanitization documentation
12. **SEC-012:** Verify security headers on all routes

### Long Term (Ongoing)
13. **SEC-013:** Harden CSP further
14. **SEC-014:** Ensure consistent rate limit headers
15. **SEC-015:** Optimize CORS cache settings

---

## Testing Recommendations

1. **Penetration Testing:**
   - Test CORS bypass attempts
   - Test XSS injection in all user inputs
   - Test CSRF attacks on all mutation endpoints
   - Test rate limiting bypass attempts

2. **Automated Security Tests:**
   - Add tests for all security middleware
   - Test error message sanitization
   - Test PII sanitization in production mode
   - Test authorization checks

3. **Security Headers Validation:**
   - Use securityheaders.com to test headers
   - Verify CSP doesn't break functionality
   - Test all security headers are present

4. **Code Review:**
   - Review all new API routes for security
   - Verify all routes use protection middleware
   - Check for hardcoded secrets or credentials

---

## Notes

- This audit is based on the security-engineer.md role guidelines
- All issues should be prioritized based on business risk
- Some recommendations may require breaking changes
- Test thoroughly before implementing security changes
- Consider security vs usability trade-offs

---

**Next Steps:**
1. Review and prioritize tickets with team
2. Assign tickets to developers
3. Create implementation plan
4. Schedule security review after fixes
5. Update security documentation
