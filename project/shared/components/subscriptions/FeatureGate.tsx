/**
 * Feature Gate Component
 * 
 * Wrapper component that conditionally renders content based on subscription tier.
 * Shows fallback content if user doesn't have required access.
 */

'use client';

import { ReactNode } from 'react';
import { useSubscription } from '@/features/subscriptions/hooks/use-subscription';
import { SubscriptionTier } from '@/shared/constants/subscription.constants';

interface FeatureGateProps {
  requiredTier: SubscriptionTier;
  fallback?: ReactNode;
  children: ReactNode;
  showFallbackWhenLoading?: boolean;
}

export function FeatureGate({
  requiredTier,
  fallback = null,
  children,
  showFallbackWhenLoading = true,
}: FeatureGateProps) {
  const { role, isLoading, hasBasicAccess, hasProAccess, hasEnterpriseAccess } = useSubscription();

  if (isLoading && showFallbackWhenLoading) {
    return <>{fallback}</>;
  }

  // Check access based on tier hierarchy
  let hasAccess = false;
  if (requiredTier === 'basic') {
    hasAccess = hasBasicAccess;
  } else if (requiredTier === 'pro') {
    hasAccess = hasProAccess;
  } else if (requiredTier === 'enterprise') {
    hasAccess = hasEnterpriseAccess;
  }

  if (!hasAccess) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

