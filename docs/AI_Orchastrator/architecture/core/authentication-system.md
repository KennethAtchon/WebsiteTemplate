# Authentication System - Core Architecture

## Overview

Comprehensive Firebase Authentication implementation with server-side token verification, automatic user provisioning, role-based access control, and multi-layered protection.

**Architecture:**
- **Client-Side**: Firebase Auth SDK for authentication
- **Server-Side**: Firebase Admin SDK for token verification
- **Database**: PostgreSQL for user data (Prisma ORM)
- **State Management**: React Context API
- **Route Protection**: AuthGuard component
- **API Protection**: Middleware with token verification

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Client-Side Authentication](#client-side-authentication)
3. [Server-Side Verification](#server-side-verification)
4. [Route Protection](#route-protection)
5. [Authentication Flows](#authentication-flows)
6. [Error Handling](#error-handling)
7. [Best Practices](#best-practices)

---

## Architecture Overview

### Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Side                          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────────┐      ┌──────────────────┐             │
│  │ Sign In Page    │─────>│ FirebaseProvider │             │
│  └─────────────────┘      │  (useAuth hook)  │             │
│                            └────────┬─────────┘             │
│                                     │                        │
│  ┌─────────────────┐               │                        │
│  │   AuthGuard     │<──────────────┘                        │
│  │ (Route Protect) │                                        │
│  └────────┬────────┘                                        │
│           │                                                  │
└───────────┼──────────────────────────────────────────────────┘
            │
            │ ID Token (Bearer)
            │
┌───────────▼──────────────────────────────────────────────────┐
│                        Server Side                           │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────┐                                        │
│  │ API Routes       │                                        │
│  │ /api/...         │                                        │
│  └────────┬─────────┘                                        │
│           │                                                   │
│  ┌────────▼─────────┐      ┌────────────────┐               │
│  │ requireAuth()    │─────>│ Firebase Admin │               │
│  │ requireAdmin()   │      │ verifyIdToken()│               │
│  └────────┬─────────┘      └────────────────┘               │
│           │                                                   │
│  ┌────────▼─────────┐      ┌────────────────┐               │
│  │ Get/Create User  │─────>│   PostgreSQL   │               │
│  │ in Database      │      │    (Prisma)    │               │
│  └──────────────────┘      └────────────────┘               │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

### SSR Authentication (Session Cookie Bridge)

**Problem:** Server Components and Server Actions do not receive an `Authorization` header on normal browser navigations, so relying only on `Authorization: Bearer <idToken>` can cause SSR to behave like the user is logged out.

**Solution:** Create an **HTTP-only Firebase session cookie** after client login, then verify that cookie on the server.

- **Create cookie**: `POST /api/auth/session` with `{ idToken }` (client-side, after sign-in)
- **Clear cookie**: `POST /api/auth/logout` (client-side, before Firebase `signOut`)
- **Server verification**:
  - **Server Components/Actions**: `getServerUser()` from `server-auth.ts` uses **cookies only** (no headers)
  - **API Routes**: `requireAuth()` from `firebase-middleware.ts` prefers **Authorization headers**, falls back to cookies

**Key Separation:**
- **Server Components/Actions** → Use `getServerUser()` / `requireServerAuth()` (cookies only)
- **API Routes** → Use `requireAuth()` / `requireAdmin()` (headers preferred, cookies fallback)

This enables SSR personalization (e.g., `/pricing` “Current plan”, `/orders` requiring auth) without needing client fallbacks everywhere.

---

## Client-Side Authentication

### Firebase Configuration

```typescript
// shared/services/firebase/config.ts
import { initializeApp } from "firebase/auth";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app); // For subscriptions
```

### FirebaseProvider (Authentication Context)

```typescript
// features/auth/components/firebase-provider.tsx
'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { 
  User, 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  updateProfile,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth'
import { auth } from '@/shared/services/firebase/config'

interface AuthContextType {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name?: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within a FirebaseProvider')
  }
  return context
}

export function FirebaseProvider({ children }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user)
      setLoading(false)
    })
    return unsubscribe
  }, [])

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }

  const signUp = async (email: string, password: string, name?: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password)
    if (name && userCredential.user) {
      await updateProfile(userCredential.user, { displayName: name })
    }
  }

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }

  const logout = async () => {
    await signOut(auth)
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
```

### Usage in Components

```typescript
'use client'

import { useAuth } from '@/features/auth/components/firebase-provider'

export function SignInPage() {
  const { signIn, signInWithGoogle } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await signIn(email, password)
      router.push('/dashboard')
    } catch (error) {
      toast.error('Invalid credentials')
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle()
      router.push('/dashboard')
    } catch (error) {
      toast.error('Google sign-in failed')
    }
  }

  return (
    <form onSubmit={handleSignIn}>
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button type="submit">Sign In</button>
      <button type="button" onClick={handleGoogleSignIn}>Sign In with Google</button>
    </form>
  )
}
```

---

## Server-Side Verification

### Firebase Admin SDK

```typescript
// shared/services/firebase/admin.ts
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function initializeFirebaseAdmin() {
  if (getApps().length > 0) return; // Already initialized

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Missing Firebase Admin credentials");
  }

  initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
}

initializeFirebaseAdmin();
export const adminAuth = getAuth();
```

### Authentication Middleware (API Routes)

**Location:** `features/auth/services/firebase-middleware.ts`

Used for **API routes only**. Prefers Authorization headers, falls back to session cookies.

```typescript
// features/auth/services/firebase-middleware.ts
import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from "@/shared/services/firebase/admin"
import { prisma } from '@/shared/services/db/prisma'
import { FIREBASE_SESSION_COOKIE_NAME } from "@/shared/services/auth/session-cookie"

/**
 * Extract token from request (API routes)
 * Priority: Authorization header > Firebase session cookie
 */
function getTokenFromRequest(request: NextRequest): string | null {
  // Primary: Use Authorization header (from authenticatedFetch)
  const authHeader = request.headers.get('authorization')
  if (authHeader) {
    return authHeader.replace('Bearer ', '') || null
  }

  // Fallback: Allow Firebase session cookie (for backward compatibility)
  const cookieToken = request.cookies.get(FIREBASE_SESSION_COOKIE_NAME)?.value
  return cookieToken || null
}

/**
 * Get or create database user for Firebase UID
 * - Creates missing users automatically
 * - Updates timezone from headers
 */
async function getOrCreateDbUser(
  firebaseUid: string,
  decodedToken: { email?: string; name?: string },
  detectedTimezone: string | null
) {
  let dbUser = await prisma.user.findUnique({
    where: { firebaseUid }
  })

  if (!dbUser) {
    // Auto-create user on first authentication
    let userName = 'User';
    try {
      const firebaseUser = await adminAuth.getUser(firebaseUid);
      userName = firebaseUser.displayName || decodedToken.name || 'User';
    } catch (error) {
      userName = decodedToken.name || 'User';
    }
    
    dbUser = await prisma.user.create({
      data: {
        firebaseUid,
        email: decodedToken.email || '',
        name: userName,
        role: 'user', // Default role
        isActive: true,
        timezone: detectedTimezone || 'UTC'
      }
    });
  } else if (detectedTimezone && dbUser.timezone !== detectedTimezone) {
    // Update timezone if changed
    dbUser = await prisma.user.update({
      where: { firebaseUid },
      data: { timezone: detectedTimezone }
    });
  }

  return dbUser;
}

/**
 * Require any authenticated user (API routes)
 * Verifies ID token from header or session cookie from cookie
 */
export async function requireAuth(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify token based on source:
    // - If from Authorization header: verify as ID token (preferred)
    // - If from cookie: verify as session cookie (fallback)
    const decodedToken = request.headers.get('authorization')
      ? await adminAuth.verifyIdToken(token)
      : await adminAuth.verifySessionCookie(token, true)
    
    // Detect timezone from headers
    const detectedTimezone = request.headers.get('x-timezone')
    
    // Get or create database user
    const dbUser = await getOrCreateDbUser(
      decodedToken.uid,
      decodedToken,
      detectedTimezone
    )

    return { 
      firebaseUser: decodedToken,
      userId: decodedToken.uid,
      user: dbUser
    }
  } catch (error) {
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json({ error: 'Token expired' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
}

/**
 * Require admin authentication
 */
export async function requireAdmin(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    
    if (!token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const decodedToken = await adminAuth.verifyIdToken(token)
    const detectedTimezone = request.headers.get('x-timezone')
    const dbUser = await getOrCreateDbUser(decodedToken.uid, decodedToken, detectedTimezone)

    // Check admin role in database (source of truth)
    if (dbUser.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    // Sync Firebase custom claims if needed
    if (decodedToken.role !== dbUser.role) {
      await adminAuth.setCustomUserClaims(decodedToken.uid, { role: dbUser.role });
    }

    return { 
      firebaseUser: decodedToken,
      userId: decodedToken.uid,
      user: dbUser,
      dbUserId: dbUser.id,
      staffId: dbUser.id
    }
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
}
```

### Server-Side Authentication (Server Components/Actions)

**Location:** `shared/services/auth/server-auth.ts`

Used for **Server Components and Server Actions only**. Uses cookies exclusively (no headers).

```typescript
// shared/services/auth/server-auth.ts
import { cookies } from "next/headers";
import { adminAuth } from "@/shared/services/firebase/admin";
import { FIREBASE_SESSION_COOKIE_NAME } from "@/shared/services/auth/session-cookie";

/**
 * Gets authenticated user from session cookie (Server Component/Action)
 * Returns null if not authenticated
 */
export async function getServerUser(): Promise<AuthResult | null> {
  try {
    const cookiesList = await cookies();
    const sessionCookie = cookiesList.get(FIREBASE_SESSION_COOKIE_NAME)?.value;

    if (!sessionCookie) {
      return null;
    }

    // Verify session cookie
    const decodedToken = await adminAuth.verifySessionCookie(
      sessionCookie,
      true
    );

    // Get or create database user
    const dbUser = await getOrCreateDbUser(decodedToken.uid, decodedToken);

    return {
      firebaseUser: decodedToken,
      userId: decodedToken.uid,
      user: dbUser,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Requires authentication for Server Components
 * Redirects to sign-in if not authenticated
 */
export async function requireServerAuth(): Promise<AuthResult> {
  const authResult = await getServerUser();
  if (!authResult) {
    redirect("/sign-in");
  }
  return authResult;
}
```

**Usage in Server Components:**

```typescript
// app/(customer)/account/page.tsx
import { getServerUser } from '@/shared/services/auth/server-auth'
import { redirect } from 'next/navigation'

export default async function AccountPage() {
  const authResult = await getServerUser();
  if (!authResult) {
    redirect('/sign-in');
  }

  const { user } = authResult;
  return <AccountView user={user} />;
}
```

### Using Middleware in API Routes

```typescript
// app/api/users/profile/route.ts
import { requireAuth } from '@/features/auth/services/firebase-middleware'

export async function GET(request: NextRequest) {
  // Authenticate user
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Return error response
  }

  const { user, userId } = authResult;
  
  // User is authenticated, proceed with logic
  return NextResponse.json({ 
    data: {
      id: user.id,
      email: user.email,
      name: user.name
    }
  });
}
```

---

## Route Protection

### AuthGuard Component

```typescript
// features/auth/components/auth-guard.tsx
'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/features/auth/components/firebase-provider'

interface AuthGuardProps {
  children: React.ReactNode
  authType?: 'admin' | 'user'
  publicRoutes?: string[]
}

export function AuthGuard({ children, authType, publicRoutes }: AuthGuardProps) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [isVerified, setIsVerified] = useState(false)
  const [isVerifying, setIsVerifying] = useState(true)

  useEffect(() => {
    // Skip auth/sign-in pages and public routes
    const isAuthRoute = pathname.includes('/sign-in') || pathname.includes('/sign-up')
    const isPublic = publicRoutes?.some(route => pathname.startsWith(route))
    
    if (isAuthRoute || isPublic) {
      setIsVerifying(false)
      return
    }

    async function verifyAccess() {
      if (loading) return

      // User authentication (any authenticated user)
      if (authType === 'user' && !user) {
        const returnUrl = encodeURIComponent(window.location.href)
        router.push(`/sign-in?redirect_url=${returnUrl}`)
        return
      }

      if (authType === 'user' && user) {
        setIsVerified(true)
        setIsVerifying(false)
        return
      }

      // Admin authentication (requires admin role)
      if (authType === 'admin') {
        if (!user) {
          router.push('/sign-in')
          return
        }

        try {
          // Check Firebase custom claims first (no API call)
          const tokenResult = await user.getIdTokenResult(true)
          
          if (tokenResult.claims.role === 'admin') {
            setIsVerified(true)
            setIsVerifying(false)
            return
          }

          // Fallback: Verify via API
          const token = await user.getIdToken()
          const response = await fetch('/api/admin/verify', {
            headers: { Authorization: `Bearer ${token}` }
          })

          if (response.ok) {
            await user.getIdToken(true) // Refresh token
            setIsVerified(true)
            setIsVerifying(false)
          } else {
            router.push('/')
          }
        } catch (error) {
          router.push('/')
        }
      }
    }

    verifyAccess()
  }, [user, loading, router, pathname, authType, publicRoutes])

  if (loading || isVerifying) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!isVerified && authType) {
    return null
  }

  return <>{children}</>
}
```

### Layout-Level Protection

```typescript
// app/admin/layout.tsx
import { AuthGuard } from '@/features/auth/components/auth-guard'

export default function AdminLayout({ children }) {
  return (
    <AuthGuard authType="admin">
      <AdminDashboard>{children}</AdminDashboard>
    </AuthGuard>
  )
}

// app/(customer)/layout.tsx
export default function CustomerLayout({ children }) {
  return (
    <AuthGuard authType="user">
      {children}
    </AuthGuard>
  )
}
```

---

## Authentication Flows

### Complete Sign In Flow (with Session Cookie)

```mermaid
sequenceDiagram
    participant User
    participant SignInPage
    participant FirebaseAuth
    participant AppContext
    participant SessionAPI as /api/auth/session
    participant FirebaseAdmin
    participant Cookie as HTTP Cookie
    participant Router
    
    User->>SignInPage: Enter email/password
    SignInPage->>FirebaseAuth: signInWithEmailAndPassword(email, password)
    FirebaseAuth-->>FirebaseAuth: Validate credentials
    
    alt Valid Credentials
        FirebaseAuth-->>SignInPage: User + ID Token
        SignInPage->>AppContext: onAuthStateChanged(user)
        AppContext->>AppContext: Set user state
        
        Note over AppContext: ensureServerSession() called
        AppContext->>AppContext: user.getIdToken()
        AppContext->>SessionAPI: POST /api/auth/session<br/>{ idToken }
        SessionAPI->>FirebaseAdmin: verifyIdToken(idToken)
        FirebaseAdmin-->>SessionAPI: Decoded token
        SessionAPI->>FirebaseAdmin: createSessionCookie(idToken, expiresIn)
        FirebaseAdmin-->>SessionAPI: Session cookie string
        SessionAPI->>Cookie: Set httpOnly cookie<br/>(14 days, secure, sameSite: strict)
        SessionAPI-->>AppContext: { data: { success: true } }
        
        AppContext-->>SignInPage: Auth state updated
        SignInPage->>Router: router.push('/dashboard')
    else Invalid Credentials
        FirebaseAuth-->>SignInPage: Error (auth/wrong-password)
        SignInPage->>User: Show error toast
    end
```

### Sign Up Flow

```mermaid
sequenceDiagram
    participant User
    participant SignUpPage
    participant FirebaseAuth
    participant AppContext
    participant SessionAPI as /api/auth/session
    participant FirebaseAdmin
    participant Prisma
    participant Cookie as HTTP Cookie
    participant Router
    
    User->>SignUpPage: Enter email/password/name
    SignUpPage->>FirebaseAuth: createUserWithEmailAndPassword(email, password)
    FirebaseAuth-->>FirebaseAuth: Create Firebase user
    
    alt Success
        FirebaseAuth-->>SignUpPage: UserCredential
        SignUpPage->>FirebaseAuth: updateProfile(user, { displayName: name })
        FirebaseAuth-->>SignUpPage: Profile updated
        
        SignUpPage->>AppContext: onAuthStateChanged(user)
        AppContext->>AppContext: Set user state
        
        Note over AppContext: ensureServerSession() called
        AppContext->>AppContext: user.getIdToken()
        AppContext->>SessionAPI: POST /api/auth/session<br/>{ idToken }
        SessionAPI->>FirebaseAdmin: verifyIdToken(idToken)
        FirebaseAdmin-->>SessionAPI: Decoded token
        SessionAPI->>FirebaseAdmin: createSessionCookie(idToken)
        FirebaseAdmin-->>SessionAPI: Session cookie
        SessionAPI->>Cookie: Set httpOnly cookie
        SessionAPI-->>AppContext: Success
        
        Note over AppContext,Prisma: First API call will auto-create DB user
        AppContext->>Router: router.push('/dashboard')
    else Error (email exists, weak password, etc.)
        FirebaseAuth-->>SignUpPage: Error
        SignUpPage->>User: Show error message
    end
```

### Google Sign In Flow

```mermaid
sequenceDiagram
    participant User
    participant SignInPage
    participant FirebaseAuth
    participant Google
    participant AppContext
    participant SessionAPI as /api/auth/session
    participant Cookie as HTTP Cookie
    participant Router
    
    User->>SignInPage: Click "Sign in with Google"
    SignInPage->>FirebaseAuth: signInWithPopup(auth, GoogleAuthProvider)
    FirebaseAuth->>Google: Open Google OAuth popup
    Google->>User: Show Google sign-in
    User->>Google: Enter Google credentials
    Google-->>FirebaseAuth: OAuth token
    FirebaseAuth-->>FirebaseAuth: Create/update Firebase user
    FirebaseAuth-->>SignInPage: User + ID Token
    
    SignInPage->>AppContext: onAuthStateChanged(user)
    AppContext->>AppContext: Set user state
    AppContext->>AppContext: user.getIdToken()
    AppContext->>SessionAPI: POST /api/auth/session<br/>{ idToken }
    SessionAPI->>Cookie: Set httpOnly cookie
    SessionAPI-->>AppContext: Success
    AppContext->>Router: router.push('/dashboard')
```

### Logout Flow

```mermaid
sequenceDiagram
    participant User
    participant Component
    participant LogoutAPI as /api/auth/logout
    participant Cookie as HTTP Cookie
    participant FirebaseAuth
    participant AppContext
    participant Router
    
    User->>Component: Click logout
    Component->>LogoutAPI: POST /api/auth/logout
    LogoutAPI->>Cookie: Clear session cookie<br/>(maxAge: 0)
    LogoutAPI-->>Component: { data: { success: true } }
    
    Component->>FirebaseAuth: signOut(auth)
    FirebaseAuth-->>FirebaseAuth: Clear client-side auth state
    FirebaseAuth-->>AppContext: onAuthStateChanged(null)
    AppContext->>AppContext: Set user = null
    AppContext->>Router: router.push('/sign-in')
```

### API Request Flow (with Token Extraction)

```mermaid
sequenceDiagram
    participant Client
    participant APIRoute
    participant requireAuth
    participant FirebaseAdmin
    participant Prisma
    
    Client->>APIRoute: GET /api/profile<br/>Authorization: Bearer token<br/>(or Cookie: firebase-session)
    APIRoute->>requireAuth: requireAuth(request)
    requireAuth->>requireAuth: getTokenFromRequest(request)
    
    alt Authorization Header Present
        requireAuth->>requireAuth: Extract Bearer token
        requireAuth->>FirebaseAdmin: verifyIdToken(token)
    else Cookie Present (Fallback)
        requireAuth->>requireAuth: Extract session cookie
        requireAuth->>FirebaseAdmin: verifySessionCookie(cookie)
    else No Token
        requireAuth-->>APIRoute: 401 { error: 'Authentication required' }
        APIRoute-->>Client: 401 Unauthorized
    end
    
    alt Valid Token
        FirebaseAdmin-->>requireAuth: Decoded token { uid, email, name }
        requireAuth->>requireAuth: Detect timezone from X-Timezone header
        requireAuth->>Prisma: findUnique({ firebaseUid: uid })
        
        alt User Exists
            Prisma-->>requireAuth: User data
            alt Timezone Changed
                requireAuth->>Prisma: update({ timezone: detectedTimezone })
                Prisma-->>requireAuth: Updated user
            end
        else User Missing (Auto-Create)
            requireAuth->>FirebaseAdmin: getUser(uid) [get displayName]
            FirebaseAdmin-->>requireAuth: Firebase user data
            requireAuth->>Prisma: create({<br/>  firebaseUid: uid,<br/>  email,<br/>  name,<br/>  role: 'user',<br/>  timezone<br/>})
            Prisma-->>requireAuth: Created user
        end
        
        requireAuth-->>APIRoute: { user, userId, firebaseUser }
        APIRoute->>APIRoute: Process request
        APIRoute-->>Client: 200 { data: {...} }
    else Invalid/Expired Token
        FirebaseAdmin-->>requireAuth: Error (expired/invalid)
        requireAuth-->>APIRoute: 401 { error: 'Token expired' }
        APIRoute-->>Client: 401 Unauthorized
    end
```

### SSR Authentication Flow (Server Components)

```mermaid
sequenceDiagram
    participant Browser
    participant ServerComponent
    participant getServerUser
    participant Cookie as Cookies API
    participant FirebaseAdmin
    participant Prisma
    
    Browser->>ServerComponent: Navigate to /account<br/>(No Authorization header)
    ServerComponent->>getServerUser: getServerUser()
    getServerUser->>Cookie: cookies().get('firebase-session')
    
    alt Session Cookie Exists
        Cookie-->>getServerUser: Session cookie value
        getServerUser->>FirebaseAdmin: verifySessionCookie(cookie)
        
        alt Valid Cookie
            FirebaseAdmin-->>getServerUser: Decoded token { uid, email }
            getServerUser->>Prisma: findUnique({ firebaseUid: uid })
            
            alt User Exists
                Prisma-->>getServerUser: User data
            else User Missing
                getServerUser->>Prisma: create({ firebaseUid, email, ... })
                Prisma-->>getServerUser: Created user
            end
            
            getServerUser-->>ServerComponent: { user, userId, firebaseUser }
            ServerComponent->>ServerComponent: Render with user data
            ServerComponent-->>Browser: HTML with personalized content
        else Invalid Cookie
            FirebaseAdmin-->>getServerUser: Error
            getServerUser-->>ServerComponent: null
            ServerComponent->>Browser: redirect('/sign-in')
        end
    else No Cookie
        Cookie-->>getServerUser: undefined
        getServerUser-->>ServerComponent: null
        ServerComponent->>Browser: redirect('/sign-in')
    end
```

### Token Refresh Flow

```mermaid
sequenceDiagram
    participant Client
    participant AppContext
    participant FirebaseAuth
    participant API as API Route
    participant FirebaseAdmin
    
    Note over Client,FirebaseAuth: Token expires after 1 hour
    
    Client->>API: API request<br/>Authorization: Bearer token
    API->>FirebaseAdmin: verifyIdToken(token)
    
    alt Token Expired
        FirebaseAdmin-->>API: Error: auth/id-token-expired
        API-->>Client: 401 { error: 'Token expired' }
        
        Client->>AppContext: Handle 401 error
        AppContext->>FirebaseAuth: user.getIdToken(true)<br/>(force refresh)
        FirebaseAuth->>FirebaseAuth: Refresh token
        FirebaseAuth-->>AppContext: New ID token
        AppContext->>AppContext: Update token in state
        
        Note over AppContext: Retry original request
        AppContext->>API: Retry API request<br/>Authorization: Bearer newToken
        API->>FirebaseAdmin: verifyIdToken(newToken)
        FirebaseAdmin-->>API: Valid token
        API-->>Client: 200 { data: {...} }
    else Token Valid
        FirebaseAdmin-->>API: Valid token
        API-->>Client: 200 { data: {...} }
    end
    
    Note over AppContext: Automatic refresh every 50 minutes
    AppContext->>FirebaseAuth: setInterval(() => {<br/>  user.getIdToken(true)<br/>}, 50 * 60 * 1000)
```

### Admin Verification Flow

```mermaid
sequenceDiagram
    participant Client
    participant AuthGuard
    participant Firebase
    participant APIVerify
    participant DB
    
    Client->>AuthGuard: Access /admin/dashboard
    AuthGuard->>Firebase: user.getIdTokenResult(true)
    Firebase-->>AuthGuard: { claims: { role: ? } }
    
    alt Has Admin Claim
        AuthGuard->>AuthGuard: setIsVerified(true)
        AuthGuard->>Client: Render children
    else No Admin Claim
        AuthGuard->>APIVerify: GET /api/admin/verify
        APIVerify->>DB: Check role in database
        
        alt Is Admin
            DB-->>APIVerify: role='admin'
            APIVerify->>Firebase: setCustomUserClaims({ role: 'admin' })
            APIVerify-->>AuthGuard: 200 OK
            AuthGuard->>Firebase: user.getIdToken(true)
            AuthGuard->>AuthGuard: setIsVerified(true)
            AuthGuard->>Client: Render children
        else Not Admin
            DB-->>APIVerify: role='user'
            APIVerify-->>AuthGuard: 403 Forbidden
            AuthGuard->>Client: router.push('/')
        end
    end
```

---

## Error Handling

### Token Expiration

```typescript
try {
  const decodedToken = await adminAuth.verifyIdToken(token)
} catch (error) {
  if (error.code === 'auth/id-token-expired') {
    return NextResponse.json(
      { error: 'Token expired' },
      { status: 401 }
    )
  }
  return NextResponse.json(
    { error: 'Invalid token' },
    { status: 401 }
  )
}
```

### Client-Side Token Refresh

```typescript
// Automatic token refresh before expiration
useEffect(() => {
  if (!user) return

  const refreshToken = async () => {
    try {
      await user.getIdToken(true) // Force refresh
    } catch (error) {
      console.error('Token refresh failed:', error)
      await logout()
    }
  }

  // Refresh every 50 minutes (tokens expire after 1 hour)
  const interval = setInterval(refreshToken, 50 * 60 * 1000)
  return () => clearInterval(interval)
}, [user])
```

---

## Best Practices

### 1. Always Verify Tokens Server-Side

```typescript
// ✅ CORRECT: Server-side verification
export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;
  // Proceed with authenticated user
}

// ❌ WRONG: Trusting client-side state
export async function GET(request: NextRequest) {
  // No verification
  const data = await fetchData();
  return NextResponse.json({ data });
}
```

### 2. Use Database as Source of Truth for Roles

**Role Determination Strategy:**
- **Database** is the SINGLE SOURCE OF TRUTH for role writes
- **Firebase custom claims** are used for READS (performance optimization)
- Flow: Database (write) → Firebase (sync) → Firebase (read)

```typescript
// ✅ CORRECT: Check database role (source of truth)
const dbUser = await prisma.user.findUnique({ where: { firebaseUid } });
if (dbUser.role !== 'admin') {
  return error403;
}

// ✅ ALSO CORRECT: Read from Firebase claims (fast), sync if missing
const firebaseRole = decodedToken.role;
const dbUser = await prisma.user.findUnique({ where: { firebaseUid } });
let userRole = firebaseRole || dbUser.role;

// Sync database role to Firebase if missing or different
if (!firebaseRole && dbUser.role) {
  await adminAuth.setCustomUserClaims(decodedToken.uid, { role: dbUser.role });
} else if (firebaseRole !== dbUser.role) {
  // Database wins - sync to Firebase
  await adminAuth.setCustomUserClaims(decodedToken.uid, { role: dbUser.role });
  userRole = dbUser.role;
}

// ❌ WRONG: Trust token claims only (no database check)
if (decodedToken.role !== 'admin') {
  return error403;
}
```

### 3. Auto-Create Users on First Authentication

```typescript
// ✅ CORRECT: Automatic user provisioning
let dbUser = await prisma.user.findUnique({ where: { firebaseUid } });
if (!dbUser) {
  dbUser = await prisma.user.create({ data: {...} });
}
```

### 4. Handle Token Expiration Gracefully

```typescript
// Client-side: Refresh token before API calls
const token = await user.getIdToken(); // Auto-refreshes if needed

// Server-side: Return proper error codes
if (error.code === 'auth/id-token-expired') {
  return NextResponse.json({ error: 'Token expired' }, { status: 401 });
}
```

### 5. Protect Routes at Multiple Layers

```
Client-Side: AuthGuard component
     ↓
API Routes: requireAuth/requireAdmin middleware
     ↓
Database: Role validation
```

---

## Security Considerations

### Token Storage

- ✅ **DO**: Let Firebase SDK handle token storage (httpOnly cookies)
- ❌ **DON'T**: Store tokens in localStorage (XSS vulnerable)

### HTTPS Only

- All authentication must happen over HTTPS in production
- Firebase enforces this automatically

### Rate Limiting

- Apply rate limiting to `/api/auth/*` endpoints
- Prevent brute force attacks on sign-in

### Custom Claims Sync

- Always sync database role to Firebase custom claims
- Custom claims improve performance but database is source of truth

---

## Testing Authentication

```typescript
describe('Authentication', () => {
  it('should authenticate valid user', async () => {
    const token = await getValidToken();
    const response = await fetch('/api/profile', {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status).toBe(200);
  });

  it('should reject expired token', async () => {
    const expiredToken = getExpiredToken();
    const response = await fetch('/api/profile', {
      headers: { Authorization: `Bearer ${expiredToken}` }
    });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Token expired' });
  });

  it('should auto-create missing user', async () => {
    const newUserToken = await createFirebaseUser();
    const response = await fetch('/api/profile', {
      headers: { Authorization: `Bearer ${newUserToken}` }
    });
    expect(response.status).toBe(200);
    
    // Verify user created in database
    const dbUser = await prisma.user.findUnique({
      where: { firebaseUid: newUserId }
    });
    expect(dbUser).toBeDefined();
  });
});
```

---

## Troubleshooting

### Issue: "Authentication required" despite being signed in

**Solution:** Token might not be included in request
```typescript
// Ensure token is sent with every request
const token = await user.getIdToken();
await fetch('/api/endpoint', {
  headers: { Authorization: `Bearer ${token}` }
});
```

### Issue: "Admin access required" for valid admin

**Solution:** Custom claims not synced
```typescript
// Force token refresh to get updated claims
await user.getIdToken(true);
```

### Issue: User not found in database

**Solution:** Auto-creation failed, check logs
```typescript
// Manually trigger user creation
await requireAuth(request); // Will auto-create
```

---

## Session Cookie Implementation

### Creating Session Cookies

**Location:** `app/api/auth/session/route.ts`

```typescript
// Client-side: After Firebase sign-in
const idToken = await user.getIdToken();
await fetch('/api/auth/session', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ idToken }),
});

// Server-side: Creates HTTP-only session cookie
const sessionCookie = await adminAuth.createSessionCookie(idToken, {
  expiresIn: 14 * 24 * 60 * 60 * 1000, // 14 days
});

response.cookies.set('firebase-session', sessionCookie, {
  httpOnly: true,
  secure: IS_PRODUCTION,
  sameSite: 'strict',
  path: '/',
  maxAge: 14 * 24 * 60 * 60, // 14 days
});
```

### Clearing Session Cookies

**Location:** `app/api/auth/logout/route.ts`

```typescript
// Client-side: Before Firebase signOut
await fetch('/api/auth/logout', { method: 'POST' });
await signOut(auth);

// Server-side: Clears cookie
response.cookies.set('firebase-session', '', {
  ...getSessionCookieOptions(0),
  maxAge: 0,
});
```

### Cookie Configuration

**Location:** `shared/services/auth/session-cookie.ts`

```typescript
export const FIREBASE_SESSION_COOKIE_NAME = 'firebase-session';

export function getSessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,              // Prevents JavaScript access (XSS protection)
    secure: shouldUseSecureCookies(), // HTTPS only in production
    sameSite: 'strict' as const, // CSRF protection
    path: '/',
    maxAge: maxAgeSeconds,
  };
}
```

## Related Documentation

- [Authorization & Roles](./authorization-roles.md) - Detailed RBAC implementation
- [API Route Protection](./api-route-protection.md) - Multi-layer API security
- [Session Management](./session-management.md) - Session handling patterns (CSRF/rate limiting)
- [Security Implementation](./security.md) - Comprehensive security layers

---

*Last Updated: December 2025*
