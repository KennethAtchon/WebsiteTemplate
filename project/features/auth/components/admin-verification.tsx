'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/features/auth/components/firebase-provider'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Loader2, Shield, CheckCircle } from 'lucide-react'
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch'
import { debugLog } from '@/shared/utils/debug'

interface AdminVerificationProps {
  onVerified?: () => void
}

interface VerificationFormState {
  adminCode: string
  loading: boolean
  error: string
  success: boolean
}

const INITIAL_FORM_STATE: VerificationFormState = {
  adminCode: '',
  loading: false,
  error: '',
  success: false,
}

const SUCCESS_REDIRECT_DELAY = 1000
const ADMIN_CODE_REQUIRED_MESSAGE = 'Admin verification code is required'
const USER_SIGNIN_REQUIRED_MESSAGE = 'Please sign in first'

export default function AdminVerification({ onVerified }: AdminVerificationProps) {
  const [formState, setFormState] = useState<VerificationFormState>(INITIAL_FORM_STATE)
  const router = useRouter()
  const { user } = useAuth()
  const { authenticatedFetchJson } = useAuthenticatedFetch()

  const updateFormState = (updates: Partial<VerificationFormState>) => {
    setFormState(prev => ({ ...prev, ...updates }))
  }

  const resetError = () => updateFormState({ error: '' })

  const validateInput = (): boolean => {
    if (!formState.adminCode.trim()) {
      updateFormState({ error: ADMIN_CODE_REQUIRED_MESSAGE })
      return false
    }

    if (!user) {
      updateFormState({ error: USER_SIGNIN_REQUIRED_MESSAGE })
      return false
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    resetError()

    if (!validateInput()) {
      return
    }

    updateFormState({ loading: true })

    try {
      await authenticatedFetchJson('/api/admin/verify', {
        method: 'POST',
        body: JSON.stringify({ adminCode: formState.adminCode }),
      })

      debugLog.info('Admin verification successful', {
        service: 'admin-verification',
        userId: user?.uid
      })

      updateFormState({ success: true })

      setTimeout(() => {
        if (onVerified) {
          onVerified()
        } else {
          router.push('/admin/dashboard')
        }
      }, SUCCESS_REDIRECT_DELAY)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      debugLog.error('Admin verification failed', {
        service: 'admin-verification',
        userId: user?.uid
      }, err)
      updateFormState({ error: errorMessage })
    } finally {
      updateFormState({ loading: false })
    }
  }

  if (formState.success) {
    return (
      <div className="flex items-center justify-center min-h-screen py-12">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CheckCircle className="mx-auto h-12 w-12 text-green-600" />
            <CardTitle className="text-green-600">Admin Access Granted</CardTitle>
            <CardDescription>
              Welcome {user?.displayName || 'Admin'}! Redirecting to admin dashboard...
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center min-h-screen py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Shield className="mx-auto h-12 w-12 text-primary" />
          <CardTitle>Admin Verification Required</CardTitle>
          <CardDescription>
            Welcome {user?.displayName || user?.email}! 
            Please enter your admin verification code to access the admin dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="adminCode">Admin Verification Code</Label>
              <Input
                id="adminCode"
                name="adminCode"
                type="password"
                placeholder="Enter your admin verification code"
                value={formState.adminCode}
                onChange={(e) => updateFormState({ adminCode: e.target.value })}
                className={formState.error ? 'border-destructive' : ''}
                required
                autoFocus
              />
            </div>

            {formState.error && (
              <Alert variant="destructive">
                <AlertDescription>{formState.error}</AlertDescription>
              </Alert>
            )}

            <Button 
              type="submit" 
              className="w-full" 
              disabled={formState.loading}
            >
              {formState.loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {formState.loading ? 'Verifying...' : 'Verify Admin Access'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Don't have admin access?{' '}
              <Button 
                variant="link" 
                className="p-0 h-auto" 
                onClick={() => router.push('/')}
              >
                Return to Home
              </Button>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}