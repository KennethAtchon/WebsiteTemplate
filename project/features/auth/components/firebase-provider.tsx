'use client'
import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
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
import { debugLog } from '@/shared/utils/debug'

/**
 * Authentication context type definition.
 */
interface AuthContextType {
  /** Current authenticated user or null */
  user: User | null
  /** Whether authentication state is being determined */
  loading: boolean
  /** Sign in with email and password */
  signIn: (email: string, password: string) => Promise<void>
  /** Sign up with email, password, and optional display name */
  signUp: (email: string, password: string, name?: string) => Promise<void>
  /** Sign in with Google OAuth popup */
  signInWithGoogle: () => Promise<void>
  /** Sign out current user */
  logout: () => Promise<void>
  /** Get current user's ID token */
  getIdToken: () => Promise<string | null>
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType)

/**
 * Hook to access authentication context.
 * Must be used within a FirebaseProvider.
 * 
 * @throws Error if used outside of FirebaseProvider
 * @returns Authentication context with user state and auth methods
 */
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within a FirebaseProvider')
  }
  return context
}

/**
 * Props for the FirebaseProvider component.
 */
interface FirebaseProviderProps {
  /** Child components that will have access to auth context */
  children: ReactNode
}

/**
 * Firebase authentication provider component.
 * Provides authentication state and methods to child components.
 */
export function FirebaseProvider({ children }: FirebaseProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      debugLog.info('Authentication state changed', 
        { service: 'firebase-provider', operation: 'onAuthStateChanged' },
        { userId: user?.uid || 'anonymous', isAuthenticated: !!user }
      )
      setUser(user)
      setLoading(false)
    })
    return unsubscribe
  }, [])

  /**
   * Signs in user with email and password.
   */
  const signIn = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password)
      debugLog.info('User signed in successfully', 
        { service: 'firebase-provider', operation: 'signIn' },
        { email }
      )
    } catch (error) {
      debugLog.error('Sign in failed', 
        { service: 'firebase-provider', operation: 'signIn' },
        error
      )
      throw error
    }
  }

  /**
   * Creates new user account with email, password, and optional display name.
   */
  const signUp = async (email: string, password: string, name?: string) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      if (name && userCredential.user) {
        await updateProfile(userCredential.user, { displayName: name })
      }
      debugLog.info('User signed up successfully', 
        { service: 'firebase-provider', operation: 'signUp' },
        { email, hasDisplayName: !!name }
      )
    } catch (error) {
      debugLog.error('Sign up failed', 
        { service: 'firebase-provider', operation: 'signUp' },
        error
      )
      throw error
    }
  }

  /**
   * Signs in user with Google OAuth popup.
   */
  const signInWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider()
      await signInWithPopup(auth, provider)
      debugLog.info('Google sign in successful', 
        { service: 'firebase-provider', operation: 'signInWithGoogle' }
      )
    } catch (error) {
      debugLog.error('Google sign in failed', 
        { service: 'firebase-provider', operation: 'signInWithGoogle' },
        error
      )
      throw error
    }
  }

  /**
   * Signs out current user.
   */
  const logout = async () => {
    try {
      await signOut(auth)
      debugLog.info('User logged out successfully', 
        { service: 'firebase-provider', operation: 'logout' }
      )
    } catch (error) {
      debugLog.error('Logout failed', 
        { service: 'firebase-provider', operation: 'logout' },
        error
      )
      throw error
    }
  }

  /**
   * Gets current user's ID token for API authentication.
   */
  const getIdToken = async () => {
    if (!user) return null
    try {
      return await user.getIdToken()
    } catch (error) {
      debugLog.error('Failed to get ID token', 
        { service: 'firebase-provider', operation: 'getIdToken' },
        error
      )
      throw error
    }
  }

  const value = {
    user,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    logout,
    getIdToken
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}