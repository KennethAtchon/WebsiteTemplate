'use client'

import { useAuth } from '@/features/auth/components/firebase-provider'
import { useRouter } from 'next/navigation'
import { useEffect, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'

// Constants
const SIGN_IN_ROUTE = '/sign-in'
const REDIRECT_PARAM = 'redirect_url'
const MIN_LOADING_HEIGHT = 200
const LOADER_SIZE = 8

/**
 * Props for the AuthGate component.
 */
interface AuthGateProps {
  /** Child components to render when authentication requirements are met */
  children: ReactNode
  /** Whether authentication is required to access the content */
  requireAuth?: boolean
  /** Fallback component to render when auth is required but user is not authenticated */
  fallback?: ReactNode
}

/**
 * Authentication gate component that controls access to protected content.
 * Redirects unauthenticated users to sign-in page when authentication is required.
 * 
 * @param children - Content to render when authentication requirements are met
 * @param requireAuth - Whether authentication is required (default: false)
 * @param fallback - Fallback content when auth is required but user is not authenticated
 * @returns Gated content, loading state, or fallback
 */
export default function AuthGate({ 
  children, 
  requireAuth = false, 
  fallback 
}: AuthGateProps) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    // Skip redirect logic while authentication is loading
    if (loading) return

    // Redirect unauthenticated users to sign-in when auth is required
    if (requireAuth && !user) {
      const returnUrl = encodeURIComponent(window.location.href)
      router.push(`${SIGN_IN_ROUTE}?${REDIRECT_PARAM}=${returnUrl}`)
    }
  }, [loading, user, requireAuth, router])

  // Show loading spinner while authentication state is being determined
  if (loading) {
    return (
      <div 
        className="flex items-center justify-center"
        style={{ minHeight: `${MIN_LOADING_HEIGHT}px` }}
      >
        <Loader2 className={`h-${LOADER_SIZE} w-${LOADER_SIZE} animate-spin`} />
      </div>
    )
  }

  // Show fallback or nothing when auth is required but user is not authenticated
  if (requireAuth && !user) {
    return fallback || null
  }

  // Render protected content when authentication requirements are met
  return <>{children}</>
}