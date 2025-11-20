/**
 * Feature Gate Component
 * 
 * Conditionally renders content based on subscription tier requirements.
 * This is a placeholder - will be fully implemented in Section 10.
 */

'use client';

import { useAuth } from '@/features/auth/components/firebase-provider';
import { SubscriptionService } from '@/features/subscriptions/services/subscription-service';
import { useEffect, useState } from 'react';
import { SubscriptionTier } from '@/shared/constants/subscription.constants';
import { Subscription } from '@/features/subscriptions/types/subscription.types';

interface FeatureGateProps {
  requiredTier: SubscriptionTier;
  fallback: React.ReactNode;
  children: React.ReactNode;
}

const TIER_ORDER: Record<SubscriptionTier, number> = {
  basic: 1,
  pro: 2,
  enterprise: 3,
};

export function FeatureGate({ requiredTier, fallback, children }: FeatureGateProps) {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    SubscriptionService.getActiveSubscription(user.uid)
      .then((sub) => {
        setSubscription(sub);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [user]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!subscription || (subscription.status !== 'active' && subscription.status !== 'trialing')) {
    return <>{fallback}</>;
  }

  const userTierLevel = TIER_ORDER[subscription.tier];
  const requiredTierLevel = TIER_ORDER[requiredTier];

  if (userTierLevel >= requiredTierLevel) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
}

