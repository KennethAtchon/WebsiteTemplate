# CSRF Protection - Core Architecture

## Overview

Cross-Site Request Forgery (CSRF) protection using token-based validation for state-changing operations.

**Implementation:**
- HMAC-based token generation
- Session-bound tokens
- 24-hour token expiry
- Automatic validation in middleware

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

### How CSRF Tokens Work

```mermaid
sequenceDiagram
    participant Client
    participant Server
    
    Client->>Server: GET /api/csrf
    Server->>Server: Generate CSRF token
    Note over Server: Token = HMAC(timestamp + random + sessionId)
    Server-->>Client: { csrfToken: "..." }
    
    Client->>Client: Store token in state/memory
    
    Note over Client,Server: State-Changing Operation
    
    Client->>Server: POST /api/resource
    Note over Client: Headers: X-CSRF-Token: token
    
    Server->>Server: Extract token from header
    Server->>Server: Validate HMAC signature
    Server->>Server: Check expiry (< 24h)
    Server->>Server: Verify sessionId matches
    
    alt Valid Token
        Server->>Server: Process request
        Server-->>Client: Success
    else Invalid Token
        Server-->>Client: 403 Forbidden
    end
```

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
import { getSessionId } from '@/shared/services/session/session-manager';

export async function GET(request: NextRequest) {
  const sessionId = getSessionId(request);
  const tokenData = getCSRFTokenResponse(sessionId);
  
  return NextResponse.json(tokenData);
}

// Response:
{
  csrfToken: "base64-encoded-token",
  expires: "2024-12-04T12:00:00.000Z"
}
```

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

❌ **Does NOT Protect Against:**
- XSS attacks (use CSP and sanitization)
- SQL injection (use Prisma/parameterized queries)
- Brute force (use rate limiting)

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

