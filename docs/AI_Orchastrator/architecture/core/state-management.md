# State Management - Core Architecture

## Overview

Comprehensive state management strategy using React hooks, Context API, and specialized patterns for different types of state. Follows best practices for performance, maintainability, and scalability.

**State Categories:**
- **Local State**: Component-specific state (useState, useReducer)
- **Global State**: App-wide state (Context API)
- **Server State**: API data and cache (React Query, SWR)
- **URL State**: Query parameters and routing
- **Form State**: Form validation and submission (React Hook Form)

---

## Table of Contents

1. [State Classification](#state-classification)
2. [Local State Management](#local-state-management)
3. [Global State with Context](#global-state-with-context)
4. [Server State Management](#server-state-management)
5. [URL State Management](#url-state-management)
6. [Form State Management](#form-state-management)
7. [State Management Patterns](#state-management-patterns)
8. [Best Practices](#best-practices)

---

## State Classification

### Decision Tree: Which State Management?

```
Does the state need to be shared between components?
│
├─ NO → Use Local State (useState, useReducer)
│
└─ YES → Is it server data?
    │
    ├─ YES → Use Server State (React Query, SWR)
    │
    └─ NO → Is it truly global (used in many places)?
        │
        ├─ YES → Use Global State (Context API)
        │
        └─ NO → Can you lift state up or use composition?
            │
            ├─ YES → Use Composition / Lifted State
            │
            └─ NO → Reconsider architecture
```

### State Types Comparison

| Type | Tool | Use Case | Examples |
|------|------|----------|----------|
| Local | useState | Single component | Counter, toggle, input value |
| Local Complex | useReducer | Complex local logic | Multi-step form, game state |
| Global | Context API | App-wide state | Auth, theme, language |
| Server | React Query | API data, caching | User profiles, posts, analytics |
| URL | useSearchParams | Shareable state | Filters, pagination, tabs |
| Form | React Hook Form | Form validation | Sign up, checkout, settings |

---

## Local State Management

### Simple State with useState

```tsx
'use client'

import { useState } from 'react'

function Counter() {
  const [count, setCount] = useState(0)
  const [step, setStep] = useState(1)
  
  const increment = () => setCount(c => c + step)
  const decrement = () => setCount(c => c - step)
  const reset = () => setCount(0)
  
  return (
    <div>
      <h2>Count: {count}</h2>
      <div>
        <button onClick={decrement}>-</button>
        <button onClick={reset}>Reset</button>
        <button onClick={increment}>+</button>
      </div>
      <input 
        type="number" 
        value={step} 
        onChange={(e) => setStep(Number(e.target.value))} 
      />
    </div>
  )
}
```

### Complex State with useReducer

```tsx
'use client'

import { useReducer } from 'react'

// State type
interface TodoState {
  todos: Array<{ id: string; text: string; completed: boolean }>
  filter: 'all' | 'active' | 'completed'
}

// Action types
type TodoAction =
  | { type: 'ADD_TODO'; text: string }
  | { type: 'TOGGLE_TODO'; id: string }
  | { type: 'DELETE_TODO'; id: string }
  | { type: 'SET_FILTER'; filter: TodoState['filter'] }

// Reducer function
function todoReducer(state: TodoState, action: TodoAction): TodoState {
  switch (action.type) {
    case 'ADD_TODO':
      return {
        ...state,
        todos: [
          ...state.todos,
          { id: Date.now().toString(), text: action.text, completed: false }
        ]
      }
    
    case 'TOGGLE_TODO':
      return {
        ...state,
        todos: state.todos.map(todo =>
          todo.id === action.id ? { ...todo, completed: !todo.completed } : todo
        )
      }
    
    case 'DELETE_TODO':
      return {
        ...state,
        todos: state.todos.filter(todo => todo.id !== action.id)
      }
    
    case 'SET_FILTER':
      return {
        ...state,
        filter: action.filter
      }
    
    default:
      return state
  }
}

function TodoApp() {
  const [state, dispatch] = useReducer(todoReducer, {
    todos: [],
    filter: 'all'
  })
  
  const addTodo = (text: string) => {
    dispatch({ type: 'ADD_TODO', text })
  }
  
  const filteredTodos = state.todos.filter(todo => {
    if (state.filter === 'active') return !todo.completed
    if (state.filter === 'completed') return todo.completed
    return true
  })
  
  return (
    <div>
      {/* Todo UI */}
    </div>
  )
}
```

---

## Global State with Context

### Authentication Context (Real Example)

```tsx
// features/auth/components/firebase-provider.tsx
'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { User, onAuthStateChanged } from 'firebase/auth'
import { auth } from '@/shared/services/firebase/config'

interface AuthContextType {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name?: string) => Promise<void>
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

export function FirebaseProvider({ children }: { children: ReactNode }) {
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
    if (name) {
      await updateProfile(userCredential.user, { displayName: name })
    }
  }

  const logout = async () => {
    await signOut(auth)
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
```

### Theme Context Example

```tsx
'use client'

import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextType {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType>({} as ThemeContextType)

export const useTheme = () => useContext(ThemeContext)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')

  useEffect(() => {
    // Load from localStorage
    const stored = localStorage.getItem('theme') as Theme
    if (stored) {
      setTheme(stored)
    } else {
      // Detect system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      setTheme(prefersDark ? 'dark' : 'light')
    }
  }, [])

  useEffect(() => {
    // Apply theme to document
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light')
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
```

### Subscription Context (Real Example)

```tsx
// hooks/use-subscription.ts
'use client'

import { useState, useEffect } from 'react'
import { getAuth } from 'firebase/auth'

export type SubscriptionRole = 'basic' | 'pro' | 'enterprise' | null

export interface SubscriptionAccess {
  role: SubscriptionRole
  hasBasicAccess: boolean
  hasProAccess: boolean
  hasEnterpriseAccess: boolean
  isLoading: boolean
  error: Error | null
}

export function useSubscription(): SubscriptionAccess {
  const [role, setRole] = useState<SubscriptionRole>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const checkSubscription = async () => {
      try {
        const auth = getAuth()
        const user = auth.currentUser

        if (!user) {
          setRole(null)
          setIsLoading(false)
          return
        }

        // Force refresh to get latest custom claims
        const tokenResult = await user.getIdTokenResult(true)
        const stripeRole = tokenResult.claims.stripeRole as string | undefined
        
        setRole((stripeRole as SubscriptionRole) || null)
        setIsLoading(false)
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'))
        setIsLoading(false)
      }
    }

    checkSubscription()

    const auth = getAuth()
    const unsubscribe = auth.onAuthStateChanged(() => {
      checkSubscription()
    })

    return () => unsubscribe()
  }, [])

  return {
    role,
    hasBasicAccess: role === 'basic' || role === 'pro' || role === 'enterprise',
    hasProAccess: role === 'pro' || role === 'enterprise',
    hasEnterpriseAccess: role === 'enterprise',
    isLoading,
    error,
  }
}
```

---

## App Context - Unified Application State

### Application-Wide State Management

**Location:** `project/shared/contexts/app-context.tsx`

The App Context provides unified access to authentication and user-related data throughout the application, consolidating Firebase auth with user profile data from the API.

### Key Features

- **Unified Auth State** - Combines Firebase auth with user profile from API
- **Automatic Profile Sync** - Fetches and syncs user profile on auth state changes
- **Timezone Support** - Includes timezone handling in API requests
- **Type-Safe** - Full TypeScript support with proper types
- **Error Handling** - Built-in error handling and loading states

### Implementation

```typescript
'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '@/shared/services/firebase/config';
import { authenticatedFetchJson } from '@/shared/services/api/authenticated-fetch';
import { addTimezoneHeader } from '@/shared/utils/api/add-timezone-header';

/**
 * User profile data from the API
 */
export interface UserProfile {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  role: string | null;
  timezone: string | null;
}

/**
 * App context type definition
 */
interface AppContextType {
  // Authentication state (from Firebase)
  user: User | null;
  authLoading: boolean;
  profileLoading: boolean;
  profile: UserProfile | null;
  profileError: string | null;

  // Authentication methods
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name?: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;

  // User profile methods
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

/**
 * Hook to access app context
 */
export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

/**
 * App Provider component
 */
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Fetch user profile from API
  const fetchProfile = useCallback(async (firebaseUser: User) => {
    setProfileLoading(true);
    setProfileError(null);

    try {
      const response = await authenticatedFetchJson('/api/customer/profile', {
        headers: addTimezoneHeader({}),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch profile');
      }

      const data = await response.json();
      setProfile(data.data?.user || null);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Failed to fetch profile');
      debugLog.error('Failed to fetch user profile', {
        service: 'app-context',
        operation: 'fetchProfile',
        userId: firebaseUser.uid,
      }, error);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);

      if (firebaseUser) {
        await fetchProfile(firebaseUser);
      } else {
        setProfile(null);
        setProfileError(null);
      }
    });

    return unsubscribe;
  }, [fetchProfile]);

  // Authentication methods
  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string, name?: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(userCredential.user, { displayName: name });
    }
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
  };

  // Profile methods
  const refreshProfile = useCallback(async () => {
    if (user) {
      await fetchProfile(user);
    }
  }, [user, fetchProfile]);

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) throw new Error('Not authenticated');

    try {
      const response = await authenticatedFetchJson('/api/customer/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...addTimezoneHeader({}),
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        throw new Error('Failed to update profile');
      }

      const data = await response.json();
      setProfile(data.data?.user || null);
    } catch (error) {
      debugLog.error('Failed to update profile', {
        service: 'app-context',
        operation: 'updateProfile',
        userId: user.uid,
      }, error);
      throw error;
    }
  };

  const value: AppContextType = {
    user,
    authLoading,
    profileLoading,
    profile,
    profileError,
    signIn,
    signUp,
    signInWithGoogle,
    logout,
    refreshProfile,
    updateProfile,
    isAuthenticated: !!user,
    isAdmin: profile?.role === 'admin',
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
```

### Usage

```typescript
// app/layout.tsx
import { AppProvider } from '@/shared/contexts/app-context';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <AppProvider>
          {children}
        </AppProvider>
      </body>
    </html>
  );
}

// components/user-profile.tsx
'use client';

import { useApp } from '@/shared/contexts/app-context';

export function UserProfile() {
  const { user, profile, profileLoading, isAuthenticated, isAdmin } = useApp();

  if (profileLoading) {
    return <div>Loading profile...</div>;
  }

  if (!isAuthenticated) {
    return <div>Please sign in</div>;
  }

  return (
    <div>
      <h1>Welcome, {profile?.name || user?.email}</h1>
      {isAdmin && <div>Admin Panel</div>}
      <p>Email: {profile?.email}</p>
      <p>Timezone: {profile?.timezone || 'Not set'}</p>
    </div>
  );
}

// components/auth-button.tsx
'use client';

import { useApp } from '@/shared/contexts/app-context';

export function AuthButton() {
  const { user, signIn, signInWithGoogle, logout, isAuthenticated } = useApp();

  if (isAuthenticated) {
    return (
      <div>
        <span>Signed in as {user?.email}</span>
        <button onClick={logout}>Sign Out</button>
      </div>
    );
  }

  return (
    <div>
      <button onClick={() => signIn('user@example.com', 'password')}>
        Sign In
      </button>
      <button onClick={signInWithGoogle}>Sign In with Google</button>
    </div>
  );
}
```

### Benefits

1. **Single Source of Truth** - All auth and profile state in one place
2. **Automatic Sync** - Profile automatically fetched when auth state changes
3. **Type Safety** - Full TypeScript support
4. **Error Handling** - Built-in error states and handling
5. **Timezone Support** - Automatic timezone header in API requests
6. **Easy Access** - Simple `useApp()` hook throughout the app

---

## Server State Management

### Without React Query (Simple)

```tsx
'use client'

import { useState, useEffect } from 'react'

function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function fetchUser() {
      try {
        const response = await fetch(`/api/users/${userId}`)
        const data = await response.json()
        setUser(data)
      } catch (err) {
        setError(err)
      } finally {
        setLoading(false)
      }
    }

    fetchUser()
  }, [userId])

  if (loading) return <div>Loading...</div>
  if (error) return <div>Error: {error.message}</div>
  if (!user) return <div>Not found</div>

  return <div>{user.name}</div>
}
```

### With React Query (Recommended)

```tsx
'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

function UserProfile({ userId }: { userId: string }) {
  const queryClient = useQueryClient()
  
  // Query
  const { data: user, isLoading, error } = useQuery({
    queryKey: ['user', userId],
    queryFn: async () => {
      const response = await fetch(`/api/users/${userId}`)
      return response.json()
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  })
  
  // Mutation
  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<User>) => {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      })
      return response.json()
    },
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['user', userId] })
    }
  })
  
  const handleUpdate = () => {
    updateMutation.mutate({ name: 'New Name' })
  }
  
  if (isLoading) return <div>Loading...</div>
  if (error) return <div>Error: {error.message}</div>
  
  return (
    <div>
      <h1>{user.name}</h1>
      <button onClick={handleUpdate}>Update</button>
    </div>
  )
}
```

---

## URL State Management

### Using Next.js useSearchParams

```tsx
'use client'

import { useSearchParams, useRouter, usePathname } from 'next/navigation'

function ProductFilters() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  
  // Read from URL
  const category = searchParams.get('category') || 'all'
  const sort = searchParams.get('sort') || 'newest'
  const page = parseInt(searchParams.get('page') || '1')
  
  // Update URL
  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set(key, value)
    params.set('page', '1') // Reset page on filter change
    router.push(`${pathname}?${params.toString()}`)
  }
  
  return (
    <div>
      <select 
        value={category} 
        onChange={(e) => updateFilter('category', e.target.value)}
      >
        <option value="all">All Categories</option>
        <option value="electronics">Electronics</option>
        <option value="clothing">Clothing</option>
      </select>
      
      <select 
        value={sort} 
        onChange={(e) => updateFilter('sort', e.target.value)}
      >
        <option value="newest">Newest</option>
        <option value="price-asc">Price: Low to High</option>
        <option value="price-desc">Price: High to Low</option>
      </select>
    </div>
  )
}
```

---

## Form State Management

### With React Hook Form + Zod

```tsx
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
})

type FormData = z.infer<typeof schema>

function SignUpForm() {
  const { 
    register, 
    handleSubmit, 
    formState: { errors, isSubmitting } 
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  })
  
  const onSubmit = async (data: FormData) => {
    await signUp(data.email, data.password)
  }
  
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div>
        <input {...register('email')} placeholder="Email" />
        {errors.email && <span>{errors.email.message}</span>}
      </div>
      
      <div>
        <input {...register('password')} type="password" placeholder="Password" />
        {errors.password && <span>{errors.password.message}</span>}
      </div>
      
      <div>
        <input {...register('confirmPassword')} type="password" placeholder="Confirm Password" />
        {errors.confirmPassword && <span>{errors.confirmPassword.message}</span>}
      </div>
      
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Signing up...' : 'Sign Up'}
      </button>
    </form>
  )
}
```

---

## State Management Patterns

### Pattern 1: Compound State (Multiple Related States)

```tsx
// ❌ BAD: Multiple separate states
const [name, setName] = useState('')
const [email, setEmail] = useState('')
const [age, setAge] = useState(0)

// ✅ GOOD: Single object state
const [user, setUser] = useState({
  name: '',
  email: '',
  age: 0
})

const updateUser = (field: keyof typeof user, value: any) => {
  setUser(prev => ({ ...prev, [field]: value }))
}
```

### Pattern 2: Derived State

```tsx
// ❌ BAD: Storing derived values
const [items, setItems] = useState([])
const [total, setTotal] = useState(0)

const addItem = (item) => {
  setItems([...items, item])
  setTotal(total + item.price) // Can get out of sync!
}

// ✅ GOOD: Calculate derived values
const [items, setItems] = useState([])
const total = items.reduce((sum, item) => sum + item.price, 0)

const addItem = (item) => {
  setItems([...items, item])
}
```

### Pattern 3: State Co-location

```tsx
// ❌ BAD: State too high in tree
function App() {
  const [isModalOpen, setIsModalOpen] = useState(false) // Only used in Dashboard
  
  return (
    <div>
      <Header />
      <Dashboard isModalOpen={isModalOpen} setIsModalOpen={setIsModalOpen} />
      <Footer />
    </div>
  )
}

// ✅ GOOD: State close to where it's used
function Dashboard() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  
  return (
    <div>
      <button onClick={() => setIsModalOpen(true)}>Open Modal</button>
      {isModalOpen && <Modal onClose={() => setIsModalOpen(false)} />}
    </div>
  )
}
```

---

## Best Practices

### 1. Keep State as Local as Possible

```tsx
// ✅ CORRECT: Local state
function Counter() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount(c => c + 1)}>{count}</button>
}

// ❌ WRONG: Unnecessary global state
const CountContext = createContext()
// Don't create context for state that's only used in one component
```

### 2. Use Context for Truly Global State

```tsx
// ✅ CORRECT: Truly global state
- Authentication (used everywhere)
- Theme (used everywhere)
- Language/i18n (used everywhere)

// ❌ WRONG: Not really global
- Form state (use local state)
- Modal state (use local state)
- List filters (use URL state)
```

### 3. Separate Server State from Client State

```tsx
// ✅ CORRECT: Use React Query for server data
const { data: users } = useQuery({ 
  queryKey: ['users'],
  queryFn: fetchUsers
})

// ❌ WRONG: Managing server data in useState
const [users, setUsers] = useState([])
useEffect(() => {
  fetchUsers().then(setUsers)
}, [])
```

### 4. Use Functional Updates for Dependent State

```tsx
// ✅ CORRECT: Functional update
setCount(prev => prev + 1)

// ❌ WRONG: Direct reference (can have stale closure issues)
setCount(count + 1)
```

### 5. Avoid Prop Drilling with Composition

```tsx
// ✅ CORRECT: Composition
function Dashboard() {
  const [user, setUser] = useState(null)
  
  return (
    <div>
      <Header user={user} />
      <Sidebar user={user} />
      <Content>
        <UserProfile user={user} />
      </Content>
    </div>
  )
}

// ✅ EVEN BETTER: Render props / slots
function Dashboard() {
  const [user, setUser] = useState(null)
  
  return (
    <Layout
      header={<Header />}
      sidebar={<Sidebar />}
      content={<UserProfile user={user} />}
    />
  )
}
```

---

## Performance Optimization

### Memoization

```tsx
import { useMemo, useCallback } from 'react'

function ExpensiveComponent({ items }) {
  // Memoize expensive calculation
  const total = useMemo(() => {
    return items.reduce((sum, item) => sum + item.price, 0)
  }, [items])
  
  // Memoize callback
  const handleClick = useCallback((id) => {
    console.log('Clicked:', id)
  }, [])
  
  return <div>{total}</div>
}
```

---

## Related Documentation

- [Component Architecture](./component-architecture.md) - Component patterns
- [Authentication System](./authentication-system.md) - Auth state management
- [TypeScript Patterns](./typescript-patterns.md) - Type-safe state

---

*Last Updated: December 2025*

