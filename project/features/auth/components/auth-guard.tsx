'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/features/auth/components/firebase-provider'
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch'
import { debugLog } from '@/shared/utils/debug'
import { Loader2 } from 'lucide-react'

interface AuthGuardProps {
  children: React.ReactNode
  /** Force a specific auth type, otherwise auto-detects from pathname */
  authType?: 'admin' | 'user'
  /** List of public routes that don't require authentication (relative paths) */
  publicRoutes?: string[]
}

interface VerificationState {
  isVerified: boolean
  isVerifying: boolean
}

const INITIAL_VERIFICATION_STATE: VerificationState = {
  isVerified: false,
  isVerifying: true,
}

const SIGN_IN_ROUTE = '/sign-in'
const ADMIN_ROUTE_PREFIX = '/admin'
const CUSTOMER_AUTH_ROUTE_PREFIX = '/(customer)/(auth)'

/**
 * Determines if the current route requires admin authentication
 */
function isAdminRoute(pathname: string): boolean {
  return pathname.startsWith(ADMIN_ROUTE_PREFIX)
}

/**
 * Determines if the current route is an auth page (sign-in, sign-up)
 * These routes should not be protected
 */
function isAuthRoute(pathname: string): boolean {
  return pathname.includes('/sign-in') || pathname.includes('/sign-up')
}

/**
 * Determines if the current route is a public route
 */
function isPublicRoute(pathname: string, publicRoutes?: string[]): boolean {
  if (!publicRoutes || publicRoutes.length === 0) return false
  return publicRoutes.some(route => pathname === route || pathname.startsWith(route))
}

/**
 * Unified authentication guard component that automatically detects
 * whether a route requires admin or user authentication based on the pathname.
 * 
 * - Admin routes (/admin/*): Requires admin verification via /api/admin/verify
 * - Customer routes (/(customer)/*): Requires user authentication
 * - Auth routes (/sign-in, /sign-up): No protection (allows access)
 */
export function AuthGuard({ children, authType, publicRoutes }: AuthGuardProps) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [verificationState, setVerificationState] = useState<VerificationState>(INITIAL_VERIFICATION_STATE)
  const { authenticatedFetch } = useAuthenticatedFetch()

  // Determine auth type from pathname if not explicitly provided
  const requiresAdmin = authType === 'admin' || (authType === undefined && isAdminRoute(pathname))
  const requiresUser = authType === 'user' || (authType === undefined && !isAdminRoute(pathname) && !isAuthRoute(pathname) && !isPublicRoute(pathname, publicRoutes))

  useEffect(() => {
    // Skip auth routes (sign-in, sign-up) and public routes
    if (isAuthRoute(pathname) || isPublicRoute(pathname, publicRoutes)) {
      setVerificationState({
        isVerified: true,
        isVerifying: false,
      })
      return
    }

    async function verifyAccess() {
      if (loading) return

      // User authentication check
      if (requiresUser && !requiresAdmin) {
        if (!user) {
          debugLog.info('No user found, redirecting to sign-in', { 
            service: 'auth-guard',
            pathname 
          })
          const returnUrl = encodeURIComponent(window.location.href)
          router.push(`${SIGN_IN_ROUTE}?redirect_url=${returnUrl}`)
          return
        }
        
        // User is authenticated
        setVerificationState({
          isVerified: true,
          isVerifying: false,
        })
        return
      }

      // Admin authentication check
      if (requiresAdmin) {
        if (!user) {
          debugLog.info('No user found for admin route, redirecting to sign-in', { 
            service: 'auth-guard',
            pathname 
          })
          router.push(SIGN_IN_ROUTE)
          return
        }

        try {
          // Check Firebase custom claims first (no API call needed)
          // Custom claims are in the ID token, but we need to get a fresh token
          // to ensure we have the latest claims
          const idToken = await user.getIdToken(true) // Force refresh to get latest claims
          
          // Decode the token to check custom claims
          // Firebase tokens are base64url encoded JWTs
          const base64Url = idToken.split('.')[1]
          const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
          const jsonPayload = decodeURIComponent(
            atob(base64)
              .split('')
              .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
              .join('')
          )
          const decodedToken = JSON.parse(jsonPayload)
          
          // Check if user has admin role in custom claims
          if (decodedToken.role === 'admin') {
            debugLog.info('Admin verification successful via custom claims', {
              service: 'auth-guard',
              userId: user.uid,
              pathname
            })
            setVerificationState({
              isVerified: true,
              isVerifying: false,
            })
            return
          }

          // If no admin claim, verify via API (fallback for edge cases)
          debugLog.info('No admin claim found, verifying via API', {
            service: 'auth-guard',
            userId: user.uid,
            pathname
          })
          
          const response = await authenticatedFetch('/api/admin/verify')

          if (response.ok) {
            debugLog.info('Admin verification successful via API', {
              service: 'auth-guard',
              userId: user.uid,
              pathname
            })
            // Force token refresh to get updated claims
            await user.getIdToken(true)
            setVerificationState({
              isVerified: true,
              isVerifying: false,
            })
          } else {
            debugLog.warn('Admin verification failed', {
              service: 'auth-guard',
              status: response.status,
              userId: user.uid,
              pathname
            })
            router.push('/')
          }
        } catch (error) {
          debugLog.error('Admin verification error', {
            service: 'auth-guard',
            userId: user.uid,
            pathname
          }, error)
          router.push('/')
        }
        return
      }

      // No auth required (shouldn't reach here, but handle gracefully)
      setVerificationState({
        isVerified: true,
        isVerifying: false,
      })
    }

    verifyAccess()
  }, [user, loading, router, pathname, requiresAdmin, requiresUser, authenticatedFetch, publicRoutes])

  // Show loading spinner while authentication state is being determined
  if (loading || verificationState.isVerifying) {
    const loadingMessage = requiresAdmin 
      ? 'Loading admin dashboard...' 
      : 'Loading...'
    
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-teal-600" />
          <p className="text-sm text-muted-foreground">{loadingMessage}</p>
        </div>
      </div>
    )
  }

  // Don't render children if verification failed
  if (!verificationState.isVerified) {
    return null
  }

  return <>{children}</>
}

