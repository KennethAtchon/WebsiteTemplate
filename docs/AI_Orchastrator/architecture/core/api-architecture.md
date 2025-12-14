# API Architecture - Core Architecture

## Overview

RESTful API design patterns using Next.js App Router API routes with comprehensive protection layers.

**Key Features:**
- REST API conventions
- Route protection middleware
- Error handling
- Response formatting
- Pagination
- Filtering & sorting

---

## Table of Contents

1. [Complete API Route Catalog](#complete-api-route-catalog)
2. [API Route Structure](#api-route-structure)
3. [HTTP Methods & Conventions](#http-methods--conventions)
4. [Request/Response Patterns](#requestresponse-patterns)
5. [Route Protection](#route-protection)
6. [Error Responses](#error-responses)
7. [Pagination & Filtering](#pagination--filtering)
8. [API Flow Diagrams](#api-flow-diagrams)
9. [Example API Calls](#example-api-calls)
10. [Best Practices](#best-practices)

---

## Complete API Route Catalog

### System & Health APIs

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/health` | GET | Public | Comprehensive health check (DB, Redis, service metrics) |
| `/api/health/error-monitoring` | GET | Public | Error metrics and monitoring data |
| `/api/live` | GET | Public | Kubernetes liveness probe (process health) |
| `/api/ready` | GET | Public | Kubernetes readiness probe (service ready for traffic) |
| `/api/public/system` | GET | Public | System status check (staff availability, etc.) |
| `/api/docs` | GET | Public | Lightweight API documentation index |

### Authentication APIs

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/auth/session` | POST | Public | Create HTTP-only Firebase session cookie from ID token |
| `/api/auth/logout` | POST | Public | Clear Firebase session cookie |
| `/api/csrf` | GET | Public | Get CSRF token (same-origin only) |

### Customer APIs

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/customer/profile` | GET | User | Get current user's profile |
| `/api/customer/profile` | PUT | User | Update user profile (name, email, phone, address, timezone) |
| `/api/customer/fix-stripe-customer` | POST | User | Clear invalid Stripe customer ID (allows recreation) |

### Subscription APIs

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/subscriptions/checkout` | POST | User | Create Stripe checkout session (⚠️ **DEPRECATED** - uses server-side polling) |
| `/api/subscriptions/current` | GET | User | Get current user's active subscription details |

**Note:** The preferred subscription checkout flow uses client-side Firestore + onSnapshot approach. See `features/payments/services/stripe-checkout.ts` for the modern implementation.

### Admin APIs

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/admin/verify` | GET | Admin | Verify admin access and get user info |
| `/api/admin/verify` | POST | User | Grant admin role (requires admin code) |
| `/api/admin/orders` | GET | Admin | List all orders (pagination, search, filters) |
| `/api/admin/subscriptions` | GET | Admin | List all subscriptions from Firestore |
| `/api/admin/subscriptions/[id]` | GET | Admin | Get subscription details by ID |
| `/api/admin/subscriptions/[id]` | PATCH | Admin | ⚠️ Returns error - subscriptions managed by Stripe |
| `/api/admin/subscriptions/analytics` | GET | Admin | Subscription analytics (MRR, ARR, churn, tier distribution) |
| `/api/admin/database/health` | GET | Admin | Database health monitoring and introspection |

### Analytics APIs

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/analytics/web-vitals` | POST | Public | Web vitals performance metrics |
| `/api/analytics/form-completion` | POST | Public | Form completion tracking |
| `/api/analytics/form-progress` | POST | Public | Form progress tracking |
| `/api/analytics/search-performance` | POST | Public | Search performance metrics |
| `/api/analytics/booking-performance` | POST | Public | ⚠️ Legacy/no-op endpoint |
| `/api/analytics/therapy-performance` | POST | Public | ⚠️ Legacy/no-op endpoint |

**Note:** Analytics endpoints skip CSRF protection because they're called via `sendBeacon()` which doesn't support custom headers. They only log metrics and don't perform state-changing operations.

### Shared & Public APIs

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/shared/contact-messages` | GET | Admin | Get contact form submissions (admin-only, contains PII) |
| `/api/shared/upload` | POST | User | Upload file (images, max 10MB) |
| `/api/shared/upload` | DELETE | User | Delete uploaded file |
| `/api/shared/emails` | POST | User | Email management operations |

---

## API Route Structure

### Directory Organization

```
project/app/api/
├── admin/                      # Admin-only endpoints
│   ├── database/
│   │   └── health/            # Database health monitoring
│   ├── orders/                # Order management
│   ├── subscriptions/          # Subscription management
│   │   ├── [id]/              # Individual subscription operations
│   │   └── analytics/          # Subscription analytics
│   └── verify/                # Admin verification
│
├── analytics/                  # Analytics tracking endpoints
│   ├── booking-performance/   # ⚠️ Legacy/no-op
│   ├── form-completion/       # Form completion tracking
│   ├── form-progress/          # Form progress tracking
│   ├── search-performance/    # Search metrics
│   ├── therapy-performance/   # ⚠️ Legacy/no-op
│   └── web-vitals/            # Web performance metrics
│
├── auth/                       # Authentication endpoints
│   ├── logout/                # Clear session cookie
│   └── session/               # Create session cookie
│
├── customer/                   # Customer endpoints
│   ├── fix-stripe-customer/   # Fix invalid Stripe customer ID
│   └── profile/               # Profile management
│
├── health/                     # Health check endpoints
│   ├── error-monitoring/      # Error metrics
│   └── route.ts               # Comprehensive health check
│
├── public/                     # Public endpoints
│   └── system/                # System status check
│
├── shared/                     # Shared utilities
│   ├── contact-messages/      # Contact form (admin-only GET)
│   ├── emails/                # Email management
│   └── upload/                # File upload/delete
│
├── subscriptions/              # Subscription endpoints
│   ├── checkout/              # ⚠️ DEPRECATED - Create checkout session
│   └── current/               # Get current subscription
│
├── csrf/                       # CSRF token generation
├── docs/                       # API documentation index
├── live/                       # Liveness probe (Kubernetes)
└── ready/                      # Readiness probe (Kubernetes)
```

### Route File Structure

All API routes follow Next.js App Router conventions with `route.ts` files:

```typescript
// app/api/resource/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { withUserProtection } from '@/shared/middleware/api-route-protection';
import { requireAuth } from '@/features/auth/services/firebase-middleware';
import {
  createSuccessResponse,
  createBadRequestResponse,
  createInternalErrorResponse,
} from '@/shared/utils/api/response-helpers';
import { debugLog } from '@/shared/utils/debug';

// GET /api/resource
async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Return error response
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    
    // Handle GET logic
    const data = await fetchData(page);
    
    return createSuccessResponse(data);
  } catch (error) {
    debugLog.error(
      'Failed to fetch resource',
      { service: 'resource-api', operation: 'GET' },
      error
    );
    return createInternalErrorResponse('Failed to fetch resource', error);
  }
}

// POST /api/resource
async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    const body = await request.json();
    
    // Validate input
    if (!body || typeof body !== 'object') {
      return createBadRequestResponse('Invalid request body');
    }
    
    // Handle POST logic
    const created = await createResource(body);
    
    return createSuccessResponse(created, undefined, 201);
  } catch (error) {
    debugLog.error(
      'Failed to create resource',
      { service: 'resource-api', operation: 'POST' },
      error
    );
    return createInternalErrorResponse('Failed to create resource', error);
  }
}

// Export with protection middleware
export const GET = withUserProtection(getHandler, {
  rateLimitType: 'customer',
});

export const POST = withUserProtection(postHandler, {
  rateLimitType: 'customer',
});
```

### Dynamic Routes

For routes with parameters (e.g., `/api/admin/subscriptions/[id]`):

```typescript
// app/api/resource/[id]/route.ts
async function getHandler(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    const resource = await getResourceById(params.id);
    
    if (!resource) {
      return createNotFoundResponse('Resource not found');
    }
    
    return createSuccessResponse(resource);
  } catch (error) {
    debugLog.error(
      'Failed to fetch resource',
      { service: 'resource-api', operation: 'GET', id: params.id },
      error
    );
    return createInternalErrorResponse('Failed to fetch resource', error);
  }
}

export const GET = withUserProtection(getHandler, {
  rateLimitType: 'customer',
});
```

---

## HTTP Methods & Conventions

### Method Usage

| Method | Purpose | Request Body | Response | Idempotent |
|--------|---------|--------------|----------|------------|
| GET | Retrieve resources | No | 200 + data | Yes |
| POST | Create resource | Yes | 201 + created | No |
| PUT | Update/Replace | Yes | 200 + updated | Yes |
| PATCH | Partial update | Yes | 200 + updated | No |
| DELETE | Remove resource | No | 204 or 200 | Yes |

### REST Conventions

```typescript
// List resources
GET /api/orders → { data: Order[], total: number }

// Get single resource
GET /api/orders/[id] → { data: Order }

// Create resource
POST /api/orders → { data: Order }

// Update resource
PUT /api/orders/[id] → { data: Order }
PATCH /api/orders/[id] → { data: Order }

// Delete resource
DELETE /api/orders/[id] → { success: true }

// Resource actions
POST /api/orders/[id]/cancel → { data: Order }
POST /api/orders/[id]/refund → { data: Order }
```

---

## Request/Response Patterns

### Request Headers

```typescript
// Required headers
Authorization: Bearer {firebase_token}
Content-Type: application/json
X-CSRF-Token: {csrf_token}  // For mutations

// Optional headers
X-Timezone: America/New_York
Accept-Language: en-US
```

### Response Format

#### Standardized Success Response (Backend)

**Location:** `shared/utils/api/response-helpers.ts`

All business API routes should use `createSuccessResponse` helper:

```typescript
import { createSuccessResponse } from '@/shared/utils/api/response-helpers';

// Single resource
return createSuccessResponse({ 
  id: '123',
  name: 'John Doe'
});
// Returns: { data: { id: '123', name: 'John Doe' } }

// With metadata
return createSuccessResponse(
  { users: [...] },
  { timestamp: '2024-01-01', version: '1.0' }
);
// Returns: { 
//   data: { users: [...] }, 
//   meta: { timestamp: '2024-01-01', version: '1.0' }
// }

// Error responses
return createBadRequestResponse('Invalid input');
return createUnauthorizedResponse('Authentication required');
return createNotFoundResponse('User not found');
return createInternalErrorResponse('Server error', errorDetails);
```

#### Auto-Unwrapping (Frontend)

**Location:** `shared/services/api/authenticated-fetch.ts`

The `authenticatedFetchJson` helper **automatically unwraps** standardized responses:

```typescript
import { authenticatedFetchJson } from '@/shared/services/api/authenticated-fetch';

// Backend API returns: { data: { id: '123', name: 'John' } }
const user = await authenticatedFetchJson<User>('/api/users/123');
// Frontend receives: { id: '123', name: 'John' } (unwrapped)

// Backend API returns: { data: [...], meta: {...} }
const users = await authenticatedFetchJson<User[]>('/api/users');
// Frontend receives: [...] (unwrapped)

// System APIs (health, csrf) return unwrapped data and pass through unchanged
const health = await authenticatedFetchJson('/api/health');
// Receives: { status: 'ok' } (not wrapped, so no unwrapping)
```

**Key Points:**
- ✅ Backend wraps responses in `{ data: T }` using `createSuccessResponse`
- ✅ Frontend unwraps automatically via `authenticatedFetchJson`
- ✅ System APIs (health, csrf) that return special formats pass through unchanged
- ✅ Type-safe: Use `authenticatedFetchJson<T>` where T is the unwrapped data type
- ✅ Automatically includes Firebase auth token and CSRF token
- ✅ Handles errors and retries automatically

#### Response Structures

**Success Response (what API returns):**
```typescript
{
  data: T | T[],           // The actual data
  meta?: {                 // Optional metadata
    timestamp: string,
    [key: string]: unknown
  }
}
```

**Error Response:**
```typescript
{
  error: string,           // User-friendly message
  code?: string,           // Error code (e.g., 'VALIDATION_ERROR')
  details?: Record<string, any>  // Additional context
}
```

### Status Codes

```typescript
// Success
200 OK                 // Successful GET, PUT, PATCH
201 Created            // Successful POST
204 No Content         // Successful DELETE

// Client Errors
400 Bad Request        // Invalid input
401 Unauthorized       // Missing/invalid auth
403 Forbidden          // Insufficient permissions
404 Not Found          // Resource doesn't exist
409 Conflict           // Resource conflict
422 Unprocessable      // Validation failed
429 Too Many Requests  // Rate limit exceeded

// Server Errors
500 Internal Error     // Server error
503 Service Unavailable // Service down
```

---

## Route Protection

### Protection Wrapper

```typescript
import { withUserProtection } from '@/shared/middleware/api-route-protection';

// Automatically authenticated
export const GET = withUserProtection(async (request) => {
  // User is authenticated here
  const authResult = await requireAuth(request);
  const { user } = authResult;
  
  return NextResponse.json({ data: '...' });
});

// Admin-only
export const POST = withAdminProtection(async (request) => {
  // User is admin here
  return NextResponse.json({ data: '...' });
});
```

### Manual Protection

```typescript
export async function GET(request: NextRequest) {
  // 1. Verify authentication
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Return error response
  }
  
  const { user, firebaseUser, userId } = authResult;
  
  // 2. Verify authorization (if needed)
  if (user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Admin access required' },
      { status: 403 }
    );
  }
  
  // 3. Process request
  const data = await fetchData(userId);
  
  return NextResponse.json({ data });
}
```

---

## Error Responses

### Error Handler

```typescript
try {
  const data = await riskyOperation();
  return NextResponse.json({ data });
} catch (error) {
  debugLog.error('Operation failed', { service: 'api' }, error);
  
  if (error instanceof ValidationError) {
    return NextResponse.json(
      { 
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: error.errors
      },
      { status: 422 }
    );
  }
  
  if (error instanceof NotFoundError) {
    return NextResponse.json(
      { error: 'Resource not found' },
      { status: 404 }
    );
  }
  
  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  );
}
```

---

## Pagination & Filtering

### Query Parameters

```typescript
// Pagination
GET /api/orders?page=1&pageSize=20

// Filtering
GET /api/orders?status=completed&userId=abc123

// Sorting
GET /api/orders?sortBy=createdAt&sortOrder=desc

// Search
GET /api/orders?search=john
```

### Implementation

```typescript
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  
  // Pagination
  const page = parseInt(searchParams.get('page') || '1');
  const pageSize = parseInt(searchParams.get('pageSize') || '20');
  const skip = (page - 1) * pageSize;
  
  // Filtering
  const status = searchParams.get('status');
  const userId = searchParams.get('userId');
  
  // Sorting
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const sortOrder = searchParams.get('sortOrder') || 'desc';
  
  // Query database
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: {
        ...(status && { status }),
        ...(userId && { userId }),
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: pageSize,
    }),
    prisma.order.count({
      where: {
        ...(status && { status }),
        ...(userId && { userId }),
      },
    }),
  ]);
  
  return NextResponse.json({
    data: orders,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}
```

---

## API Flow Diagrams

### Authentication Flow (Session Creation)

```mermaid
sequenceDiagram
    participant Client
    participant API as /api/auth/session
    participant Firebase as Firebase Admin
    participant Cookie as HTTP Cookie

    Client->>API: POST /api/auth/session<br/>{ idToken: "firebase_id_token" }
    API->>Firebase: verifyIdToken(idToken)
    Firebase-->>API: Decoded token (uid, email, etc.)
    API->>Firebase: createSessionCookie(idToken, expiresIn)
    Firebase-->>API: Session cookie string
    API->>Cookie: Set httpOnly cookie<br/>(14 days expiration)
    API-->>Client: { data: { success: true } }<br/>+ Set-Cookie header
    Note over Client,Cookie: Subsequent requests include<br/>cookie automatically
```

### Protected API Call Flow (With CSRF)

```mermaid
sequenceDiagram
    participant Client
    participant CSRF as /api/csrf
    participant Protected as Protected API
    participant Middleware as Route Protection
    participant Auth as Firebase Auth
    participant DB as Database

    Client->>CSRF: GET /api/csrf
    CSRF->>CSRF: Generate session ID<br/>(if new)
    CSRF-->>Client: { token: "csrf_token" }<br/>+ Set-Cookie: session-id
    
    Note over Client: Store CSRF token
    
    Client->>Protected: POST /api/customer/profile<br/>Authorization: Bearer token<br/>X-CSRF-Token: csrf_token<br/>Cookie: session-id
    Protected->>Middleware: Route handler wrapped
    Middleware->>Middleware: 1. CORS validation
    Middleware->>Middleware: 2. Rate limiting check
    Middleware->>Middleware: 3. CSRF validation<br/>(verify token matches session)
    Middleware->>Auth: 4. requireAuth(request)
    Auth->>Auth: Verify Firebase token/cookie
    Auth-->>Middleware: { user, firebaseUser, userId }
    Middleware->>Protected: Execute handler
    Protected->>DB: Update user profile
    DB-->>Protected: Updated profile
    Protected-->>Client: { data: { profile: {...} } }
```

### Subscription Checkout Flow (Modern Client-Side)

```mermaid
sequenceDiagram
    participant Client
    participant API as /api/subscriptions/checkout
    participant Firestore
    participant Extension as Firebase Stripe Extension
    participant Stripe

    Client->>API: POST /api/subscriptions/checkout<br/>{ tier: "pro", billingCycle: "monthly" }
    API->>API: Validate tier & billing cycle
    API->>Firestore: Create checkout_sessions document<br/>customers/{uid}/checkout_sessions/{id}
    Firestore-->>API: Document created
    API-->>Client: { data: { sessionId: "..." } }<br/>(202 Accepted - processing)
    
    Note over Client: Client listens to Firestore document
    
    Extension->>Firestore: Detects new checkout_sessions doc
    Extension->>Stripe: Create checkout session
    Stripe-->>Extension: Checkout session URL
    Extension->>Firestore: Update document with { url: "..." }
    
    Note over Client,Firestore: Client receives URL via onSnapshot
    
    Client->>Stripe: Redirect to checkout URL
    Stripe-->>Client: Payment form
    Client->>Stripe: Complete payment
    Stripe->>Extension: Webhook: checkout.session.completed
    Extension->>Firestore: Create subscription document<br/>customers/{uid}/subscriptions/{id}
    Extension->>Firebase: Set custom claims (stripeRole)
```

### Admin Operations Flow

```mermaid
sequenceDiagram
    participant Admin
    participant API as /api/admin/*
    participant Middleware as Admin Protection
    participant Auth as Firebase Auth
    participant Firestore
    participant Prisma

    Admin->>API: GET /api/admin/subscriptions<br/>Authorization: Bearer token<br/>Cookie: session-id
    API->>Middleware: withAdminProtection wrapper
    Middleware->>Auth: requireAdmin(request)
    Auth->>Auth: Verify token + check role claim
    Auth->>Prisma: Check user.role === "admin"
    Prisma-->>Auth: Admin user confirmed
    Auth-->>Middleware: { user: adminUser }
    Middleware->>API: Execute handler
    API->>Firestore: Query customers collection<br/>Get all subscriptions
    Firestore-->>API: Subscription documents
    API->>Prisma: Get user details for each subscription
    Prisma-->>API: User data
    API->>API: Aggregate subscription data<br/>Apply filters/pagination
    API-->>Admin: { data: { subscriptions: [...], pagination: {...} } }
```

### Public API Call Flow (No Auth)

```mermaid
sequenceDiagram
    participant Client
    participant API as Public API
    participant Middleware as Public Protection
    participant RateLimit as Rate Limiter
    participant Redis

    Client->>API: GET /api/health
    API->>Middleware: withPublicProtection wrapper
    Middleware->>Middleware: 1. CORS validation (if cross-origin)
    Middleware->>RateLimit: 2. Apply rate limiting
    RateLimit->>Redis: Check/increment rate limit counter
    Redis-->>RateLimit: Current count & limit
    RateLimit-->>Middleware: Rate limit OK
    Middleware->>API: Execute handler (skip CSRF, skip auth)
    API->>API: Perform health checks<br/>(DB, Redis, service metrics)
    API-->>Client: { status: "healthy", checks: {...} }<br/>+ Rate limit headers
```

---

## Example API Calls

### Public Endpoints

#### Health Check
```bash
curl -X GET https://yourdomain.com/api/health \
  -H "Content-Type: application/json"
```

#### Get CSRF Token
```bash
curl -X GET https://yourdomain.com/api/csrf \
  -H "Content-Type: application/json" \
  -c cookies.txt
```

**Response:**
```json
{
  "token": "csrf_token_here",
  "expiresAt": "2024-01-01T00:00:00Z"
}
```

### Authentication Endpoints

#### Create Session (Login)
```bash
# First, get Firebase ID token from client-side Firebase Auth
# Then exchange it for a session cookie:

curl -X POST https://yourdomain.com/api/auth/session \
  -H "Content-Type: application/json" \
  -d '{"idToken": "firebase_id_token_here"}' \
  -c cookies.txt
```

**Response:**
```json
{
  "data": {
    "success": true
  }
}
```
*Note: Session cookie is set automatically in `cookies.txt`*

#### Logout
```bash
curl -X POST https://yourdomain.com/api/auth/logout \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

### Authenticated User Endpoints

#### Get Profile
```bash
# Using Bearer token
curl -X GET https://yourdomain.com/api/customer/profile \
  -H "Authorization: Bearer firebase_id_token" \
  -H "Content-Type: application/json"

# Using session cookie
curl -X GET https://yourdomain.com/api/customer/profile \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

**Response:**
```json
{
  "data": {
    "profile": {
      "id": "user_id",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+1234567890",
      "address": null,
      "timezone": "America/New_York"
    }
  }
}
```

#### Update Profile
```bash
# First, get CSRF token
CSRF_TOKEN=$(curl -s -X GET https://yourdomain.com/api/csrf -c cookies.txt | jq -r '.token')

# Then update profile with CSRF token
curl -X PUT https://yourdomain.com/api/customer/profile \
  -H "Authorization: Bearer firebase_id_token" \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: $CSRF_TOKEN" \
  -b cookies.txt \
  -d '{
    "name": "Jane Doe",
    "phone": "+1987654321"
  }'
```

#### Get Current Subscription
```bash
curl -X GET https://yourdomain.com/api/subscriptions/current \
  -H "Authorization: Bearer firebase_id_token" \
  -H "Content-Type: application/json"
```

**Response:**
```json
{
  "data": {
    "subscription": {
      "id": "sub_123",
      "tier": "pro",
      "billingCycle": "monthly",
      "status": "active",
      "currentPeriodStart": "2024-01-01T00:00:00Z",
      "currentPeriodEnd": "2024-02-01T00:00:00Z"
    },
    "tier": "pro",
    "billingCycle": "monthly"
  }
}
```

#### Create Subscription Checkout (Deprecated - Use Client-Side Flow)
```bash
# ⚠️ DEPRECATED: This uses server-side polling
# Prefer client-side Firestore + onSnapshot approach

curl -X POST https://yourdomain.com/api/subscriptions/checkout \
  -H "Authorization: Bearer firebase_id_token" \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: $CSRF_TOKEN" \
  -d '{
    "tier": "pro",
    "billingCycle": "monthly"
  }'
```

### Admin Endpoints

#### Verify Admin Access
```bash
curl -X GET https://yourdomain.com/api/admin/verify \
  -H "Authorization: Bearer firebase_id_token" \
  -H "Content-Type: application/json"
```

#### Grant Admin Role
```bash
curl -X POST https://yourdomain.com/api/admin/verify \
  -H "Authorization: Bearer firebase_id_token" \
  -H "Content-Type: application/json" \
  -d '{
    "adminCode": "your_admin_code_here"
  }'
```

#### List Orders (with pagination and filters)
```bash
curl -X GET "https://yourdomain.com/api/admin/orders?page=1&limit=20&status=completed&search=john" \
  -H "Authorization: Bearer firebase_id_token" \
  -H "Content-Type: application/json"
```

**Response:**
```json
{
  "data": {
    "orders": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8,
      "hasMore": true
    }
  }
}
```

#### List Subscriptions
```bash
curl -X GET "https://yourdomain.com/api/admin/subscriptions?page=1&limit=50&status=active&tier=pro" \
  -H "Authorization: Bearer firebase_id_token" \
  -H "Content-Type: application/json"
```

#### Get Subscription Analytics
```bash
curl -X GET https://yourdomain.com/api/admin/subscriptions/analytics \
  -H "Authorization: Bearer firebase_id_token" \
  -H "Content-Type: application/json"
```

**Response:**
```json
{
  "data": {
    "activeSubscriptions": 42,
    "mrr": 4200.00,
    "arr": 50400.00,
    "arpu": 100.00,
    "churnRate": 2.5,
    "tierDistribution": {
      "basic": 10,
      "pro": 25,
      "enterprise": 7
    },
    "statusDistribution": {
      "active": 40,
      "trialing": 2,
      "past_due": 0,
      "canceled": 5
    },
    "revenueByTier": [...]
  }
}
```

### File Upload

#### Upload File
```bash
curl -X POST https://yourdomain.com/api/shared/upload \
  -H "Authorization: Bearer firebase_id_token" \
  -H "X-CSRF-Token: $CSRF_TOKEN" \
  -F "file=@/path/to/image.jpg"
```

**Response:**
```json
{
  "url": "https://storage.example.com/therapies/secure_filename.jpg"
}
```

#### Delete File
```bash
curl -X DELETE https://yourdomain.com/api/shared/upload \
  -H "Authorization: Bearer firebase_id_token" \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: $CSRF_TOKEN" \
  -d '{
    "url": "https://storage.example.com/therapies/secure_filename.jpg"
  }'
```

### Analytics Endpoints

#### Submit Web Vitals
```bash
curl -X POST https://yourdomain.com/api/analytics/web-vitals \
  -H "Content-Type: application/json" \
  -d '{
    "name": "CLS",
    "value": 0.1,
    "rating": "good",
    "url": "/page",
    "userAgent": "Mozilla/5.0..."
  }'
```

---

## Best Practices

### 1. Use Proper HTTP Methods

```typescript
// ✅ CORRECT
GET /api/orders/123      // Retrieve
POST /api/orders         // Create
PUT /api/orders/123      // Update
DELETE /api/orders/123   // Delete

// ❌ WRONG
GET /api/orders/create
POST /api/orders/get
```

### 2. Always Verify Authentication

```typescript
// ✅ CORRECT
export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;
  // ... continue
}

// ❌ WRONG
export async function POST(request: NextRequest) {
  // No auth check
  const body = await request.json();
  // ... process
}
```

### 3. Return Appropriate Status Codes

```typescript
// ✅ CORRECT
return NextResponse.json({ data }, { status: 201 }); // Created

// ❌ WRONG
return NextResponse.json({ data }); // Defaults to 200
```

### 4. Validate Input

```typescript
// ✅ CORRECT
const schema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
});

const result = schema.safeParse(body);
if (!result.success) {
  return NextResponse.json(
    { error: 'Validation failed', details: result.error },
    { status: 422 }
  );
}
```

### 5. Use Response Helpers

```typescript
// ✅ CORRECT - Use standardized response helpers
import { 
  createSuccessResponse, 
  createErrorResponse,
  createNotFoundResponse 
} from '@/shared/utils/api/response-helpers';

export async function GET(request: NextRequest) {
  const user = await findUser(id);
  if (!user) {
    return createNotFoundResponse('User not found');
  }
  return createSuccessResponse(user);
}

// ❌ WRONG - Manual response construction
export async function GET(request: NextRequest) {
  const user = await findUser(id);
  return NextResponse.json({ data: user }); // Inconsistent structure
}
```

**Available Response Helpers (from `shared/utils/api/response-helpers.ts`):**
- `createSuccessResponse(data, meta?, status?)` - Standard success response (wraps in `{ data: T }`)
- `createPaginatedResponse(data, page, limit, total)` - Paginated list response
- `createErrorResponse(message, status, code?, details?)` - Generic error response
- `createBadRequestResponse(message, details?)` - 400 Bad Request
- `createUnauthorizedResponse(message?)` - 401 Unauthorized
- `createForbiddenResponse(message?)` - 403 Forbidden
- `createNotFoundResponse(message?)` - 404 Not Found
- `createInternalErrorResponse(message?, details?)` - 500 Internal Error

**Frontend Helper:**
- `authenticatedFetchJson<T>(url, options?)` - Auto-unwraps `{ data: T }` responses, includes auth tokens

---

## Related Documentation

- [API Route Protection](./api-route-protection.md)
- [Error Handling](./error-handling.md)
- [Data Validation](./data-validation.md)
- [Authentication System](./authentication-system.md)

---

## Deprecated Routes

### `/api/subscriptions/checkout` (POST)

**Status:** ⚠️ **DEPRECATED** - Server-side polling approach

**Reason:** The preferred flow uses client-side Firestore + `onSnapshot` for real-time updates.

**Modern Implementation:** See `features/payments/services/stripe-checkout.ts` for the current client-side approach that:
- Creates Firestore checkout session document
- Listens to document updates via `onSnapshot`
- Receives checkout URL when Firebase Extension processes it
- Provides better UX with real-time updates

**Migration:** New integrations should use the client-side Firestore approach. The API route is kept for backward compatibility but may be removed in a future version.

---

*Last Updated: December 2025*

