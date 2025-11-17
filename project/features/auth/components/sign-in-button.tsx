'use client'

import { useRouter } from 'next/navigation'
import { ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'

// Constants
const SIGN_IN_ROUTE = '/sign-in'
const REDIRECT_PARAM = 'redirect_url'
const DEFAULT_VARIANT = 'default'

/**
 * Button variant types for consistent styling.
 */
type ButtonVariant = 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'

/**
 * Props for the SignInButton component.
 */
interface SignInButtonProps {
  /** Button content */
  children: ReactNode
  /** Additional CSS classes */
  className?: string
  /** Button visual variant */
  variant?: ButtonVariant
}

/**
 * Sign-in button component that redirects to sign-in page with return URL.
 * Preserves current location for post-authentication redirect.
 * 
 * @param children - Button content to display
 * @param className - Additional CSS classes for styling
 * @param variant - Button visual variant
 * @returns Button component that navigates to sign-in page
 */
export default function SignInButton({ 
  children, 
  className, 
  variant = DEFAULT_VARIANT 
}: SignInButtonProps) {
  const router = useRouter()

  /**
   * Handles sign-in navigation with return URL preservation.
   */
  const handleSignIn = () => {
    const returnUrl = encodeURIComponent(window.location.href)
    router.push(`${SIGN_IN_ROUTE}?${REDIRECT_PARAM}=${returnUrl}`)
  }

  return (
    <Button
      onClick={handleSignIn}
      className={className}
      variant={variant}
    >
      {children}
    </Button>
  )
}