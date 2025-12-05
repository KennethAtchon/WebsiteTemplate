/**
 * Calculator Types API Route - Modern SaaS Design
 * 
 * GET: List available calculator types based on subscription tier
 * Uses Firebase Auth custom claims (stripeRole) to check subscription tier
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/features/auth/services/firebase-middleware';
import { getTierConfig, SUBSCRIPTION_TIERS } from '@/shared/constants/subscription.constants';
import { CALCULATOR_TIER_REQUIREMENTS, hasCalculatorAccess } from '@/shared/utils/permissions/calculator-permissions';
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

    // Build calculator types from centralized permission system
    const allTypes = (Object.keys(CALCULATOR_TIER_REQUIREMENTS) as Array<keyof typeof CALCULATOR_TIER_REQUIREMENTS>).map((calcType) => {
      const requiredTier = CALCULATOR_TIER_REQUIREMENTS[calcType];
      const names: Record<keyof typeof CALCULATOR_TIER_REQUIREMENTS, string> = {
        mortgage: 'Mortgage Calculator',
        loan: 'Loan Calculator',
        investment: 'Investment Calculator',
        retirement: 'Retirement Planner',
      };
      const descriptions: Record<keyof typeof CALCULATOR_TIER_REQUIREMENTS, string> = {
        mortgage: 'Calculate monthly mortgage payments and amortization schedules',
        loan: 'Calculate loan payments and repayment schedules',
        investment: 'Plan investments with compound interest calculations',
        retirement: 'Plan for retirement with savings analysis and projections',
      };
      
      return {
        id: calcType,
        name: names[calcType],
        description: descriptions[calcType],
        available: hasCalculatorAccess(stripeRole as any, calcType),
        requiredTier,
      };
    });

    if (!stripeRole || !Object.values(SUBSCRIPTION_TIERS).includes(stripeRole as any)) {
      return NextResponse.json({
        types: allTypes,
        currentTier: null,
      });
    }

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

