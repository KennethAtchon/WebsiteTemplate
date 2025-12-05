/**
 * Calculator Types API Route - Modern SaaS Design
 * 
 * GET: List available calculator types based on subscription tier
 * Uses Firebase Auth custom claims (stripeRole) to check subscription tier
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/features/auth/services/firebase-middleware';
import { getTierConfig, SUBSCRIPTION_TIERS } from '@/shared/constants/subscription.constants';
import { debugLog } from '@/shared/utils/debug';
import { withGetProtection } from '@/shared/middleware/api-route-protection';

async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    // Check subscription tier from Firebase Auth custom claims
    // Firebase Extension sets stripeRole custom claim based on subscription
    const stripeRole = authResult.firebaseUser.stripeRole as string | undefined;

    // Mortgage calculator is FREE (no subscription required)
    const allTypes = [
      {
        id: 'mortgage',
        name: 'Mortgage Calculator',
        description: 'Calculate monthly mortgage payments and amortization schedules',
        available: true, // Free for all users
        requiredTier: null,
      },
      {
        id: 'loan',
        name: 'Loan Calculator',
        description: 'Calculate loan payments and repayment schedules',
        available: false,
        requiredTier: 'basic',
      },
      {
        id: 'investment',
        name: 'Investment Calculator',
        description: 'Plan investments with compound interest calculations',
        available: false,
        requiredTier: 'pro',
      },
      {
        id: 'retirement',
        name: 'Retirement Planner',
        description: 'Plan for retirement with savings analysis and projections',
        available: false,
        requiredTier: 'enterprise',
      },
    ];

    if (!stripeRole || !Object.values(SUBSCRIPTION_TIERS).includes(stripeRole as any)) {
      // Return types for users without subscription (mortgage is free)
      return NextResponse.json({
        types: allTypes,
        currentTier: null,
      });
    }

    const tierConfig = getTierConfig(stripeRole as any);
    
    // Update availability based on subscription tier
    // Mortgage is always free, others depend on tier
    allTypes[0].available = true; // Mortgage - always free
    allTypes[1].available = tierConfig.features.calculationTypes.includes('loan'); // Loan - Basic+
    allTypes[2].available = tierConfig.features.calculationTypes.includes('investment'); // Investment - Pro+
    allTypes[3].available = tierConfig.features.calculationTypes.includes('retirement'); // Retirement - Enterprise+

    return NextResponse.json({
      types: allTypes,
      currentTier: stripeRole,
    });
  } catch (error) {
    debugLog.error('Error fetching calculator types', {
      service: 'calculator-api',
      operation: 'GET',
    }, error);

    return NextResponse.json(
      { error: 'Failed to fetch calculator types' },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withGetProtection(getHandler, {
  requireAuth: 'user',
  rateLimitType: 'customer'
});

