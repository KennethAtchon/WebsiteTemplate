# Firebase Integration - Domain Architecture

## Overview

CalcPro uses Firebase for authentication (Firebase Auth), subscription management (Firestore + Firebase Stripe Extension), and real-time data synchronization. This integration provides a scalable, secure foundation for user management and subscription lifecycle automation.

**Key Components:**
- **Firebase Auth:** Client and server-side authentication
- **Firestore:** Subscription data storage (via Firebase Stripe Extension)
- **Firebase Admin SDK:** Server-side operations and custom claims
- **Firebase Stripe Extension:** Automated Stripe-Firestore sync

---

## Table of Contents

1. [Firebase Configuration](#firebase-configuration)
2. [Firebase Auth Integration](#firebase-auth-integration)
3. [Firebase Admin SDK](#firebase-admin-sdk)
4. [Firestore Structure](#firestore-structure)
5. [Firebase Stripe Extension](#firebase-stripe-extension)
6. [Custom Claims System](#custom-claims-system)
7. [Best Practices](#best-practices)

---

## Firebase Configuration

### Client-Side Configuration

**Location:** `project/shared/services/firebase/config.ts`

```typescript
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import {
  FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN,
  FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID,
} from "@/shared/utils/config/envUtil";

const firebaseConfig = {
  apiKey: FIREBASE_API_KEY,
  authDomain: FIREBASE_AUTH_DOMAIN,
  projectId: FIREBASE_PROJECT_ID,
  storageBucket: FIREBASE_STORAGE_BUCKET,
  messagingSenderId: FIREBASE_MESSAGING_SENDER_ID,
  appId: FIREBASE_APP_ID,
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
```

### Environment Variables

```bash
# Client-side (public)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Server-side (private)
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

---

## Firebase Auth Integration

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Client (FirebaseProvider)
    participant Firebase Auth
    participant API Server
    participant Firebase Admin
    participant Prisma DB

    User->>Client: Sign in with email/password
    Client->>Firebase Auth: signInWithEmailAndPassword()
    Firebase Auth-->>Client: ID Token + User data
    Client->>Client: Store user in context
    Client-->>User: Authenticated

    User->>API Server: API request with ID token
    API Server->>Firebase Admin: verifyIdToken(token)
    Firebase Admin-->>API Server: Decoded token + custom claims
    API Server->>Prisma DB: getOrCreateDbUser()
    Prisma DB-->>API Server: User record
    API Server-->>User: API response
```

### Client-Side: FirebaseProvider

**Location:** `project/features/auth/components/firebase-provider.tsx`

```typescript
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { auth } from '@/shared/services/firebase/config';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signUp = async (email: string, password: string) => {
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within FirebaseProvider');
  }
  return context;
}
```

### Server-Side: Token Verification

**Location:** `project/shared/middleware/auth-middleware.ts`

```typescript
import { adminAuth } from '@/shared/services/firebase/admin';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/shared/services/db/prisma';

export async function requireAuth(request: NextRequest) {
  try {
    // Extract token from Authorization header
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);

    // Verify token with Firebase Admin
    const decodedToken = await adminAuth.verifyIdToken(token);
    
    // Get or create user in Prisma
    const user = await getOrCreateDbUser(decodedToken);

    return {
      firebaseUser: decodedToken,
      user: user,
    };
  } catch (error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

async function getOrCreateDbUser(decodedToken: any) {
  const firebaseUid = decodedToken.uid;
  const email = decodedToken.email;

  let user = await prisma.user.findUnique({
    where: { firebaseUid },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        firebaseUid,
        email,
        name: decodedToken.name || email.split('@')[0],
      },
    });
  }

  return user;
}
```

---

## Firebase Admin SDK

### Server-Side Initialization

**Location:** `project/shared/services/firebase/admin.ts`

```typescript
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import {
  FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY,
} from "@/shared/utils/config/envUtil";

/**
 * Initialize Firebase Admin SDK if not already initialized
 */
function initializeFirebaseAdmin(): void {
  if (getApps().length > 0) {
    return; // Already initialized
  }

  const projectId = FIREBASE_PROJECT_ID?.trim();
  const clientEmail = FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Missing required Firebase Admin environment variables: " +
      "NEXT_PUBLIC_FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY"
    );
  }

  initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

// Initialize Firebase Admin
initializeFirebaseAdmin();

export const adminAuth = getAuth();
```

### Admin SDK Usage

```typescript
import { adminAuth } from '@/shared/services/firebase/admin';
import { getFirestore } from 'firebase-admin/firestore';

// Verify ID tokens
const decodedToken = await adminAuth.verifyIdToken(idToken);

// Set custom claims
await adminAuth.setCustomUserClaims(uid, { stripeRole: 'pro' });

// Query Firestore
const db = getFirestore();
const subscriptions = await db.collection('customers')
  .doc(userId)
  .collection('subscriptions')
  .get();
```

---

## Firestore Structure

### Data Model

```
firestore
└── customers (collection)
    └── {userId} (document)
        ├── email: string
        ├── stripeId: string
        ├── checkout_sessions (subcollection)
        │   └── {sessionId} (document)
        │       ├── mode: 'subscription' | 'payment'
        │       ├── price: string (Stripe Price ID)
        │       ├── success_url: string
        │       ├── cancel_url: string
        │       ├── url: string (populated by Extension)
        │       └── created: timestamp
        └── subscriptions (subcollection)
            └── {subscriptionId} (document)
                ├── status: 'active' | 'canceled' | 'past_due' | 'unpaid' | 'trialing'
                ├── role: 'basic' | 'pro' | 'enterprise'
                ├── current_period_start: timestamp
                ├── current_period_end: timestamp
                ├── cancel_at_period_end: boolean
                ├── items: array
                │   └── price: object
                │       ├── id: string
                │       ├── unit_amount: number
                │       └── interval: 'month' | 'year'
                └── metadata: object
```

### Querying Subscriptions

```typescript
import { getFirestore } from 'firebase-admin/firestore';

const db = getFirestore();

// Get user's active subscriptions
const subscriptionsSnap = await db
  .collection('customers')
  .doc(userId)
  .collection('subscriptions')
  .where('status', 'in', ['active', 'trialing'])
  .get();

const activeSubscriptions = subscriptionsSnap.docs.map(doc => ({
  id: doc.id,
  ...doc.data(),
}));
```

---

## Firebase Stripe Extension

### How It Works

The Firebase Stripe Extension automates subscription management:

1. **Checkout Session Creation:**
   - Client creates a document in `customers/{userId}/checkout_sessions`
   - Extension listens for new documents
   - Extension creates Stripe checkout session
   - Extension writes `url` field back to document

2. **Subscription Lifecycle:**
   - Extension listens to Stripe webhooks
   - Extension syncs subscription data to Firestore
   - Extension updates custom claims on Firebase Auth

3. **Custom Claims:**
   - Extension sets `stripeRole` claim based on subscription
   - Custom claims are included in ID tokens
   - No additional API calls needed for role checks

### Creating Checkout Sessions

**Location:** `project/features/payments/services/stripe-checkout.ts`

```typescript
import { collection, addDoc, onSnapshot } from "firebase/firestore";
import { db } from "@/shared/services/firebase/config";

export function createCheckoutSession(
  userId: string,
  sessionData: CheckoutSessionData,
  timeoutMs: number = 30000
): Promise<CheckoutResult> {
  return new Promise((resolve) => {
    let resolved = false;

    const resolveOnce = (result: CheckoutResult) => {
      if (!resolved) {
        resolved = true;
        resolve(result);
      }
    };

    // Create checkout session document in Firestore
    addDoc(
      collection(db, 'customers', userId, 'checkout_sessions'),
      sessionData
    )
      .then((docRef) => {
        // Listen for Extension to populate the checkout URL
        const unsubscribe = onSnapshot(docRef, (snap) => {
          const data = snap.data();

          if (data?.error) {
            unsubscribe();
            resolveOnce({ error: new Error(data.error.message) });
            return;
          }

          if (data?.url) {
            unsubscribe();
            resolveOnce({ url: data.url });
          }
        });

        // Timeout handling
        setTimeout(() => {
          unsubscribe();
          resolveOnce({
            error: new Error('Payment setup is taking too long. Please try again.'),
          });
        }, timeoutMs);
      })
      .catch((error) => {
        resolveOnce({ error });
      });
  });
}

// Convenience wrapper for subscriptions
export async function createSubscriptionCheckout(
  userId: string,
  priceId: string,
  options: Partial<CheckoutSessionData> = {}
): Promise<CheckoutResult> {
  const sessionData: any = {
    mode: "subscription",
    price: priceId, // Firebase Extension expects 'price', not 'price_id'
    success_url: `${window.location.origin}/payment/success?type=subscription`,
    cancel_url: `${window.location.origin}/payment/cancel`,
    automatic_tax: false,
    allow_promotion_codes: true,
    ...options,
  };

  return createCheckoutSession(userId, sessionData);
}
```

### Extension Configuration

The Firebase Stripe Extension is configured in the Firebase Console:

- **Extension ID:** `firestore-stripe-payments`
- **Stripe Secret Key:** Set via Firebase Console
- **Products and Prices:** Managed in Stripe Dashboard
- **Sync Custom Claims:** Enabled (sets `stripeRole` claim)
- **Webhook Secret:** Automatically managed by Extension

**⚠️ IMPORTANT: Stripe Product Metadata Required**

For the Extension to set the `stripeRole` custom claim, you **must** add metadata to your Stripe products:

1. Go to Stripe Dashboard → Products
2. For each product, add metadata:
   - **Key:** `firebaseRole`
   - **Value:** `basic`, `pro`, or `enterprise` (depending on tier)

**Example:**
- Product `prod_TWTXj1UeJcW6vz` (Basic) → Metadata: `firebaseRole: "basic"`
- Product `prod_TWTYPXmd7zh3kP` (Pro) → Metadata: `firebaseRole: "pro"`
- Product `prod_TWTYPkmPHd8GF4` (Enterprise) → Metadata: `firebaseRole: "enterprise"`

**Troubleshooting:** If `stripeRole` is missing after subscription, see [Missing stripeRole Custom Claim](../../troubleshooting/stripe-role-missing.md)

---

## Custom Claims System

### How Custom Claims Work

Firebase custom claims are included in ID tokens:

```typescript
// Example decoded ID token
{
  "uid": "user123",
  "email": "user@example.com",
  "stripeRole": "pro",  // ← Custom claim set by Firebase Extension
  "iat": 1701234567,
  "exp": 1701238167
}
```

### Client-Side: Reading Custom Claims

```typescript
import { useAuth } from '@/features/auth/components/firebase-provider';

function MyComponent() {
  const { user } = useAuth();

  // Force token refresh to get latest claims
  useEffect(() => {
    if (user) {
      user.getIdTokenResult(true).then((idTokenResult) => {
        const stripeRole = idTokenResult.claims.stripeRole;
        console.log('Current subscription tier:', stripeRole);
      });
    }
  }, [user]);
}
```

### Server-Side: Validating Custom Claims

```typescript
// In API route
const authResult = await requireAuth(request);
const stripeRole = authResult.firebaseUser.stripeRole as string | undefined;

if (stripeRole !== 'enterprise') {
  return NextResponse.json(
    { error: 'Enterprise subscription required' },
    { status: 403 }
  );
}
```

---

## Best Practices

### 1. Separate Client and Server Firebase Instances

```typescript
// ✅ CORRECT: Use client SDK in client components
import { auth, db } from '@/shared/services/firebase/config';

// ✅ CORRECT: Use Admin SDK in API routes
import { adminAuth } from '@/shared/services/firebase/admin';
import { getFirestore } from 'firebase-admin/firestore';

// ❌ WRONG: Don't use Admin SDK in client components
// ❌ WRONG: Don't use client SDK in API routes
```

### 2. Always Verify Tokens Server-Side

```typescript
// ✅ CORRECT: Server verifies token
export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;
  
  // Token verified, proceed with logic
}

// ❌ WRONG: Trust client-side authentication only
export async function GET(request: NextRequest) {
  // No token verification - anyone can call this
}
```

### 3. Handle Firebase Initialization Errors

```typescript
// ✅ CORRECT: Validate environment variables
if (!FIREBASE_API_KEY || !FIREBASE_PROJECT_ID) {
  throw new Error('Missing Firebase configuration');
}

const app = initializeApp(firebaseConfig);

// ❌ WRONG: No validation
const app = initializeApp({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, // Could be undefined
});
```

### 4. Use Firestore Security Rules

```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Customers can only read their own data
    match /customers/{userId} {
      allow read: if request.auth.uid == userId;
      
      // Only Firebase Extension can write subscriptions
      match /subscriptions/{subscriptionId} {
        allow read: if request.auth.uid == userId;
        allow write: if false; // Only Extension writes
      }
      
      // Customers can create checkout sessions
      match /checkout_sessions/{sessionId} {
        allow read, create: if request.auth.uid == userId;
        allow update, delete: if false; // Only Extension writes
      }
    }
  }
}
```

### 5. Refresh Tokens for Latest Claims

```typescript
// ✅ CORRECT: Force token refresh after subscription change
const user = auth.currentUser;
if (user) {
  await user.getIdToken(true); // true = force refresh
  const idTokenResult = await user.getIdTokenResult();
  const updatedRole = idTokenResult.claims.stripeRole;
}

// ❌ WRONG: Use cached token (may have stale claims)
const idTokenResult = await user.getIdTokenResult(); // Uses cache
```

---

## Related Documentation

- [Authentication System](../core/authentication-system.md)
- [Subscription Architecture](./subscription-architecture.md)
- [Payment Flows](./payment-flows.md)
- [Authorization Roles](../core/authorization-roles.md)

---

*Last Updated: December 2025*

