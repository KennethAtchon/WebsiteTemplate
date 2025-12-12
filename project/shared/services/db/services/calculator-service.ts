/**
 * Calculator Service - Data Access Layer
 *
 * Provides reusable database operations for calculator usage and history.
 * Used by both Server Components and API routes.
 *
 * @example
 * ```typescript
 * // In Server Component
 * const history = await getCalculationHistory(userId, { page: 1, limit: 20 });
 *
 * // In API Route
 * const result = await getCalculationHistory(userId, { page, limit, type });
 * return NextResponse.json(result);
 * ```
 */

import { prisma } from "../prisma";
import type {
  CalculatorUsage,
  Prisma,
} from "@/infrastructure/database/lib/generated/prisma";

export interface GetCalculationHistoryOptions {
  page?: number;
  limit?: number;
  type?: string; // Calculation type filter
}

export interface PaginatedCalculationHistory {
  calculations: Array<{
    id: string;
    calculationType: string;
    inputData: unknown;
    resultData: unknown;
    calculationTime: number;
    createdAt: Date;
  }>;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
  hasPrevious: boolean;
  showing: number;
  from: number;
  to: number;
}

export interface UsageStats {
  currentUsage: number;
  usageLimit: number | null;
  percentageUsed: number;
  limitReached: boolean;
  resetDate: string;
}

/**
 * Get calculation history for a user
 *
 * @param userId - User ID to fetch history for
 * @param options - Pagination and filter options
 * @returns Paginated calculation history
 */
export async function getCalculationHistory(
  userId: string,
  options: GetCalculationHistoryOptions = {}
): Promise<PaginatedCalculationHistory> {
  const { page = 1, limit = 20, type } = options;
  const skip = (page - 1) * limit;

  const where: Prisma.CalculatorUsageWhereInput = {
    userId,
  };

  if (type) {
    where.calculationType = type;
  }

  const [calculations, total] = await Promise.all([
    prisma.calculatorUsage.findMany({
      where,
      orderBy: {
        createdAt: "desc",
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

  const totalPages = Math.ceil(total / limit);

  return {
    calculations,
    total,
    page,
    limit,
    totalPages,
    hasMore: page < totalPages,
    hasPrevious: page > 1,
    showing: calculations.length,
    from: skip + 1,
    to: skip + calculations.length,
  };
}

/**
 * Get usage statistics for a user
 *
 * Note: The usage limit should be determined by the caller based on subscription tier.
 * This function only counts the actual usage from the database.
 *
 * @param userId - User ID to fetch usage for
 * @param options - Options including usage limit and free calculator types
 * @returns Usage statistics
 */
export async function getUsageStats(
  userId: string,
  options: {
    usageLimit: number | null; // From subscription tier config
    freeCalculatorTypes: string[]; // Calculator types that don't count toward limit
  }
): Promise<UsageStats> {
  const { usageLimit, freeCalculatorTypes } = options;

  // Count calculations for current month (excluding free calculators)
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const currentUsage = await prisma.calculatorUsage.count({
    where: {
      userId,
      calculationType: { notIn: freeCalculatorTypes },
      createdAt: {
        gte: startOfMonth,
      },
    },
  });

  const percentageUsed =
    usageLimit === null ? 0 : Math.min(100, (currentUsage / usageLimit) * 100);
  const limitReached = usageLimit !== null && currentUsage >= usageLimit;

  // Calculate reset date (end of current month)
  const resetDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  return {
    currentUsage,
    usageLimit,
    percentageUsed: Math.round(percentageUsed * 100) / 100,
    limitReached,
    resetDate: resetDate.toISOString(),
  };
}

/**
 * Create a calculator usage record
 *
 * @param data - Calculator usage data
 * @returns Created usage record
 */
export async function createCalculatorUsage(
  data: Prisma.CalculatorUsageCreateInput
): Promise<CalculatorUsage> {
  return prisma.calculatorUsage.create({
    data,
  });
}

/**
 * Get total usage count for a user (all time)
 *
 * @param userId - User ID
 * @param calculationType - Optional filter by calculation type
 * @returns Total count
 */
export async function getTotalUsageCount(
  userId: string,
  calculationType?: string
): Promise<number> {
  const where: Prisma.CalculatorUsageWhereInput = {
    userId,
  };

  if (calculationType) {
    where.calculationType = calculationType;
  }

  return prisma.calculatorUsage.count({ where });
}
