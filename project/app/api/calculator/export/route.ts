/**
 * Calculator Export API Route - Modern SaaS Design
 * 
 * POST: Export calculation results in various formats (PDF, Excel, CSV)
 * Uses Firebase Auth custom claims (stripeRole) to check subscription tier
 */

// External packages
import { NextRequest, NextResponse } from 'next/server';

// Features (domain logic)
import { requireAuth } from '@/features/auth/services/firebase-middleware';

// Shared (reusable code)
import { getTierConfig, toSubscriptionTier } from '@/shared/constants/subscription.constants';
import { prisma } from '@/shared/services/db/prisma';
import { debugLog } from '@/shared/utils/debug';
import { withUserProtection } from '@/shared/middleware/api-route-protection';

async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    const body = await request.json();
    const { calculationId, format } = body;

    // Validate format
    const validFormats = ['pdf', 'excel', 'csv'];
    if (!format || !validFormats.includes(format.toLowerCase())) {
      return NextResponse.json(
        { error: 'Invalid export format. Supported formats: pdf, excel, csv' },
        { status: 400 }
      );
    }

    // Check subscription tier from Firebase Auth custom claims
    // Firebase Extension sets stripeRole custom claim based on subscription
    // Use type guard instead of unsafe type assertion
    const stripeRole = toSubscriptionTier(authResult.firebaseUser.stripeRole);
    
    if (!stripeRole) {
      return NextResponse.json(
        { error: 'Active subscription required to export calculations' },
        { status: 403 }
      );
    }

    // Check if tier supports this export format
    const tierConfig = getTierConfig(stripeRole);
    const formatLower = format.toLowerCase();
    if (!tierConfig.features.exportFormats.includes(formatLower)) {
      return NextResponse.json(
        { error: `Export to ${format.toUpperCase()} is not available in your ${stripeRole} plan. Please upgrade to access this feature.` },
        { status: 403 }
      );
    }

    // Get calculation data
    const calculation = await prisma.calculatorUsage.findFirst({
      where: {
        id: calculationId,
        userId: authResult.user.id,
      },
    });

    if (!calculation) {
      return NextResponse.json(
        { error: 'Calculation not found' },
        { status: 404 }
      );
    }

    // TODO: Implement actual export generation
    // For now, return a placeholder response
    debugLog.info('Export requested', {
      service: 'calculator-api',
      operation: 'POST',
      userId: authResult.user.id,
      calculationId,
      format,
    });

    return NextResponse.json({
      message: 'Export functionality will be implemented soon',
      calculationId,
      format,
      // In production, this would return the file URL or file data
    });
  } catch (error) {
    debugLog.error('Error exporting calculation', {
      service: 'calculator-api',
      operation: 'POST',
    }, error);

    const errorMessage = error instanceof Error ? error.message : 'Failed to export calculation';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

// API Route Protection
export const POST = withUserProtection(postHandler, {
  rateLimitType: 'customer'
});

