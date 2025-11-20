/**
 * Feature Gate Component
 * 
 * Conditionally renders content based on subscription tier requirements.
 * Uses Firebase Auth custom claims (stripeRole) set by Firebase Stripe Extension.
 * 
 * Note: This is a legacy component. Consider using the new FeatureGate component
 * from @/shared/components/subscriptions/FeatureGate.tsx instead.
 */

'use client';

import { useHasTierAccess } from '@/features/subscriptions/hooks/use-subscription';
import { SubscriptionTier } from '@/shared/constants/subscription.constants';

interface FeatureGateProps {
  requiredTier: SubscriptionTier;
  fallback: React.ReactNode;
  children: React.ReactNode;
}

export function FeatureGate({ requiredTier, fallback, children }: FeatureGateProps) {
  const hasAccess = useHasTierAccess(requiredTier);

  if (hasAccess) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
}

