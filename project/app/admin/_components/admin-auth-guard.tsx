'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/features/auth/components/firebase-provider'
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch'
import { debugLog } from '@/shared/utils/debug'

interface AdminAuthGuardProps {
  children: React.ReactNode
}

interface VerificationState {
  isAdminVerified: boolean
  isVerifying: boolean
}

const INITIAL_VERIFICATION_STATE: VerificationState = {
  isAdminVerified: false,
  isVerifying: true,
}

export function AdminAuthGuard({ children }: AdminAuthGuardProps) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [verificationState, setVerificationState] = useState<VerificationState>(INITIAL_VERIFICATION_STATE)
  const { authenticatedFetch } = useAuthenticatedFetch()

  useEffect(() => {
    async function verifyAdminAccess() {
      if (loading) return

      if (!user) {
        debugLog.info('No user found, redirecting to sign-in', { service: 'admin-auth-guard' })
        router.push('/sign-in')
        return
      }

      try {
        const response = await authenticatedFetch('/api/admin/verify')

        if (response.ok) {
          debugLog.info('Admin verification successful', {
            service: 'admin-auth-guard',
            userId: user.uid
          })
          setVerificationState({
            isAdminVerified: true,
            isVerifying: false,
          })
        } else {
          debugLog.warn('Admin verification failed', {
            service: 'admin-auth-guard',
            status: response.status,
            userId: user.uid
          })
          router.push('/')
        }
      } catch (error) {
        debugLog.error('Admin verification error', {
          service: 'admin-auth-guard',
          userId: user.uid
        }, error)
        router.push('/')
      }
    }

    verifyAdminAccess()
  }, [user, loading, router])

  if (loading || verificationState.isVerifying) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto" />
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user || !verificationState.isAdminVerified) {
    return null
  }

  return <>{children}</>
}