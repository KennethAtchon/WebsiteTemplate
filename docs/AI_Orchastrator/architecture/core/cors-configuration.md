# CORS Configuration - Core Architecture

## Overview

Cross-Origin Resource Sharing (CORS) configuration to control which origins can access the API while preventing unauthorized cross-origin requests.

---

## Table of Contents

1. [What is CORS](#what-is-cors)
2. [CORS Headers](#cors-headers)
3. [Preflight Requests](#preflight-requests)
4. [Configuration](#configuration)
5. [Implementation](#implementation)

---

## What is CORS

### The Same-Origin Policy

Browsers enforce the **same-origin policy**: JavaScript can only make requests to the same origin (protocol + domain + port).

```
Same Origin:
https://myapp.com → https://myapp.com/api ✅

Different Origins:
https://myapp.com → https://api.myapp.com ❌
https://myapp.com → https://evil.com ❌
http://localhost:3000 → https://myapp.com ❌
```

### CORS Headers

CORS headers tell the browser which cross-origin requests to allow:

```
Access-Control-Allow-Origin: https://myapp.com
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Allow-Credentials: true
```

---

## CORS Headers

### Required Headers

```typescript
// Access-Control-Allow-Origin
response.headers.set('Access-Control-Allow-Origin', 'https://myapp.com');

// Access-Control-Allow-Methods
response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');

// Access-Control-Allow-Headers
response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token');

// Access-Control-Allow-Credentials (for cookies)
response.headers.set('Access-Control-Allow-Credentials', 'true');

// Access-Control-Max-Age (cache preflight)
response.headers.set('Access-Control-Max-Age', '86400'); // 24 hours
```

### Exposed Headers

```typescript
// Let client read these response headers
response.headers.set('Access-Control-Expose-Headers', 
  'X-Total-Count, X-Rate-Limit-Limit, X-Rate-Limit-Remaining'
);
```

---

## Preflight Requests

### CORS Preflight Flow

```mermaid
sequenceDiagram
    participant Browser
    participant Server
    participant CORS as CORS Validator
    
    Note over Browser: Non-simple request detected<br/>(POST with custom headers)
    
    Browser->>Server: OPTIONS /api/resource<br/>Origin: https://myapp.com<br/>Access-Control-Request-Method: POST<br/>Access-Control-Request-Headers: Authorization, X-CSRF-Token
    
    Server->>CORS: Validate origin
    CORS->>CORS: Check if origin in allowed list
    
    alt Origin Allowed
        CORS-->>Server: Origin valid
        Server->>Server: Create preflight response
        Server-->>Browser: 200 OK<br/>Access-Control-Allow-Origin: https://myapp.com<br/>Access-Control-Allow-Methods: GET, POST, PUT, DELETE<br/>Access-Control-Allow-Headers: Authorization, X-CSRF-Token<br/>Access-Control-Allow-Credentials: true<br/>Access-Control-Max-Age: 86400
        
        Note over Browser: Cache preflight response (24h)
        
        Browser->>Browser: Preflight successful
        Browser->>Server: POST /api/resource<br/>Origin: https://myapp.com<br/>Authorization: Bearer token<br/>X-CSRF-Token: token
        Server->>Server: Process actual request
        Server-->>Browser: 200 { data: {...} }<br/>Access-Control-Allow-Origin: https://myapp.com
    else Origin Not Allowed
        CORS-->>Server: Origin invalid
        Server-->>Browser: 403 Forbidden<br/>(No CORS headers)
        Browser->>Browser: Block request<br/>(CORS error in console)
        Note over Browser: Actual request never sent
    end
```

### Simple Request Flow (No Preflight)

```mermaid
sequenceDiagram
    participant Browser
    participant Server
    participant CORS as CORS Validator
    
    Note over Browser: Simple request<br/>(GET with standard headers)
    
    Browser->>Server: GET /api/resource<br/>Origin: https://myapp.com
    
    Server->>CORS: Validate origin
    CORS->>CORS: Check if origin allowed
    
    alt Origin Allowed
        CORS-->>Server: Origin valid
        Server->>Server: Process request
        Server-->>Browser: 200 { data: {...} }<br/>Access-Control-Allow-Origin: https://myapp.com<br/>Access-Control-Allow-Credentials: true
    else Origin Not Allowed
        CORS-->>Server: Origin invalid
        Server-->>Browser: 200 { data: {...} }<br/>(No CORS headers)
        Browser->>Browser: Block response<br/>(CORS error - can't read response)
    end
```

### What is Preflight?

For "non-simple" requests, browsers send an OPTIONS request first to check if the actual request is allowed.

**Non-simple requests:**
- Methods: PUT, DELETE, PATCH
- Custom headers: Authorization, X-CSRF-Token
- Content-Type: application/json

### Handling Preflight

```typescript
// middleware.ts or API route
if (request.method === 'OPTIONS') {
  const origin = request.headers.get('origin');
  
  if (!isOriginAllowed(origin)) {
    return new NextResponse(null, { status: 403 });
  }
  
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token',
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Max-Age': '86400',
    },
  });
}
```

---

## Configuration

### Allowed Origins

```typescript
// shared/utils/config/envUtil.ts
export function getAllowedCorsOrigins(): string[] {
  if (APP_ENV === 'production') {
    return [
      'https://myapp.com',
      'https://www.myapp.com',
      'https://myapp-production.vercel.app',
    ];
  }
  
  // Development
  return [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ];
}
```

### Origin Validation

```typescript
function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return false;
  
  const allowedOrigins = getAllowedCorsOrigins();
  return allowedOrigins.includes(origin);
}
```

---

## Implementation

### Middleware Level (Global)

```typescript
// middleware.ts
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  
  // Handle preflight for API routes
  if (request.method === 'OPTIONS' && pathname.startsWith('/api/')) {
    return handleCorsPreflightRequest(request);
  }
  
  // Validate origin for API requests
  if (pathname.startsWith('/api/')) {
    const origin = request.headers.get('origin');
    
    if (origin && !isOriginAllowed(origin)) {
      return new NextResponse(
        JSON.stringify({ error: 'CORS: Origin not allowed' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }
  }
  
  const response = NextResponse.next();
  
  // Add CORS headers to API responses
  if (pathname.startsWith('/api/')) {
    applyCorsHeaders(response, request);
  }
  
  return response;
}
```

### API Route Level

```typescript
// app/api/resource/route.ts
export async function GET(request: NextRequest) {
  // CORS validated by middleware
  // Add CORS headers to response
  
  const response = NextResponse.json({ data: '...' });
  
  const origin = request.headers.get('origin');
  if (origin && getAllowedOrigins().includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
  }
  
  return response;
}
```

---

## Best Practices

### 1. Never Use Wildcard in Production

```typescript
// ❌ WRONG: Allows any origin
response.headers.set('Access-Control-Allow-Origin', '*');

// ✅ CORRECT: Specific origins
if (allowedOrigins.includes(origin)) {
  response.headers.set('Access-Control-Allow-Origin', origin);
}
```

### 2. Validate Origin on Every Request

```typescript
// ✅ CORRECT
if (origin && !isOriginAllowed(origin)) {
  return new NextResponse('Forbidden', { status: 403 });
}
```

### 3. Use Credentials Carefully

```typescript
// If using cookies/credentials:
response.headers.set('Access-Control-Allow-Credentials', 'true');
// Cannot use wildcard origin with credentials

// Without credentials:
// Can use wildcard (but still shouldn't)
```

### 4. Cache Preflight Responses

```typescript
// Cache preflight for 24 hours
response.headers.set('Access-Control-Max-Age', '86400');
```

---

## Security Considerations

### CORS Does Not Prevent CSRF

```
CORS: Prevents browser from reading response
CSRF: Prevents forged requests from being processed

Both needed for complete protection!
```

### Same-Site Cookies

```typescript
// Set cookies with SameSite
Set-Cookie: sessionId=abc123; SameSite=Strict; Secure; HttpOnly
```

---

## Testing

```typescript
describe('CORS', () => {
  it('should allow requests from allowed origin', async () => {
    const response = await fetch('/api/resource', {
      headers: { Origin: 'https://myapp.com' }
    });
    
    expect(response.headers.get('Access-Control-Allow-Origin'))
      .toBe('https://myapp.com');
  });
  
  it('should reject requests from disallowed origin', async () => {
    const response = await fetch('/api/resource', {
      headers: { Origin: 'https://evil.com' }
    });
    
    expect(response.status).toBe(403);
  });
  
  it('should handle preflight requests', async () => {
    const response = await fetch('/api/resource', {
      method: 'OPTIONS',
      headers: { Origin: 'https://myapp.com' }
    });
    
    expect(response.status).toBe(200);
    expect(response.headers.get('Access-Control-Allow-Methods'))
      .toContain('POST');
  });
});
```

---

## Related Documentation

- [Security Implementation](./security.md)
- [CSRF Protection](./csrf-protection.md)
- [API Route Protection](./api-route-protection.md)

---

*Last Updated: December 2025*

