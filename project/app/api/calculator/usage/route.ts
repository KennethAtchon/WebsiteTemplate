/**
 * Calculator Usage API Route - Modern SaaS Design
 * 
 * GET: Get current usage statistics for the authenticated user
 * Uses Firebase Auth custom claims (stripeRole) to determine tier limits
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/features/auth/services/firebase-middleware';
import { SUBSCRIPTION_TIER_CONFIG, SUBSCRIPTION_TIERS } from '@/shared/constants/subscription.constants';
import { prisma } from '@/shared/services/db/prisma';
import { debugLog } from '@/shared/utils/debug';
import { withGetProtection } from '@/shared/middleware/api-route-protection';

async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    // Get subscription tier from Firebase Auth custom claims
    const stripeRole = authResult.firebaseUser.stripeRole as string | undefined;
    
    if (!stripeRole || !Object.values(SUBSCRIPTION_TIERS).includes(stripeRole as any)) {
      return NextResponse.json({
        currentUsage: 0,
        usageLimit: null,
        percentageUsed: 0,
        limitReached: false,
      });
    }

    const tierConfig = SUBSCRIPTION_TIER_CONFIG[stripeRole as keyof typeof SUBSCRIPTION_TIER_CONFIG];
    const usageLimit = tierConfig.features.maxCalculationsPerMonth === -1 
      ? null 
      : tierConfig.features.maxCalculationsPerMonth;

    // Count calculations for current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const currentUsage = await prisma.calculatorUsage.count({
      where: {
        userId: authResult.user.id,
        createdAt: {
          gte: startOfMonth,
        },
      },
    });

    const percentageUsed = usageLimit === null ? 0 : Math.min(100, (currentUsage / usageLimit) * 100);
    const limitReached = usageLimit !== null && currentUsage >= usageLimit;

    // Calculate reset date (end of current month)
    const resetDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    return NextResponse.json({
      currentUsage,
      usageLimit,
      percentageUsed: Math.round(percentageUsed * 100) / 100,
      limitReached,
      resetDate: resetDate.toISOString(),
    });
  } catch (error) {
    debugLog.error('Error fetching usage stats', {
      service: 'calculator-api',
      operation: 'GET',
    }, error);

    return NextResponse.json(
      { error: 'Failed to fetch usage statistics' },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withGetProtection(getHandler, {
  requireAuth: 'user',
  rateLimitType: 'customer'
});

