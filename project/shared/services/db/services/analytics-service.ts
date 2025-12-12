/**
 * Analytics Service - Data Access Layer
 *
 * Provides reusable database operations for analytics and metrics.
 * Used by both Server Components and API routes.
 *
 * @example
 * ```typescript
 * // In Server Component
 * const analytics = await getAnalyticsData();
 *
 * // In API Route
 * const data = await getAnalyticsData();
 * return NextResponse.json(data);
 * ```
 */

import { prisma } from "../prisma";

export interface AnalyticsData {
  conversionRate: number;
  lastMonthConversionRate: number;
  thisMonthConversionRate: number;
  percentChange: number;
  totalCompleted: number;
  appointmentPercentChange: number | null;
}

// Constants
const USER_ROLE = "user";
const PAID_ORDER_STATUS = "paid";
const PERCENT_MULTIPLIER = 100;
const FULL_IMPROVEMENT_PERCENT = 100;

/**
 * Get analytics data for admin dashboard
 * Returns conversion rates, appointment completion metrics, and month-over-month comparisons.
 *
 * @returns Analytics data with conversion rates and metrics
 */
export async function getAnalyticsData(): Promise<AnalyticsData> {
  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(startOfThisMonth.getTime() - 1);

  // Parallel queries for performance
  const [
    totalCustomers,
    customersWithPaidOrders,
    lastMonthCustomers,
    lastMonthCustomersWithPaidOrders,
    thisMonthCustomers,
    thisMonthCustomersWithPaidOrders,
  ] = await Promise.all([
    // Total customers (all time)
    prisma.user.count({
      where: { role: USER_ROLE },
    }),
    // Customers with paid orders (all time)
    prisma.user.count({
      where: {
        role: USER_ROLE,
        Orders: {
          some: {
            status: PAID_ORDER_STATUS,
          },
        },
      },
    }),
    // Customers created last month
    prisma.user.count({
      where: {
        role: USER_ROLE,
        createdAt: {
          gte: startOfLastMonth,
          lte: endOfLastMonth,
        },
      },
    }),
    // Customers with paid orders last month
    prisma.user.count({
      where: {
        role: USER_ROLE,
        createdAt: {
          gte: startOfLastMonth,
          lte: endOfLastMonth,
        },
        Orders: {
          some: {
            status: PAID_ORDER_STATUS,
            createdAt: {
              gte: startOfLastMonth,
              lte: endOfLastMonth,
            },
          },
        },
      },
    }),
    // Customers created this month
    prisma.user.count({
      where: {
        role: USER_ROLE,
        createdAt: {
          gte: startOfThisMonth,
          lte: now,
        },
      },
    }),
    // Customers with paid orders this month
    prisma.user.count({
      where: {
        role: USER_ROLE,
        createdAt: {
          gte: startOfThisMonth,
          lte: now,
        },
        Orders: {
          some: {
            status: PAID_ORDER_STATUS,
            createdAt: {
              gte: startOfThisMonth,
              lte: now,
            },
          },
        },
      },
    }),
  ]);

  // Calculate conversion rates
  const conversionRate =
    totalCustomers > 0
      ? (customersWithPaidOrders / totalCustomers) * PERCENT_MULTIPLIER
      : 0;
  const lastMonthConversionRate =
    lastMonthCustomers > 0
      ? (lastMonthCustomersWithPaidOrders / lastMonthCustomers) *
        PERCENT_MULTIPLIER
      : 0;
  const thisMonthConversionRate =
    thisMonthCustomers > 0
      ? (thisMonthCustomersWithPaidOrders / thisMonthCustomers) *
        PERCENT_MULTIPLIER
      : 0;

  // Calculate percent change from last month to this month
  const percentChange = calculatePercentChange(
    lastMonthConversionRate,
    thisMonthConversionRate
  );

  // Appointments feature removed - return 0 for compatibility
  const totalCompleted = 0;
  const appointmentPercentChange = null;

  return {
    conversionRate,
    lastMonthConversionRate,
    thisMonthConversionRate,
    percentChange,
    totalCompleted,
    appointmentPercentChange,
  };
}

/**
 * Get revenue data for admin dashboard
 *
 * @param dateFrom - Optional start date filter
 * @param dateTo - Optional end date filter
 * @returns Revenue data with totals and breakdowns
 */
export async function getRevenueData(
  dateFrom?: Date,
  dateTo?: Date
): Promise<{
  totalRevenue: number;
  thisMonthRevenue: number;
  lastMonthRevenue: number;
  revenueChange: number;
}> {
  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(startOfThisMonth.getTime() - 1);

  // Parallel queries for performance
  const [totalRevenue, thisMonthRevenue, lastMonthRevenue] = await Promise.all([
    // Total revenue (all time or filtered)
    prisma.order.aggregate({
      where: {
        status: PAID_ORDER_STATUS,
        isDeleted: false,
        ...(dateFrom || dateTo
          ? {
              createdAt: {
                ...(dateFrom ? { gte: dateFrom } : {}),
                ...(dateTo ? { lte: dateTo } : {}),
              },
            }
          : {}),
      },
      _sum: {
        totalAmount: true,
      },
    }),
    // This month revenue
    prisma.order.aggregate({
      where: {
        status: PAID_ORDER_STATUS,
        isDeleted: false,
        createdAt: {
          gte: startOfThisMonth,
          lte: now,
        },
      },
      _sum: {
        totalAmount: true,
      },
    }),
    // Last month revenue
    prisma.order.aggregate({
      where: {
        status: PAID_ORDER_STATUS,
        isDeleted: false,
        createdAt: {
          gte: startOfLastMonth,
          lte: endOfLastMonth,
        },
      },
      _sum: {
        totalAmount: true,
      },
    }),
  ]);

  const total = totalRevenue._sum.totalAmount
    ? Number(totalRevenue._sum.totalAmount)
    : 0;
  const thisMonth = thisMonthRevenue._sum.totalAmount
    ? Number(thisMonthRevenue._sum.totalAmount)
    : 0;
  const lastMonth = lastMonthRevenue._sum.totalAmount
    ? Number(lastMonthRevenue._sum.totalAmount)
    : 0;

  const revenueChange = calculatePercentChange(lastMonth, thisMonth);

  return {
    totalRevenue: total,
    thisMonthRevenue: thisMonth,
    lastMonthRevenue: lastMonth,
    revenueChange,
  };
}

/**
 * Calculates percent change between two values.
 *
 * @param oldValue - Previous period value
 * @param newValue - Current period value
 * @returns Percent change or appropriate value for edge cases
 */
function calculatePercentChange(oldValue: number, newValue: number): number {
  if (oldValue > 0) {
    return ((newValue - oldValue) / oldValue) * PERCENT_MULTIPLIER;
  }
  if (newValue > 0) {
    return FULL_IMPROVEMENT_PERCENT;
  }
  return 0;
}
