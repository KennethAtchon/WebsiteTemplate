/**
 * Calculator Calculate API Route - Modern SaaS Design
 * 
 * POST: Perform a calculation based on type and inputs
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/features/auth/services/firebase-middleware';
import { CalculatorService } from '@/features/calculator/services/calculator-service';
import { tierHasCalculationType, SUBSCRIPTION_TIERS, getTierConfig } from '@/shared/constants/subscription.constants';
import { prisma } from '@/shared/services/db/prisma';
import {
  CalculationType,
  MortgageInputs,
  LoanInputs,
  InvestmentInputs,
  RetirementInputs,
} from '@/features/calculator/types/calculator.types';
import { debugLog } from '@/shared/utils/debug';
import { withUserProtection } from '@/shared/middleware/api-route-protection';

async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    const body = await request.json();
    const { type, inputs } = body;

    // Validate calculation type
    const validTypes: CalculationType[] = ['mortgage', 'loan', 'investment', 'retirement'];
    if (!type || !validTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Invalid calculation type' },
        { status: 400 }
      );
    }

    // Mortgage calculator is FREE (no subscription required)
    if (type === 'mortgage') {
      // Allow mortgage calculations for all authenticated users
      // Skip subscription check for mortgage
    } else {
      // Other calculators require subscription
      const stripeRole = authResult.firebaseUser.stripeRole as string | undefined;
      
      if (!stripeRole || !Object.values(SUBSCRIPTION_TIERS).includes(stripeRole as any)) {
        return NextResponse.json(
          { error: 'Active subscription required to use this calculator' },
          { status: 403 }
        );
      }

      // Check if tier has access to this calculation type
      if (!tierHasCalculationType(stripeRole as any, type)) {
        return NextResponse.json(
          { error: `This calculation type is not available in your ${stripeRole} plan. Please upgrade to access this feature.` },
          { status: 403 }
        );
      }
    }

    // Check usage limit - count calculations for current month
    // Mortgage is free and unlimited, other calculators have tier-based limits
    if (type !== 'mortgage') {
      const stripeRole = authResult.firebaseUser.stripeRole as string | undefined;
      if (stripeRole && Object.values(SUBSCRIPTION_TIERS).includes(stripeRole as any)) {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const tierConfig = getTierConfig(stripeRole as any);
        const usageLimit = tierConfig.features.maxCalculationsPerMonth === -1 ? null : tierConfig.features.maxCalculationsPerMonth;
        
        if (usageLimit !== null) {
          const usageCount = await prisma.calculatorUsage.count({
            where: {
              userId: authResult.user.id,
              calculationType: { not: 'mortgage' }, // Don't count free mortgage calculations
              createdAt: {
                gte: startOfMonth,
              },
            },
          });

          if (usageCount >= usageLimit) {
            return NextResponse.json(
              { error: 'Monthly calculation limit reached. Please upgrade your plan or wait for the next billing cycle.' },
              { status: 403 }
            );
          }
        }
      }
    }

    // Perform calculation
    const startTime = Date.now();
    let result;

    switch (type) {
      case 'mortgage':
        result = CalculatorService.calculateMortgage(inputs as MortgageInputs);
        break;
      case 'loan':
        result = CalculatorService.calculateLoan(inputs as LoanInputs);
        break;
      case 'investment':
        result = CalculatorService.calculateInvestment(inputs as InvestmentInputs);
        break;
      case 'retirement':
        result = CalculatorService.calculateRetirement(inputs as RetirementInputs);
        break;
      default:
        return NextResponse.json(
          { error: 'Unsupported calculation type' },
          { status: 400 }
        );
    }

    const calculationTime = Date.now() - startTime;

    // Save calculation history (no subscriptionId needed anymore)
    try {
      await prisma.calculatorUsage.create({
        data: {
          userId: authResult.user.id,
          calculationType: type,
          inputData: inputs as any,
          resultData: result as any,
          calculationTime,
        },
      });
    } catch (error) {
      debugLog.warn('Failed to save calculation history', {
        service: 'calculator-api',
        operation: 'POST',
      }, error);
      // Don't fail the request if history save fails
    }

    debugLog.info('Calculation performed', {
      service: 'calculator-api',
      operation: 'POST',
      userId: authResult.user.id,
      type,
      calculationTime,
    });

    return NextResponse.json({
      type,
      inputs,
      results: result,
      calculationTime,
    });
  } catch (error) {
    debugLog.error('Error performing calculation', {
      service: 'calculator-api',
      operation: 'POST',
    }, error);

    const errorMessage = error instanceof Error ? error.message : 'Failed to perform calculation';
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

