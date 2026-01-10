# Authentication & Authorization - Core Architecture

## Overview

Comprehensive Firebase Authentication with role-based access control, server-side verification, and session management.

**System Components:**
- **Client**: Firebase Auth SDK for authentication flows
- **Server**: Firebase Admin SDK for token verification
- **Database**: PostgreSQL for user data and roles (Prisma)
- **Session**: Managed by Firebase Auth SDK
- **Authorization**: Role-based access control (RBAC) with custom claims

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Client-Side Authentication](#client-side-authentication)
3. [Server-Side Verification](#server-side-verification)
4. [Role-Based Access Control](#role-based-access-control)
5. [Route Protection](#route-protection)
6. [Authentication Flows](#authentication-flows)
7. [Best Practices](#best-practices)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Side                          │
├─────────────────────────────────────────────────────────────┤
│  Sign In/Up → AppProvider → AuthGuard → Protected UI  │
│  ↓                                                           │
│  ID Token (JWT) → localStorage/sessionStorage               │
└────────────────────────┬────────────────────────────────────┘
                         │
                         │ Authorization: Bearer {token}
                         │
┌────────────────────────▼────────────────────────────────────┐
│                        Server Side                          │
├─────────────────────────────────────────────────────────────┤
│  API Route → requireAuth() → Verify Token → Get/Create User │
│                ↓                   ↓                         │
│         Firebase Admin        PostgreSQL                    │
│         verifyIdToken()       (role, profile)               │
└─────────────────────────────────────────────────────────────┘
```

---

## Client-Side Authentication

**Location:** `features/auth/`, `shared/services/firebase/`

### Firebase Configuration

```typescript
// shared/services/firebase/config.ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  // ... other config
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
```

### AppContext (useApp Hook)

**Location:** `shared/contexts/app-context.tsx`

The application uses a unified `AppProvider` that combines Firebase authentication with user profile data from the API. This provides a single source of truth for both auth state and user profile.

```typescript
// shared/contexts/app-context.tsx
'use client'

import { createContext, useContext } from 'react'
import { User } from 'firebase/auth'
import useSWR from 'swr'
import { useSWRFetcher } from '@/shared/hooks/use-swr-fetcher'

interface AppContextType {
  // Auth state
  user: User | null
  authLoading: boolean
  profile: UserProfile | null
  profileLoading: boolean
  
  // Auth methods
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name?: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  logout: () => Promise<void>
  
  // Profile methods
  refreshProfile: () => Promise<void>
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>
  
  // Computed
  isAuthenticated: boolean
  isAdmin: boolean
}

export const AppContext = createContext<AppContextType | undefined>(undefined)

export function useApp(): AppContextType {
  const context = useContext(AppContext)
  return context ?? defaultContext
}

// Usage in components
export function MyComponent() {
  const { user, profile, signIn, logout, isAdmin } = useApp()
  // ...
}
```

**Key Features:**
- Unified auth + profile state management
- SWR for profile data caching (5-minute cache)
- Automatic profile fetching when user is authenticated
- Profile update methods with cache invalidation
- Admin role checking from profile data

### Sign In Component

```typescript
'use client'

import { useState } from 'react'
import { useApp } from '@/shared/contexts/app-context'
import { useRouter } from 'next/navigation'

export function SignInForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { signIn } = useApp()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      await signIn(email, password)
      router.push('/account') // Redirect after sign in
    } catch (err) {
      setError('Failed to sign in. Check your credentials.')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p>{error}</p>}
      <button type="submit">Sign In</button>
    </form>
  )
}
```

---

## Server-Side Verification

**Location:** `features/auth/services/firebase-middleware.ts`

### Token Verification

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/shared/services/firebase/admin'
import prisma from '@/shared/services/db/prisma'

/**
 * Requires authentication for API route
 * Verifies Firebase token and provisions user in database
 */
export async function requireAuth(request: NextRequest) {
  // Extract token from Authorization header
  const authHeader = request.headers.get('Authorization')
  const token = authHeader?.replace('Bearer ', '')

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Verify Firebase token
    const decodedToken = await adminAuth.verifyIdToken(token)
    
    // Get or create user in database
    let user = await prisma.user.findUnique({
      where: { id: decodedToken.uid }
    })

    if (!user) {
      // Auto-provision user
      user = await prisma.user.create({
        data: {
          id: decodedToken.uid,
          email: decodedToken.email!,
          name: decodedToken.name || null,
          role: 'user', // Default role
        }
      })
    }

    // Return auth result
    return {
      user,
      firebaseUser: decodedToken,
    }
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }
}

/**
 * Requires admin role
 */
export async function requireAdmin(request: NextRequest) {
  const authResult = await requireAuth(request)
  
  if (authResult instanceof NextResponse) {
    return authResult // Auth failed
  }

  if (authResult.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden: Admin only' }, { status: 403 })
  }

  return authResult
}
```

### Usage in API Routes

```typescript
// app/api/customer/profile/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/features/auth/services/firebase-middleware'
import prisma from '@/shared/services/db/prisma'

export async function GET(request: NextRequest) {
  // Verify authentication
  const authResult = await requireAuth(request)
  if (authResult instanceof NextResponse) {
    return authResult // Return 401 error
  }

  // authResult contains verified user
  const profile = await prisma.user.findUnique({
    where: { id: authResult.user.id }
  })

  return NextResponse.json({ profile })
}
```

---

## Role-Based Access Control

### Role System

```typescript
type UserRole = 'user' | 'admin'

// Database model
model User {
  id    String @id // Firebase UID
  email String @unique
  role  String @default("user")  // Source of truth
}

// Firebase custom claim
interface CustomClaims {
  role?: string  // Synced from database for fast reads
}
```

### Role Hierarchy

```
admin (highest privilege)
  ├─ Full system access
  ├─ Customer management
  ├─ Order management
  └─ Admin dashboard

user (standard)
  ├─ Own profile access
  ├─ Subscription management
  └─ Calculator access
```

### Setting Custom Claims

```typescript
// After role update in database
import { adminAuth } from '@/shared/services/firebase/admin'

// Update database
await prisma.user.update({
  where: { id: userId },
  data: { role: 'admin' }
})

// Sync custom claim
await adminAuth.setCustomUserClaims(userId, { role: 'admin' })

// User must refresh token to get new claims
// Client: await user.getIdToken(true)
```

### Server-Side Role Check

```typescript
export async function requireAdmin(request: NextRequest) {
  const authResult = await requireAuth(request)
  
  if (authResult instanceof NextResponse) {
    return authResult
  }

  // Check role from database (source of truth)
  if (authResult.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return authResult
}
```

### Client-Side Role Check

```typescript
'use client'

import { useApp } from '@/shared/contexts/app-context'

export function AdminDashboard() {
  const { isAdmin, authLoading } = useApp()

  if (authLoading) {
    return <div>Loading...</div>
  }

  if (!isAdmin) {
    return <div>Access Denied</div>
  }

  return <div>Admin Dashboard</div>
}
```

---

## Route Protection

### AuthGuard Component

```typescript
// features/auth/components/auth-guard.tsx
'use client'

import { useApp } from '@/shared/contexts/app-context'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useApp()
  const router = useRouter()

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/sign-in')
    }
  }, [user, authLoading, router])

  if (authLoading) {
    return <div>Loading...</div>
  }

  if (!user) {
    return null
  }

  return <>{children}</>
}
```

### Usage in Pages

```typescript
// app/(customer)/(main)/account/page.tsx
import { AuthGuard } from '@/features/auth/components/auth-guard'

export default function AccountPage() {
  return (
    <AuthGuard>
      <AccountContent />
    </AuthGuard>
  )
}
```

---

## Authentication Flows

### Sign In Flow

```
1. User enters email/password
2. Client: signInWithEmailAndPassword()
3. Firebase: returns ID token
4. Client: stores token in memory
5. Client: sends API request with token in Authorization header
6. Server: verifies token with Firebase Admin
7. Server: gets/creates user in database
8. Server: returns response
```

### Sign Up Flow

```
1. User enters email/password/name
2. Client: createUserWithEmailAndPassword()
3. Firebase: creates user, returns ID token
4. Client: updateProfile() with name
5. Client: sends first API request
6. Server: auto-provisions user in database with 'user' role
7. Server: returns response
```

### Google Sign-In Flow

```
1. User clicks "Sign in with Google"
2. Client: signInWithPopup(GoogleAuthProvider)
3. Firebase: OAuth flow, returns ID token
4. Client: sends API request
5. Server: auto-provisions user with Google email/name
```

### Token Refresh

```
Client: user.getIdToken(true) // Force refresh
  ↓
Firebase: issues new token with latest claims
  ↓
Client: uses new token for subsequent requests
```

---

## Best Practices

### Security

- ✅ Always verify tokens server-side (never trust client)
- ✅ Store tokens in memory, not localStorage (XSS protection)
- ✅ CSRF tokens bound to Firebase UID (encrypted with AES-256-GCM)
- ✅ Validate user roles server-side (don't rely on client checks)
- ✅ Use Firebase Admin SDK only server-side (never expose service account)
- ✅ No custom session IDs (Firebase handles sessions)

### Performance

- ✅ Use custom claims for role checks (avoid database queries)
- ✅ Cache user data with appropriate TTL
- ✅ Auto-provision users on first API request
- ✅ Use onAuthStateChanged for real-time auth state

### Error Handling

- ✅ Return 401 for missing/invalid tokens
- ✅ Return 403 for insufficient permissions
- ✅ Log authentication errors server-side
- ✅ Show user-friendly error messages client-side

### User Experience

- ✅ Show loading state during auth check
- ✅ Redirect to sign-in if not authenticated
- ✅ Preserve intended destination after sign-in
- ✅ Handle OAuth provider errors gracefully

---

## Related Documentation

- [Security](./security.md) - CSRF, CORS, rate limiting, PII sanitization
- [API Architecture](./api.md) - API routes, protection, error handling
- [Error Handling](./error-handling.md) - Error patterns and logging

---

*Last Updated: January 2026*
