/**
 * Current User Subscription API
 * 
 * API endpoint to get the current authenticated user's subscription details
 * including tier and billing cycle.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { requireAuth } from '@/features/auth/services/firebase-middleware';
import { debugLog } from '@/shared/utils/debug';
import { STRIPE_MAP } from '@/shared/constants/stripe.constants';
import { withUserProtection } from '@/shared/middleware/api-route-protection';

async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  const { user } = authResult;

  try {
    if (!user.firebaseUid) {
      return NextResponse.json(
        { error: 'Invalid user data' },
        { status: 400 }
      );
    }

    const db = getFirestore();
    const customerRef = db.collection('customers').doc(user.firebaseUid);
    const subscriptionsRef = customerRef.collection('subscriptions');
    
    // Get active subscriptions
    const subscriptionsSnapshot = await subscriptionsRef
      .where('status', 'in', ['active', 'trialing'])
      .get();

    if (subscriptionsSnapshot.empty) {
      return NextResponse.json({
        subscription: null,
        tier: null,
        billingCycle: null,
      });
    }

    // Get the first active subscription
    const subscriptionDoc = subscriptionsSnapshot.docs[0];
    const subData = subscriptionDoc.data();

    // Extract tier from metadata
    const tierFromMetadata = subData.metadata?.tier || 'basic';
    
    // Determine billing cycle from Stripe price ID or metadata
    let billingCycle: 'monthly' | 'annual' | null = null;
    
    if (subData.metadata?.billingCycle) {
      billingCycle = subData.metadata.billingCycle as 'monthly' | 'annual';
    } else if (subData.items?.data?.[0]?.price?.interval) {
      // Extract from Stripe subscription items
      const interval = subData.items.data[0].price.interval;
      billingCycle = interval === 'month' ? 'monthly' : 'annual';
    } else if (subData.items?.data?.[0]?.price?.id) {
      // Determine from price ID by checking against STRIPE_MAP
      const priceId = subData.items.data[0].price.id;
      for (const [tierKey, tierConfig] of Object.entries(STRIPE_MAP.tiers)) {
        if (tierConfig.prices.monthly.priceId === priceId) {
          billingCycle = 'monthly';
          break;
        } else if (tierConfig.prices.annual.priceId === priceId) {
          billingCycle = 'annual';
          break;
        }
      }
    }

    return NextResponse.json({
      subscription: {
        id: subscriptionDoc.id,
        tier: tierFromMetadata,
        billingCycle,
        status: subData.status || 'inactive',
        currentPeriodStart: subData.current_period_start
          ? new Date(subData.current_period_start * 1000).toISOString()
          : null,
        currentPeriodEnd: subData.current_period_end
          ? new Date(subData.current_period_end * 1000).toISOString()
          : null,
      },
      tier: tierFromMetadata,
      billingCycle,
    });
  } catch (error) {
    debugLog.error('Error fetching current subscription', {
      service: 'subscriptions-api',
      operation: 'GET_CURRENT',
    }, error);

    return NextResponse.json(
      { error: 'Failed to fetch subscription' },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withUserProtection(getHandler, {
  rateLimitType: 'auth',
});
