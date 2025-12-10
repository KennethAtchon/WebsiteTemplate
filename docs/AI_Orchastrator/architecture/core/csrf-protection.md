# CSRF Protection - Core Architecture

## Overview

Cross-Site Request Forgery (CSRF) protection using token-based validation for state-changing operations.

**Implementation:**
- HMAC-based token generation
- Session-bound tokens
- 24-hour token expiry
- Automatic validation in middleware
- **Hybrid security model**: httpOnly cookies for session (XSS-safe) + headers for CSRF tokens (CSRF-safe)
- Cross-origin protection on token endpoint

---

## Table of Contents

1. [How CSRF Attacks Work](#how-csrf-attacks-work)
2. [Protection Mechanism](#protection-mechanism)
3. [Token Generation](#token-generation)
4. [Token Validation](#token-validation)
5. [Usage in API Routes](#usage-in-api-routes)
6. [Client Implementation](#client-implementation)

---

## How CSRF Attacks Work

### Attack Scenario

```mermaid
sequenceDiagram
    participant Attacker
    participant Victim
    participant Bank as Bank Website
    
    Victim->>Bank: Sign in (gets session cookie)
    Bank-->>Victim: Session established
    
    Attacker->>Victim: Send malicious email with hidden form
    Victim->>Attacker: Click link / View email
    
    Note over Victim,Bank: Victim's browser automatically sends session cookie
    
    Attacker->>Bank: POST /transfer {to: attacker, amount: 1000}
    Note over Attacker,Bank: Uses victim's session cookie
    
    Bank->>Bank: Validate session (valid!)
    Bank->>Bank: Transfer money
    Bank-->>Attacker: Success
```

**Without CSRF protection:** The bank can't distinguish between legitimate requests and forged requests from malicious sites.

---

## Protection Mechanism

### Hybrid Security Model

Our implementation uses a **hybrid approach** that provides defense against both XSS and CSRF:

1. **Session ID: httpOnly Cookie** (XSS-safe)
   - Stored in httpOnly cookie (JavaScript cannot read it)
   - Automatically sent by browser with every request
   - Protected against XSS attacks

2. **CSRF Token: Header Only** (CSRF-safe)
   - Stored in client memory (not in localStorage)
   - Sent explicitly via `X-CSRF-Token` header
   - Not automatically sent by browser (CSRF protection)

### How CSRF Tokens Work

```mermaid
sequenceDiagram
    participant Client
    participant Server
    
    Client->>Server: GET /api/csrf (same-origin)
    Server->>Server: Check for existing session (cookie)
    Server->>Server: Create session if needed
    Server->>Server: Set httpOnly cookie: session-id=abc123
    Server->>Server: Generate CSRF token bound to session
    Note over Server: Token = HMAC(timestamp + random + sessionId)
    Server-->>Client: { csrfToken: "..." } + Set-Cookie: session-id
    
    Client->>Client: Store token in memory (not localStorage)
    Note over Client: Browser stores cookie automatically
    
    Note over Client,Server: State-Changing Operation
    
    Client->>Server: POST /api/resource
    Note over Client: Headers: X-CSRF-Token: token
    Note over Client: Cookie: session-id=abc123 (auto-sent)
    
    Server->>Server: Extract token from header
    Server->>Server: Extract session from cookie
    Note over Server: Server HAS session ID (cookie)<br/>Server DOESN'T HAVE token (must be sent)
    Server->>Server: Validate HMAC signature
    Server->>Server: Check expiry (< 24h)
    Server->>Server: Verify token.sessionId === cookie.sessionId
    Note over Server: Critical: Token must match session<br/>from cookie - this prevents CSRF!
    
    alt Valid Token
        Server->>Server: Process request
        Server-->>Client: Success
    else Invalid Token
        Server-->>Client: 403 Forbidden
    end
```

### Why Headers for CSRF Tokens?

**Headers are more secure than cookies for CSRF tokens because:**
- Browsers **don't automatically send** custom headers in cross-origin requests
- CORS prevents reading custom headers from cross-origin responses
- Malicious sites **cannot** set custom headers in cross-origin requests

**Why httpOnly Cookies for Session ID?**
- JavaScript **cannot read** httpOnly cookies (XSS protection)
- Browser **automatically sends** cookies (convenience)
- SameSite: strict prevents cross-origin cookie sharing

### The Critical Security Property

**Key Insight:** The server has the session ID (from cookie) but does NOT have the token (must be sent by client).

This creates a **double-submit pattern**:
1. **Session ID** comes from cookie (automatically sent by browser)
2. **CSRF Token** comes from header (explicitly sent by client)
3. **Server validates:** `token.sessionId === cookie.sessionId`

**Why this prevents CSRF:**
- Malicious site can't get a token for user's session (no access to user's cookie)
- Even if they get a token, it's bound to their own session, not the user's
- Server rejects requests where token session doesn't match cookie session

---

## Token Generation

### Algorithm

```typescript
export function generateCSRFToken(sessionId?: string): string {
  const timestamp = Date.now();
  const randomValue = randomBytes(32).toString('hex');
  const payload = `${timestamp}:${randomValue}:${sessionId || ''}`;

  // Create HMAC signature
  const hmac = createHmac('sha256', CSRF_SECRET);
  hmac.update(payload);
  const signature = hmac.digest('hex');

  // Combine and encode
  const token = Buffer.from(`${payload}:${signature}`).toString('base64');
  return token;
}
```

### Token Structure

```
Base64-encoded:
  timestamp:randomValue:sessionId:signature

Example (decoded):
  1701234567890:a1b2c3d4...:sess_abc123:e5f6g7h8...
```

---

## Token Validation

### Validation Steps

```typescript
export function validateCSRFToken(token: string, sessionId?: string): boolean {
  // 1. Decode base64
  const decoded = Buffer.from(token, 'base64').toString('utf-8');
  const [timestamp, randomValue, tokenSessionId, signature] = decoded.split(':');
  
  // 2. Verify signature
  const payload = `${timestamp}:${randomValue}:${tokenSessionId}`;
  const hmac = createHmac('sha256', CSRF_SECRET);
  hmac.update(payload);
  const expectedSignature = hmac.digest('hex');
  
  if (signature !== expectedSignature) {
    return false; // Tampered token
  }
  
  // 3. Check expiry (24 hours)
  const tokenTime = parseInt(timestamp, 10);
  if (Date.now() - tokenTime > 24 * 60 * 60 * 1000) {
    return false; // Expired
  }
  
  // 4. Verify session ID
  if (sessionId && tokenSessionId !== sessionId) {
    return false; // Session mismatch
  }
  
  return true;
}
```

---

## Usage in API Routes

### Getting a CSRF Token

```typescript
// GET /api/csrf
import { getCSRFTokenResponse } from '@/shared/services/csrf/csrf-protection';
import { getSessionId, getOrCreateSessionId } from '@/shared/services/session/session-manager';

export async function GET(request: NextRequest) {
  const existingSessionId = getSessionId(request); // From cookie or header
  const isSameOrigin = isSameOriginRequest(request);
  
  // Security: Cross-origin requests require existing session
  // Prevents malicious servers from creating sessions
  if (!isSameOrigin && !existingSessionId) {
    return NextResponse.json(
      { error: 'Session required for cross-origin requests' },
      { status: 401 }
    );
  }
  
  // Get or create session (only creates if same-origin)
  const sessionId = getOrCreateSessionId(request);
  const tokenData = getCSRFTokenResponse(sessionId);
  
  const response = NextResponse.json(tokenData);
  
  // Set httpOnly cookie for new sessions (same-origin only)
  if (!existingSessionId && isSameOrigin) {
    response.cookies.set('session-id', sessionId, {
      httpOnly: true,    // XSS protection
      secure: true,      // HTTPS only
      sameSite: 'strict', // CSRF protection
      maxAge: 24 * 60 * 60, // 24 hours
    });
  }
  
  return response;
}

// Response:
{
  csrfToken: "base64-encoded-token",
  expires: "2024-12-04T12:00:00.000Z"
}

// Also sets cookie (if new session):
// Set-Cookie: session-id=abc123; HttpOnly; Secure; SameSite=Strict
```

### Cross-Origin Protection

The `/api/csrf` endpoint has built-in cross-origin protection:

- **Same-origin requests**: Can create new sessions (legitimate users)
- **Cross-origin requests**: Require existing session (prevents malicious servers)

This prevents malicious sites from calling your API to create sessions and obtain tokens.

### Validating Requests

```typescript
// Automatic validation via middleware
export const POST = withUserProtection(async (request) => {
  // CSRF already validated by middleware
  // Safe to process
  return NextResponse.json({ success: true });
});

// Manual validation
export async function POST(request: NextRequest) {
  const sessionId = getSessionId(request);
  const isValid = await requireCSRFToken(request, sessionId);
  
  if (!isValid) {
    return NextResponse.json(
      { error: 'CSRF validation failed' },
      { status: 403 }
    );
  }
  
  // Process request
}
```

---

## Client Implementation

### React Hook for CSRF

```typescript
// Custom hook to fetch and manage CSRF token
export function useCSRFToken() {
  const [token, setToken] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchToken() {
      const response = await fetch('/api/csrf');
      const data = await response.json();
      setToken(data.csrfToken);
    }
    
    fetchToken();
  }, []);
  
  return token;
}
```

### Using CSRF Token in Requests

```typescript
function MyComponent() {
  const csrfToken = useCSRFToken();
  
  const handleSubmit = async (formData) => {
    const response = await fetch('/api/resource', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,  // Include token
      },
      body: JSON.stringify(formData),
    });
    
    if (!response.ok) {
      console.error('Request failed');
    }
  };
  
  return <form onSubmit={handleSubmit}>...</form>;
}
```

### With authenticatedFetch Helper

```typescript
import { authenticatedFetch } from '@/shared/services/api/authenticated-fetch';

// Automatically includes CSRF token
const response = await authenticatedFetch('/api/resource', {
  method: 'POST',
  body: JSON.stringify(data),
});
```

---

## Token Extraction Methods

### Priority Order

```typescript
export async function extractCSRFToken(request: NextRequest): Promise<string | null> {
  // 1. X-CSRF-Token header (preferred)
  const headerToken = request.headers.get('X-CSRF-Token');
  if (headerToken) return headerToken;
  
  // 2. Form data (_token field)
  if (contentType === 'application/x-www-form-urlencoded') {
    const formData = await request.clone().formData();
    const token = formData.get('_token');
    if (token) return token as string;
  }
  
  // 3. JSON body (_token or csrfToken field)
  if (contentType === 'application/json') {
    const body = await request.clone().json();
    return body._token || body.csrfToken || null;
  }
  
  return null;
}
```

---

## Best Practices

### 1. Always Protect State-Changing Operations

```typescript
// ✅ CORRECT: CSRF protection on mutations
export const POST = withApiProtection(async (request) => {
  // CSRF validated automatically
}, { skipCSRF: false });

// ❌ WRONG: Skipping CSRF on mutations
export const POST = withApiProtection(async (request) => {
  // Vulnerable to CSRF!
}, { skipCSRF: true });
```

### 2. Skip CSRF Only for Safe Methods

```typescript
// ✅ CORRECT: Skip for GET
export const GET = withApiProtection(async (request) => {
  // GET is safe method
}, { skipCSRF: true });

// ✅ CORRECT: Skip for OPTIONS
if (request.method === 'OPTIONS') {
  // Preflight requests don't need CSRF
}
```

### 3. Bind Tokens to Sessions

```typescript
// ✅ CORRECT: Session-bound token
const sessionId = getSessionId(request);
const token = generateCSRFToken(sessionId);

// Validation checks session match
validateCSRFToken(token, sessionId);
```

### 4. Use Short Token Expiry

```typescript
// Token expires after 24 hours
const TOKEN_EXPIRY = 24 * 60 * 60 * 1000;

if (Date.now() - tokenTime > TOKEN_EXPIRY) {
  return false; // Expired token
}
```

---

## Security Considerations

### What CSRF Protection Prevents

✅ **Protected Against:**
- Forged requests from malicious sites
- Unauthorized state changes
- Session hijacking via CSRF
- Cross-origin token theft (CORS blocks reading responses)

❌ **Does NOT Protect Against:**
- XSS attacks (use CSP and sanitization) - **But httpOnly cookies help!**
- SQL injection (use Prisma/parameterized queries)
- Brute force (use rate limiting)

### Hybrid Model Security Benefits

**Session ID in httpOnly Cookie:**
- ✅ XSS cannot steal session ID (JavaScript can't read httpOnly cookies)
- ✅ Browser automatically manages cookie
- ✅ SameSite: strict prevents cross-origin cookie sharing

**CSRF Token in Header:**
- ✅ Browsers don't automatically send custom headers (CSRF protection)
- ✅ CORS prevents reading headers from cross-origin responses
- ✅ Malicious sites cannot set custom headers cross-origin

**Combined Protection:**
- Session ID (cookie) + CSRF Token (header) = Defense in depth
- Even if one mechanism fails, the other provides protection

### Defense in Depth

```
CSRF Protection
  + Authentication (Firebase tokens)
  + CORS (origin validation)
  + Rate Limiting (prevent abuse)
  + Input Validation (prevent injection)
  = Comprehensive Security
```

---

## Testing

```typescript
describe('CSRF Protection', () => {
  it('should reject requests without CSRF token', async () => {
    const response = await fetch('/api/resource', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: 'test' }),
    });
    
    expect(response.status).toBe(403);
  });
  
  it('should accept requests with valid CSRF token', async () => {
    const tokenResponse = await fetch('/api/csrf');
    const { csrfToken } = await tokenResponse.json();
    
    const response = await fetch('/api/resource', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ data: 'test' }),
    });
    
    expect(response.status).toBe(200);
  });
  
  it('should reject expired tokens', async () => {
    const expiredToken = generateExpiredToken();
    
    const response = await fetch('/api/resource', {
      method: 'POST',
      headers: {
        'X-CSRF-Token': expiredToken,
      },
    });
    
    expect(response.status).toBe(403);
  });
});
```

---

## Related Documentation

- [Security Implementation](./security.md)
- [API Route Protection](./api-route-protection.md)
- [CORS Configuration](./cors-configuration.md)

---

*Last Updated: December 2025*

