/**
 * Calculator Types API Route - Modern SaaS Design
 * 
 * GET: List available calculator types based on subscription tier
 * Uses Firebase Auth custom claims (stripeRole) to check subscription tier
 */

// External packages
import { NextRequest, NextResponse } from 'next/server';

// Features (domain logic)
import { requireAuth } from '@/features/auth/services/firebase-middleware';

// Shared (reusable code)
import { toSubscriptionTier } from '@/shared/constants/subscription.constants';
import { CALCULATOR_TIER_REQUIREMENTS, hasCalculatorAccess } from '@/shared/utils/permissions/calculator-permissions';
import { getAllCalculatorConfigs } from '@/features/calculator/constants/calculator.constants';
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
    // Use type guard instead of unsafe type assertion
    const stripeRole = toSubscriptionTier(authResult.firebaseUser.stripeRole);

    // Build calculator types from centralized configuration
    const allTypes = getAllCalculatorConfigs().map((config) => ({
      id: config.id,
      name: config.name,
      description: config.description,
      available: hasCalculatorAccess(stripeRole, config.id),
      requiredTier: config.tierRequirement,
    }));

    if (!stripeRole) {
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

