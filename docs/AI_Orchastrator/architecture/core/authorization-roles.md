# Authorization & Roles - Core Architecture

## Overview

Role-Based Access Control (RBAC) implementation using Firebase custom claims and database-backed roles.

**Key Technologies:**
- Firebase Auth Custom Claims
- PostgreSQL (role storage)
- Server-side role verification
- Admin/User role hierarchy

---

## Table of Contents

1. [Role System Architecture](#role-system-architecture)
2. [Custom Claims Flow](#custom-claims-flow)
3. [Role Verification](#role-verification)
4. [Role Assignment](#role-assignment)
5. [Authorization Patterns](#authorization-patterns)
6. [Best Practices](#best-practices)

---

## Role System Architecture

### Role Types

```typescript
type UserRole = 'user' | 'admin';

// Database model
model User {
  role String @default("user")  // Source of truth for WRITES
}

// Firebase custom claim
interface CustomClaims {
  role?: string;  // Used for READS (performance optimization)
}
```

### Role Determination Strategy

**Key Principle:** Database is the single source of truth for role writes, Firebase custom claims are used for reads (performance optimization).

**Flow:**
1. **WRITES:** Database → Firebase (sync)
2. **READS:** Firebase claims (primary) → Database (fallback)

**Why this approach?**
- Users can't write directly to Firebase (only server-side can)
- Database is where role changes happen (admin updates, etc.)
- Firebase claims provide fast reads without database queries
- Automatic sync keeps Firebase claims up-to-date

### Role Hierarchy

```
admin (highest)
  ├─ Full system access
  ├─ Customer management
  ├─ Order management
  ├─ System configuration
  └─ Admin API access

user (standard)
  ├─ Own profile access
  ├─ Subscription management
  ├─ Calculator access
  └─ Customer API access
```

---

## Custom Claims Flow

### Setting Custom Claims

```mermaid
sequenceDiagram
    participant Admin as Admin Action
    participant API as API Route
    participant Database as PostgreSQL
    participant FirebaseAdmin as Firebase Admin
    participant User as User Client
    
    Admin->>API: Update user role
    API->>Database: UPDATE user SET role='admin'
    Database-->>API: Updated
    
    API->>FirebaseAdmin: setCustomUserClaims(uid, {role: 'admin'})
    FirebaseAdmin-->>API: Claims set
    
    Note over User: Next request
    User->>User: getIdToken(true) // Force refresh
    User->>API: Request with fresh token
    API->>API: Verify token (includes role claim)
```

### Code Implementation

```typescript
// Setting custom claims (server-side only)
import { adminAuth } from '@/shared/services/firebase/admin';

async function promoteToAdmin(userId: string) {
  // 1. Update database
  await prisma.user.update({
    where: { firebaseUid: userId },
    data: { role: 'admin' }
  });
  
  // 2. Sync Firebase claims
  await adminAuth.setCustomUserClaims(userId, { 
    role: 'admin' 
  });
}

// Reading custom claims (client-side)
const { user } = useAuth();
const tokenResult = await user.getIdTokenResult();
const role = tokenResult.claims.role; // 'admin' or undefined
```

---

## Role Verification

### Complete Role Verification Flow

```mermaid
sequenceDiagram
    participant Client
    participant API as API Route
    participant requireAdmin
    participant FirebaseAdmin
    participant Prisma
    participant Response
    
    Client->>API: GET /api/admin/subscriptions<br/>Authorization: Bearer token
    API->>requireAdmin: requireAdmin(request)
    requireAdmin->>requireAdmin: Extract token from request
    requireAdmin->>FirebaseAdmin: verifyIdToken(token)
    FirebaseAdmin-->>requireAdmin: Decoded token { uid, role?, email }
    
    Note over requireAdmin: Check Firebase custom claims first (fast)
    requireAdmin->>requireAdmin: firebaseRole = decodedToken.role
    
    requireAdmin->>Prisma: findUnique({ firebaseUid: uid })
    Prisma-->>requireAdmin: dbUser { id, role, email, ... }
    
    Note over requireAdmin: Determine role: Firebase (primary) or DB (fallback)
    requireAdmin->>requireAdmin: userRole = firebaseRole || dbUser.role
    
    alt Firebase Claim Missing
        requireAdmin->>FirebaseAdmin: setCustomUserClaims(uid, { role: dbUser.role })
        FirebaseAdmin-->>requireAdmin: Claims synced
        Note over requireAdmin: Sync DB → Firebase
    else Firebase Claim Differs from DB
        requireAdmin->>requireAdmin: Database is source of truth
        requireAdmin->>FirebaseAdmin: setCustomUserClaims(uid, { role: dbUser.role })
        FirebaseAdmin-->>requireAdmin: Claims synced
        requireAdmin->>requireAdmin: userRole = dbUser.role
        Note over requireAdmin: Sync DB → Firebase (DB wins)
    end
    
    alt userRole === 'admin'
        requireAdmin-->>API: { user: dbUser, firebaseUser, userId }
        API->>API: Process admin request
        API-->>Client: 200 { data: {...} }
    else userRole !== 'admin'
        requireAdmin-->>API: 403 Response
        API-->>Client: 403 { error: 'Admin access required' }
    end
```

### Server-Side Verification

**Pattern:** Check Firebase claims first (fast), fallback to database if missing, sync if mismatch.

```typescript
// requireAdmin middleware
export async function requireAdmin(request: NextRequest) {
  const token = getTokenFromRequest(request);
  const decodedToken = await adminAuth.verifyIdToken(token);
  
  // PRIMARY: Check Firebase custom claims first (fast, no DB query)
  const firebaseRole = decodedToken.role as string | undefined;
  
  // Get database user (needed for return value and fallback)
  const dbUser = await getOrCreateDbUser(decodedToken.uid, decodedToken);
  
  // Determine user role: Firebase claim (primary) or database (fallback)
  let userRole = firebaseRole || dbUser.role;
  
  // If Firebase claim is missing, sync database role to Firebase
  if (!firebaseRole && dbUser.role) {
    await adminAuth.setCustomUserClaims(decodedToken.uid, {
      role: dbUser.role
    });
  }
  // If Firebase claim exists but differs from database, sync database to Firebase
  // (Database is source of truth, so database wins)
  else if (firebaseRole && dbUser.role && firebaseRole !== dbUser.role) {
    await adminAuth.setCustomUserClaims(decodedToken.uid, {
      role: dbUser.role
    });
    userRole = dbUser.role; // Use database role since it's source of truth
  }
  
  // Verify admin role
  if (userRole !== 'admin') {
    return NextResponse.json(
      { error: 'Admin access required' },
      { status: 403 }
    );
  }
  
  return { user: dbUser, firebaseUser: decodedToken };
}
```

### Client-Side Verification (AuthGuard)

```typescript
// Verify admin access on protected routes
useEffect(() => {
  if (requiresAdmin && user) {
    // Check custom claims first (fast)
    const tokenResult = await user.getIdTokenResult(true);
    
    if (tokenResult.claims.role === 'admin') {
      setVerified(true);
      return;
    }
    
    // Fallback: API verification
    const response = await fetch('/api/admin/verify');
    if (response.ok) {
      await user.getIdToken(true); // Refresh token
      setVerified(true);
    } else {
      router.push('/'); // Unauthorized
    }
  }
}, [user, requiresAdmin]);
```

---

## Role Assignment

### Initial Role Assignment

**Default Role:** All new users start as `'user'`

```typescript
// firebase-middleware.ts
async function getOrCreateDbUser(firebaseUid, decodedToken) {
  let dbUser = await prisma.user.findUnique({
    where: { firebaseUid }
  });
  
  if (!dbUser) {
    dbUser = await prisma.user.create({
      data: {
        firebaseUid,
        email: decodedToken.email,
        role: 'user',  // Default role
      }
    });
  }
  
  return dbUser;
}
```

### Role Promotion

**Admin must manually promote users:**

```typescript
// API route: /api/admin/users/[id]/promote
export async function POST(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  
  const { userId } = await request.json();
  
  // Update database
  const user = await prisma.user.update({
    where: { id: userId },
    data: { role: 'admin' }
  });
  
  // Set Firebase custom claims
  if (user.firebaseUid) {
    await adminAuth.setCustomUserClaims(user.firebaseUid, {
      role: 'admin'
    });
  }
  
  return NextResponse.json({ success: true });
}
```

---

## Authorization Patterns

### Pattern 1: Route-Level Protection

```tsx
// Admin layout
export default function AdminLayout({ children }) {
  return (
    <AuthGuard authType="admin">
      <AdminDashboard>{children}</AdminDashboard>
    </AuthGuard>
  );
}

// User layout
export default function CustomerLayout({ children }) {
  return (
    <AuthGuard authType="user">
      {children}
    </AuthGuard>
  );
}
```

### Pattern 2: API Route Protection

```typescript
// Admin-only API route
export const GET = withAdminProtection(async (request) => {
  // Automatically verified as admin
  return NextResponse.json({ data: '...' });
});

// User-authenticated API route
export const GET = withUserProtection(async (request) => {
  // Automatically verified as authenticated user
  return NextResponse.json({ data: '...' });
});
```

### Pattern 3: Component-Level Permission

```tsx
// Conditional rendering based on role
function Dashboard() {
  const { user } = useAuth();
  const [role, setRole] = useState<string | null>(null);
  
  useEffect(() => {
    user?.getIdTokenResult().then(result => {
      setRole(result.claims.role);
    });
  }, [user]);
  
  return (
    <div>
      <h1>Dashboard</h1>
      
      {/* Everyone can see this */}
      <UserStats />
      
      {/* Admin-only section */}
      {role === 'admin' && (
        <AdminControls />
      )}
    </div>
  );
}
```

### Pattern 4: Resource Ownership Check

```typescript
// Verify user owns the resource
export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;
  
  const { user } = authResult;
  const orderId = request.nextUrl.searchParams.get('id');
  
  // Fetch order
  const order = await prisma.order.findUnique({
    where: { id: orderId }
  });
  
  // Verify ownership (unless admin)
  if (order.userId !== user.id && user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Forbidden' },
      { status: 403 }
    );
  }
  
  return NextResponse.json({ order });
}
```

---

## Best Practices

### 1. Database is Source of Truth for Writes, Firebase Claims for Reads

```typescript
// ✅ CORRECT: Check Firebase claims first (fast), fallback to database
const firebaseRole = decodedToken.role;
const dbUser = await prisma.user.findUnique({...});
const userRole = firebaseRole || dbUser.role; // Firebase primary, DB fallback

if (userRole !== 'admin') {
  return error403;
}

// ✅ CORRECT: When writing, always write to database first, then sync
await prisma.user.update({ where: { id }, data: { role: 'admin' } });
await adminAuth.setCustomUserClaims(uid, { role: 'admin' });

// ❌ WRONG: Trust token claims only without fallback
if (decodedToken.role !== 'admin') {
  return error403; // What if claim is missing?
}

// ❌ WRONG: Write to Firebase first
await adminAuth.setCustomUserClaims(uid, { role: 'admin' });
await prisma.user.update({...}); // Database should be written first
```

### 2. Always Sync Database to Firebase (Never Reverse)

```typescript
// ✅ CORRECT: Write to database first, then sync to Firebase
await prisma.user.update({
  where: { id: userId },
  data: { role: 'admin' }
});

// Sync database role to Firebase
await adminAuth.setCustomUserClaims(uid, {
  role: dbUser.role
});

// ❌ WRONG: Don't sync Firebase to database (database is source of truth)
// If Firebase and database differ, database wins
```

### 3. Force Token Refresh After Role Change

```typescript
// Client-side after role update
await user.getIdToken(true); // Force refresh
window.location.reload(); // Reload app with new permissions
```

### 4. Never Trust Client-Side Only

```typescript
// ❌ WRONG: Client-side check only
{user.role === 'admin' && <AdminPanel />}

// ✅ CORRECT: Server-side verification + client-side UI
{role === 'admin' && <AdminPanel />}
// Plus server-side API route protection
```

---

## Security Considerations

### Token Claim Tampering

**Problem:** Users cannot directly modify custom claims (Firebase prevents this), but tokens could be reused.

**Solution:**
- Always verify server-side
- Use database as source of truth
- Tokens expire after 1 hour
- Force refresh after role changes

### Privilege Escalation

**Prevention:**
```typescript
// Only admins can promote users
export async function POST(request: NextRequest) {
  const authResult = await requireAdmin(request); // Must be admin
  
  // Cannot promote to higher than your own level
  // (In this case, admin is highest)
  
  // Log all role changes
  debugLog.info('Role promotion', {
    promotedBy: authResult.user.id,
    promotedUser: userId,
    newRole: 'admin'
  });
}
```

### Role Verification Bypass

**Prevention:**
```typescript
// Never skip verification
// ❌ WRONG
if (env === 'development') {
  // Skip auth check
}

// ✅ CORRECT
// Always verify, even in development
const authResult = await requireAdmin(request);
```

---

## Testing Authorization

### Test Cases

```typescript
describe('Authorization', () => {
  it('should deny admin access to regular user', async () => {
    const token = await getRegularUserToken();
    const response = await fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status).toBe(403);
  });
  
  it('should allow admin access to admin user', async () => {
    const token = await getAdminUserToken();
    const response = await fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status).toBe(200);
  });
  
  it('should sync custom claims with database', async () => {
    const user = await createUser({ role: 'user' });
    
    // Promote to admin
    await promoteToAdmin(user.firebaseUid);
    
    // Verify claims updated
    const claims = await adminAuth.getUser(user.firebaseUid);
    expect(claims.customClaims?.role).toBe('admin');
  });
});
```

---

## Troubleshooting

### Issue: Custom claims not updating

**Solution:** Force token refresh on client

```typescript
await user.getIdToken(true);
```

### Issue: Role mismatch between database and claims

**Solution:** Sync job to fix mismatches

```typescript
async function syncRoles() {
  const users = await prisma.user.findMany();
  
  for (const user of users) {
    if (user.firebaseUid) {
      await adminAuth.setCustomUserClaims(user.firebaseUid, {
        role: user.role
      });
    }
  }
}
```

---

## Related Documentation

- [Authentication System](./authentication-system.md)
- [API Route Protection](./api-route-protection.md)
- [Security Implementation](./security.md)

---

*Last Updated: December 2025*

