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

1. [API Route Structure](#api-route-structure)
2. [HTTP Methods & Conventions](#http-methods--conventions)
3. [Request/Response Patterns](#requestresponse-patterns)
4. [Route Protection](#route-protection)
5. [Error Responses](#error-responses)
6. [Pagination & Filtering](#pagination--filtering)
7. [Best Practices](#best-practices)

---

## API Route Structure

### Directory Organization

```
app/api/
├── admin/              # Admin-only endpoints
│   ├── customers/
│   ├── orders/
│   └── analytics/
├── customer/           # Customer endpoints
│   ├── profile/
│   └── orders/
├── public/             # Public endpoints
│   └── system/
└── shared/             # Shared utilities
    ├── contact-messages/
    └── upload/
```

### Route File Structure

```typescript
// app/api/resource/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/features/auth/services/firebase-middleware';

// GET /api/resource
export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;
  
  // Handle GET logic
  return NextResponse.json({ data: [] });
}

// POST /api/resource
export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;
  
  const body = await request.json();
  
  // Handle POST logic
  return NextResponse.json({ data: {...} }, { status: 201 });
}

// PUT /api/resource
export async function PUT(request: NextRequest) {
  // Handle PUT logic
}

// DELETE /api/resource
export async function DELETE(request: NextRequest) {
  // Handle DELETE logic
}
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

*Last Updated: December 2025*

