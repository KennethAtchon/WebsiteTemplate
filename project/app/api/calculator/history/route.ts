/**
 * Calculator History API Route - Modern SaaS Design
 * 
 * GET: Get calculation history for the authenticated user
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/features/auth/services/firebase-middleware';
import { prisma } from '@/shared/services/db/prisma';
import { debugLog } from '@/shared/utils/debug';
import { withGetProtection } from '@/shared/middleware/api-route-protection';

async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const type = searchParams.get('type'); // Optional filter by calculation type

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      userId: authResult.user.id,
    };

    if (type) {
      where.calculationType = type;
    }

    const [calculations, total] = await Promise.all([
      prisma.calculatorUsage.findMany({
        where,
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
        select: {
          id: true,
          calculationType: true,
          inputData: true,
          resultData: true,
          calculationTime: true,
          createdAt: true,
        },
      }),
      prisma.calculatorUsage.count({ where }),
    ]);

    debugLog.info('Calculation history fetched', {
      service: 'calculator-api',
      operation: 'GET',
      userId: authResult.user.id,
      count: calculations.length,
    });

    return NextResponse.json({
      calculations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: skip + calculations.length < total,
      },
    });
  } catch (error) {
    debugLog.error('Error fetching calculation history', {
      service: 'calculator-api',
      operation: 'GET',
    }, error);

    return NextResponse.json(
      { error: 'Failed to fetch calculation history' },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withGetProtection(getHandler, {
  requireAuth: 'user',
  rateLimitType: 'customer'
});

