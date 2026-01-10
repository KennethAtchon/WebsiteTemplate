# CSRF & Session Removal Refactor Plan

**Status:** Ready for Implementation  
**Priority:** 🔴 Critical  
**Estimated Time:** 4-6 hours  
**Breaking Changes:** Yes (project not released yet)

---

## Problem Statement

We're conflating two different concepts:
1. **User sessions** (authenticated) - Firebase already handles this
2. **Anonymous visitor tracking** - currently called "sessions" but misleading

The current implementation:
- Uses "session IDs" for both authenticated and unauthenticated users
- Stores session IDs in httpOnly cookies
- Binds CSRF tokens to session IDs
- Creates confusion between Firebase sessions and our custom sessions
- Adds unnecessary complexity

---

## Core Principles

1. **No more session IDs** - Remove the concept entirely
2. **CSRF only for authenticated users** - Bind to Firebase UID via encrypted token
3. **Unauthenticated users** - No CSRF needed, just IP-based rate limiting
4. **Centralized fetch** - All fetch calls use `safeFetch` or wrappers around it

---

## New Architecture

### Authenticated Requests
- **Authentication:** Firebase JWT token
- **CSRF Protection:** Encrypted token bound to Firebase UID
- **Rate Limiting:** Firebase UID (stable across token refreshes)
- **Fetch:** Use `authenticatedFetch()` → wraps `safeFetch()`

### Unauthenticated Requests
- **Authentication:** None
- **CSRF Protection:** None (not needed for public endpoints)
- **Rate Limiting:** IP address
- **Fetch:** Use `publicFetch()` → wraps `safeFetch()`

---

## Phase 1: Refactor CSRF Token System

### Current State
- CSRF tokens bind to session ID
- Session ID stored in httpOnly cookie
- Token format: `base64(timestamp:random:sessionId:signature)`
- HMAC-based validation

### New State
- CSRF tokens bind to Firebase UID
- No cookies needed
- Token format: `encrypted(timestamp:random:firebaseUID)`
- AES-256-GCM encryption

### Implementation

**File: `shared/services/csrf/csrf-protection.ts`**

Replace entire file with:

```typescript
import { NextRequest } from "next/server";
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
import { debugLog } from "@/shared/utils/debug";
import { CSRF_SECRET } from "@/shared/utils/config/envUtil";

const TOKEN_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

/**
 * Generates encrypted CSRF token bound to Firebase UID
 * Uses AES-256-GCM for authenticated encryption
 */
export function generateCSRFToken(firebaseUID: string): string {
  const timestamp = Date.now().toString();
  const randomValue = randomBytes(16).toString("hex");
  const payload = `${timestamp}:${randomValue}:${firebaseUID}`;
  
  // Encrypt payload with AES-256-GCM
  const iv = randomBytes(12); // 96-bit IV for GCM
  const cipher = createCipheriv(
    "aes-256-gcm",
    Buffer.from(CSRF_SECRET, "hex"),
    iv
  );
  
  let encrypted = cipher.update(payload, "utf8", "hex");
  encrypted += cipher.final("hex");
  
  const authTag = cipher.getAuthTag();
  
  // Format: iv:encrypted:authTag (all hex)
  const token = `${iv.toString("hex")}:${encrypted}:${authTag.toString("hex")}`;
  return Buffer.from(token).toString("base64url");
}

/**
 * Validates and decrypts CSRF token, returns true if valid
 */
export function validateCSRFToken(
  token: string,
  expectedUID: string
): boolean {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [ivHex, encryptedHex, authTagHex] = decoded.split(":");
    
    if (!ivHex || !encryptedHex || !authTagHex) {
      debugLog.debug("CSRF token validation failed - Invalid format", {
        service: "csrf-protection",
      });
      return false;
    }
    
    const iv = Buffer.from(ivHex, "hex");
    const encrypted = Buffer.from(encryptedHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    
    // Decrypt payload
    const decipher = createDecipheriv(
      "aes-256-gcm",
      Buffer.from(CSRF_SECRET, "hex"),
      iv
    );
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, undefined, "utf8");
    decrypted += decipher.final("utf8");
    
    const [timestamp, _randomValue, firebaseUID] = decrypted.split(":");
    
    // Validate expiry
    const tokenTime = parseInt(timestamp, 10);
    if (Date.now() - tokenTime > TOKEN_EXPIRY) {
      debugLog.debug("CSRF token validation failed - Token expired", {
        service: "csrf-protection",
      });
      return false;
    }
    
    // Validate Firebase UID match
    if (firebaseUID !== expectedUID) {
      debugLog.debug("CSRF token validation failed - UID mismatch", {
        service: "csrf-protection",
      });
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

/**
 * Extracts CSRF token from request headers
 */
export async function extractCSRFToken(
  request: NextRequest
): Promise<string | null> {
  // Check X-CSRF-Token header
  const headerToken = request.headers.get("X-CSRF-Token");
  if (headerToken && headerToken.trim()) {
    return headerToken.trim();
  }

  // Check for token in JSON body
  const contentType = request.headers.get("content-type");
  if (contentType?.includes("application/json")) {
    try {
      const clonedRequest = request.clone();
      const body = await clonedRequest.json();
      return body._token || body.csrfToken || null;
    } catch {
      // If we can't parse JSON, token not found in body
    }
  }

  return null;
}

/**
 * Middleware helper to validate CSRF for authenticated users
 */
export async function requireCSRFToken(
  request: NextRequest,
  firebaseUID: string
): Promise<boolean> {
  const method = request.method.toUpperCase();
  
  // Skip CSRF validation for safe methods
  if (["GET", "HEAD", "OPTIONS"].includes(method)) {
    return true;
  }
  
  const token = await extractCSRFToken(request);
  if (!token) {
    debugLog.debug("CSRF validation failed - No token found", {
      service: "csrf-protection",
    });
    return false;
  }
  
  return validateCSRFToken(token, firebaseUID);
}

/**
 * API route helper to get CSRF token response
 */
export function getCSRFTokenResponse(firebaseUID: string) {
  const token = generateCSRFToken(firebaseUID);
  return {
    csrfToken: token,
    expires: new Date(Date.now() + TOKEN_EXPIRY).toISOString(),
  };
}
```

**Update: `shared/utils/config/envUtil.ts`**

Add CSRF secret export (should be 32 bytes hex string):

```typescript
export const CSRF_SECRET = getEnvVar("CSRF_SECRET", true);
```

**Update: `example.env`**

Add:

```
# CSRF Secret (32 bytes hex, generate with: openssl rand -hex 32)
CSRF_SECRET=your-32-byte-hex-string-here
```

---

## Phase 2: Update CSRF Endpoint

**File: `app/api/csrf/route.ts`**

Replace entire file with:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getCSRFTokenResponse } from "@/shared/services/csrf/csrf-protection";
import { withUserProtection } from "@/shared/middleware/api-route-protection";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import { debugLog } from "@/shared/utils/debug";

/**
 * CSRF Token API
 * Returns CSRF tokens for AUTHENTICATED users only
 * Unauthenticated users don't need CSRF protection
 */
async function getHandler(request: NextRequest) {
  try {
    // Require authentication
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      debugLog.debug("CSRF token request rejected - not authenticated", {
        service: "csrf-api",
      });
      return NextResponse.json(
        {
          error: "Authentication required",
          code: "AUTH_REQUIRED",
          message: "CSRF tokens are only available for authenticated users.",
        },
        { status: 401 }
      );
    }
    
    const { uid } = authResult;
    
    // Generate CSRF token bound to Firebase UID
    const tokenData = getCSRFTokenResponse(uid);
    
    debugLog.debug("CSRF token generated for user", {
      service: "csrf-api",
    });

    return NextResponse.json(tokenData, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (error) {
    debugLog.error("CSRF token generation error", { service: "csrf-api" }, error);
    return NextResponse.json(
      { error: "Failed to generate CSRF token" },
      { status: 500 }
    );
  }
}

// Require authentication but skip CSRF (can't require CSRF to get CSRF token)
export const GET = withUserProtection(getHandler, {
  rateLimitType: "auth",
  skipCSRF: true,
});
```

---

## Phase 3: Update API Route Protection

**File: `shared/middleware/api-route-protection.ts`**

Update the `validateCSRF` function:

```typescript
/**
 * Validates CSRF token for authenticated endpoints
 */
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
  
  // Skip CSRF for GET requests, non-sensitive endpoints, and CSRF endpoint
  if (
    request.method === "GET" ||
    !isSensitiveEndpoint ||
    pathname.endsWith("/csrf")
  ) {
    return null;
  }
  
  // Extract Firebase UID from Authorization header
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new NextResponse(
      JSON.stringify({
        error: "Authentication required for CSRF validation",
        code: "AUTH_REQUIRED",
      }),
      {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
  
  try {
    const token = authHeader.substring(7);
    const decodedToken = await adminAuth.verifyIdToken(token);
    const firebaseUID = decodedToken.uid;
    
    // Validate CSRF token against Firebase UID
    const isValidCSRF = await requireCSRFToken(request, firebaseUID);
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
  } catch (error) {
    debugLog.error(
      "CSRF validation error",
      { service: "api-route-protection" },
      error
    );
    return new NextResponse(
      JSON.stringify({
        error: "Invalid authentication token",
        code: "INVALID_TOKEN",
      }),
      {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
```

Remove `getSessionId` import since it's no longer needed.

---

## Phase 4: Delete Session Manager

**Files to delete:**
- `shared/services/session/session-manager.ts`

**Files to update (remove session manager imports):**
- `shared/middleware/api-route-protection.ts`
- `shared/services/rate-limit/comprehensive-rate-limiter.ts`
- Any other files importing session manager

---

## Phase 5: Update Rate Limiting

**File: `shared/services/rate-limit/comprehensive-rate-limiter.ts`**

Remove session manager import and update `getRateLimitKey`:

```typescript
// REMOVE: import { getSessionId } from "@/shared/services/session/session-manager";

/**
 * Gets rate limit key (Firebase UID for authenticated, IP for unauthenticated)
 */
async function getRateLimitKey(request: NextRequest): Promise<string> {
  // Try to get Firebase UID from Authorization header
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    if (token && token.length > 10) {
      // Extract actual Firebase UID from token
      const userId = await extractUserIdFromToken(token);
      if (userId) {
        // Use Firebase UID for authenticated users (stable across token refreshes)
        return `user:${userId}`;
      }
    }
  }
  
  // Unauthenticated: use IP-based rate limiting
  const ip = getClientIp(request);
  return `ip:${ip}`;
}
```

---

## Phase 6: Centralize Fetch with SafeFetch

### Create Unified Fetch Module

**File: `shared/services/api/fetch.ts`** (new file)

```typescript
import { auth } from "@/shared/services/firebase/config";
import { safeFetch, SafeFetchOptions } from "./safe-fetch";
import { debugLog } from "@/shared/utils/debug";

const DEFAULT_HEADERS = {
  "Content-Type": "application/json",
} as const;

const DEFAULT_TIMEOUT = 10000; // 10 seconds

// CSRF token cache (only for authenticated users)
let csrfTokenCache: { token: string; expires: Date } | null = null;

/**
 * Gets a valid CSRF token for authenticated users
 */
async function getCSRFToken(): Promise<string> {
  // Return cached token if still valid
  if (csrfTokenCache && csrfTokenCache.expires > new Date()) {
    return csrfTokenCache.token;
  }
  
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User not authenticated");
  }
  
  const token = await user.getIdToken();
  
  const response = await safeFetch("/api/csrf", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch CSRF token: ${response.status}`);
  }
  
  const data = await response.json();
  csrfTokenCache = {
    token: data.csrfToken,
    expires: new Date(data.expires),
  };
  
  return csrfTokenCache.token;
}

/**
 * Clears CSRF token cache
 */
function clearCSRFToken(): void {
  csrfTokenCache = null;
}

/**
 * Checks if request needs CSRF protection
 */
function needsCSRFToken(method: string): boolean {
  const upperMethod = method.toUpperCase();
  return !["GET", "HEAD", "OPTIONS"].includes(upperMethod);
}

/**
 * Authenticated fetch with Firebase token and CSRF protection
 * Uses safeFetch internally for timeout and retry logic
 */
export async function authenticatedFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User not authenticated");
  }
  
  const token = await user.getIdToken();
  const headers: Record<string, string> = {
    ...DEFAULT_HEADERS,
    Authorization: `Bearer ${token}`,
    ...options.headers as Record<string, string>,
  };
  
  // Add CSRF token for state-changing requests
  const method = options.method || "GET";
  if (needsCSRFToken(method)) {
    try {
      const csrfToken = await getCSRFToken();
      headers["X-CSRF-Token"] = csrfToken;
      
      debugLog.debug(
        "Added CSRF token to request",
        { service: "authenticated-fetch" },
        { method, hasToken: true }
      );
    } catch (error) {
      debugLog.error(
        "Failed to get CSRF token",
        { service: "authenticated-fetch" },
        error
      );
      throw new Error("Failed to get CSRF token");
    }
  }
  
  const safeFetchOptions: SafeFetchOptions = {
    ...options,
    headers,
    timeout: DEFAULT_TIMEOUT,
    retryAttempts: 2,
    retryOn: (error: Error) => {
      // Don't retry on auth or CSRF errors
      if (
        error.message.includes("not authenticated") ||
        error.message.includes("CSRF token")
      ) {
        return false;
      }
      return true; // Retry on network errors and 5xx
    },
    validateResponse: (_response: Response) => true,
    logRequests: true,
  };
  
  try {
    const response = await safeFetch(url, safeFetchOptions);
    
    // Handle CSRF token invalidation
    if (response.status === 403) {
      try {
        const errorData = await response.clone().json();
        if (errorData.code === "CSRF_TOKEN_INVALID") {
          clearCSRFToken();
          throw new Error("CSRF token invalid. Please retry your request.");
        }
      } catch {
        // If we can't parse error, continue with original response
      }
    }
    
    return response;
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    
    // Don't retry on auth/CSRF errors
    if (
      err.message.includes("not authenticated") ||
      err.message.includes("CSRF token")
    ) {
      throw err;
    }
    
    throw err;
  }
}

/**
 * Authenticated fetch with JSON response parsing
 */
export async function authenticatedFetchJson<T = unknown>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await authenticatedFetch(url, options);
  
  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `HTTP ${response.status}`;
    
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.error || errorMessage;
    } catch {
      errorMessage = response.statusText || errorMessage;
    }
    
    throw new Error(errorMessage);
  }
  
  const jsonData = await response.json();
  
  // Auto-unwrap standardized API responses
  if (
    jsonData &&
    typeof jsonData === "object" &&
    "data" in jsonData &&
    Object.keys(jsonData).length <= 2 &&
    (Object.keys(jsonData).length === 1 || "meta" in jsonData)
  ) {
    return jsonData.data as T;
  }
  
  return jsonData as T;
}

/**
 * Public fetch for unauthenticated requests
 * No CSRF protection (not needed for public endpoints)
 * Uses safeFetch for timeout and retry logic
 */
export async function publicFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  return safeFetch(url, {
    ...options,
    headers: {
      ...DEFAULT_HEADERS,
      ...options.headers,
    },
    timeout: DEFAULT_TIMEOUT,
    retryAttempts: 2,
    logRequests: true,
  });
}

/**
 * Public fetch with JSON response parsing
 */
export async function publicFetchJson<T = unknown>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await publicFetch(url, options);
  
  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `HTTP ${response.status}`;
    
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.error || errorMessage;
    } catch {
      errorMessage = response.statusText || errorMessage;
    }
    
    throw new Error(errorMessage);
  }
  
  return response.json();
}
```

---

## Phase 7: Update Existing Fetch Calls

### Update `shared/services/api/authenticated-fetch.ts`

**Option 1: Delete the file and update all imports**

```bash
# Find all files importing from authenticated-fetch
grep -r "from.*authenticated-fetch" project/
```

Update imports:

```typescript
// OLD
import { authenticatedFetch, authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";

// NEW
import { authenticatedFetch, authenticatedFetchJson } from "@/shared/services/api/fetch";
```

**Option 2: Keep file as re-export (for gradual migration)**

```typescript
// shared/services/api/authenticated-fetch.ts
export { 
  authenticatedFetch, 
  authenticatedFetchJson,
  publicFetch,
  publicFetchJson
} from "./fetch";
```

### Update Plain Fetch Calls

**Files to update:**

1. `features/contact/components/contact-form.tsx`
```typescript
// OLD
const response = await fetch("/api/shared/contact-messages", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-timezone": timezone,
  },
  body: JSON.stringify(formData),
});

// NEW
import { publicFetch } from "@/shared/services/api/fetch";

const response = await publicFetch("/api/shared/contact-messages", {
  method: "POST",
  headers: {
    "x-timezone": timezone,
  },
  body: JSON.stringify(formData),
});
```

2. Any other files using plain `fetch()` for API calls

---

## Phase 8: Update Tests

**Files to update:**

1. `__tests__/integration/api-security.test.ts`
   - Remove session manager mocks
   - Update CSRF tests to use Firebase UID
   - Add encrypted CSRF token tests

2. `__tests__/unit/middleware/api-route-protection.test.ts`
   - Remove session manager mocks
   - Update CSRF validation tests

---

## Phase 9: Update Documentation

**Files to update:**

1. `docs/AI_Orchastrator/architecture/core/security.md`
   - Remove session ID references
   - Document new CSRF system
   - Document fetch centralization

2. `docs/AI_Orchastrator/architecture/core/api.md`
   - Update API security documentation
   - Document fetch utilities

---

## Implementation Checklist

### Preparation
- [ ] Generate CSRF secret: `openssl rand -hex 32`
- [ ] Add CSRF_SECRET to environment variables
- [ ] Backup current code (git commit)

### Phase 1: CSRF System
- [ ] Update `shared/services/csrf/csrf-protection.ts`
- [ ] Update `shared/utils/config/envUtil.ts`
- [ ] Update `example.env`
- [ ] Test CSRF token generation/validation

### Phase 2: CSRF Endpoint
- [ ] Update `app/api/csrf/route.ts`
- [ ] Test endpoint requires authentication
- [ ] Test token generation for authenticated users

### Phase 3: API Protection
- [ ] Update `shared/middleware/api-route-protection.ts`
- [ ] Remove session manager import
- [ ] Test CSRF validation with Firebase UID

### Phase 4: Session Manager
- [ ] Delete `shared/services/session/session-manager.ts`
- [ ] Remove all session manager imports
- [ ] Verify no compilation errors

### Phase 5: Rate Limiting
- [ ] Update `shared/services/rate-limit/comprehensive-rate-limiter.ts`
- [ ] Remove session manager import
- [ ] Update getRateLimitKey to use Firebase UID or IP only
- [ ] Test rate limiting for authenticated users
- [ ] Test rate limiting for unauthenticated users

### Phase 6: Centralized Fetch
- [ ] Create `shared/services/api/fetch.ts`
- [ ] Implement authenticatedFetch, authenticatedFetchJson
- [ ] Implement publicFetch, publicFetchJson
- [ ] Test all fetch utilities

### Phase 7: Migrate Fetch Calls
- [ ] Update `shared/services/api/authenticated-fetch.ts` (re-export)
- [ ] Find and update all plain fetch calls
- [ ] Update contact form
- [ ] Update any other components using fetch
- [ ] Test all updated components

### Phase 8: Tests
- [ ] Update integration tests
- [ ] Update unit tests
- [ ] Remove session manager mocks
- [ ] Add new CSRF tests
- [ ] Verify all tests pass

### Phase 9: Documentation
- [ ] Update security documentation
- [ ] Update API documentation
- [ ] Document new fetch utilities
- [ ] Update architecture diagrams

---

## Validation Checklist

After implementation:

- [ ] No session manager references in codebase
- [ ] No session cookie usage
- [ ] CSRF tokens encrypted with AES-256-GCM
- [ ] CSRF tokens bound to Firebase UID
- [ ] CSRF only required for authenticated endpoints
- [ ] Rate limiting uses Firebase UID for authenticated users
- [ ] Rate limiting uses IP for unauthenticated users
- [ ] All fetch calls use safeFetch wrappers
- [ ] All tests passing
- [ ] Documentation updated

---

## Benefits

✅ **Clearer separation**: User sessions (Firebase) vs anonymous tracking (none)  
✅ **Less complexity**: No session cookie management  
✅ **Better security**: CSRF bound to stable Firebase UID  
✅ **Centralized fetch**: All requests use safeFetch with timeout/retry  
✅ **Simpler rate limiting**: UID for authenticated, IP for unauthenticated  
✅ **No session ID confusion**: Only Firebase sessions exist  
✅ **Better encryption**: AES-256-GCM vs HMAC  

---

## Estimated Timeline

- **Phase 1-3 (CSRF):** 1-2 hours
- **Phase 4-5 (Session removal):** 30 minutes
- **Phase 6-7 (Fetch centralization):** 1-2 hours
- **Phase 8 (Tests):** 1 hour
- **Phase 9 (Documentation):** 30 minutes

**Total:** 4-6 hours

---

*Last Updated: January 2026*
