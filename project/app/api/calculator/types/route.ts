/**
 * Calculator Types API Route - Modern SaaS Design
 * 
 * GET: List available calculator types based on subscription tier
 * Uses Firebase Auth custom claims (stripeRole) to check subscription tier
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/features/auth/services/firebase-middleware';
import { SUBSCRIPTION_TIER_CONFIG, SUBSCRIPTION_TIERS } from '@/shared/constants/subscription.constants';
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

    if (!stripeRole || !Object.values(SUBSCRIPTION_TIERS).includes(stripeRole as any)) {
      // Return basic types for users without subscription
      return NextResponse.json({
        types: [
          {
            id: 'mortgage',
            name: 'Mortgage Calculator',
            description: 'Calculate monthly mortgage payments and amortization schedules',
            available: false,
            requiredTier: 'basic',
          },
          {
            id: 'loan',
            name: 'Loan Calculator',
            description: 'Calculate loan payments and repayment schedules',
            available: false,
            requiredTier: 'basic',
          },
        ],
        currentTier: null,
      });
    }

    const tierConfig = SUBSCRIPTION_TIER_CONFIG[stripeRole as keyof typeof SUBSCRIPTION_TIER_CONFIG];
    const allTypes = [
      {
        id: 'mortgage',
        name: 'Mortgage Calculator',
        description: 'Calculate monthly mortgage payments and amortization schedules',
        available: tierConfig.features.calculationTypes.includes('mortgage'),
      },
      {
        id: 'loan',
        name: 'Loan Calculator',
        description: 'Calculate loan payments and repayment schedules',
        available: tierConfig.features.calculationTypes.includes('loan'),
      },
      {
        id: 'investment',
        name: 'Investment Calculator',
        description: 'Plan investments with compound interest calculations',
        available: tierConfig.features.calculationTypes.includes('investment'),
      },
      {
        id: 'retirement',
        name: 'Retirement Planner',
        description: 'Plan for retirement with savings analysis and projections',
        available: tierConfig.features.calculationTypes.includes('retirement'),
      },
    ];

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

