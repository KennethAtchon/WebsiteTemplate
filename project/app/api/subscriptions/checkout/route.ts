/**
 * Subscription Checkout API Route
 * 
 * Creates a Stripe checkout session for subscription purchases.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/shared/middleware/api-route-protection';
import { SUBSCRIPTION_TIER_CONFIG, SUBSCRIPTION_TIERS, SubscriptionTier } from '@/shared/constants/subscription.constants';
import { debugLog } from '@/shared/utils/debug';
import { createSubscriptionCheckout } from '@/features/payments/services/stripe-checkout';

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Error response
  }

  try {
    const body = await request.json();
    const { tier } = body;

    // Validate tier
    if (!tier || !Object.values(SUBSCRIPTION_TIERS).includes(tier)) {
      return NextResponse.json(
        { error: 'Invalid subscription tier' },
        { status: 400 }
      );
    }

    const tierConfig = SUBSCRIPTION_TIER_CONFIG[tier as SubscriptionTier];
    
    if (!tierConfig.stripePriceId) {
      debugLog.error('Stripe Price ID not configured for tier', {
        service: 'subscriptions-checkout',
        operation: 'POST',
      }, { tier });
      
      return NextResponse.json(
        { error: 'Subscription tier not properly configured' },
        { status: 500 }
      );
    }

    // Get trial days from environment or use default
    const trialDays = parseInt(process.env.SUBSCRIPTION_TRIAL_DAYS || '14');

    // Create checkout session
    const result = await createSubscriptionCheckout(
      authResult.user.id,
      tierConfig.stripePriceId,
      {
        metadata: {
          userId: authResult.user.id,
          tier: tier,
          userEmail: authResult.user.email || '',
        },
        trial_period_days: trialDays > 0 ? trialDays : undefined,
      }
    );

    if (result.error) {
      debugLog.error('Failed to create subscription checkout', {
        service: 'subscriptions-checkout',
        operation: 'POST',
      }, result.error);

      return NextResponse.json(
        { error: result.error.message || 'Failed to create checkout session' },
        { status: 500 }
      );
    }

    if (!result.url) {
      return NextResponse.json(
        { error: 'No checkout URL received' },
        { status: 500 }
      );
    }

    debugLog.info('Subscription checkout session created', {
      service: 'subscriptions-checkout',
      operation: 'POST',
    }, {
      userId: authResult.user.id,
      tier,
    });

    return NextResponse.json({ url: result.url });
  } catch (error) {
    debugLog.error('Error in subscription checkout', {
      service: 'subscriptions-checkout',
      operation: 'POST',
    }, error);

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

