import { NextRequest, NextResponse } from "next/server";
import prisma from '@/shared/services/db/prisma';
import { debugLog } from '@/shared/utils/debug';
import { withAdminProtection } from '@/shared/middleware/api-route-protection';

// Constants
const USER_ROLE = 'user';
const PAID_ORDER_STATUS = 'paid';
const COMPLETED_APPOINTMENT_STATUS = 'COMPLETED';
const PERCENT_MULTIPLIER = 100;
const FULL_IMPROVEMENT_PERCENT = 100;

/**
 * Analytics API route for admin dashboard.
 * Returns conversion rates, appointment completion metrics, and month-over-month comparisons.
 */
async function getHandler(request: NextRequest) {
  // Verify admin authentication
  try {
    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(startOfThisMonth.getTime() - 1);

    // Total customers (all time)
    const totalCustomers = await prisma.user.count({
      where: { role: USER_ROLE },
    });

    // Customers with paid orders (all time)
    const customersWithPaidOrders = await prisma.user.count({
      where: {
        role: USER_ROLE,
        Orders: {
          some: {
            status: PAID_ORDER_STATUS,
          },
        },
      },
    });

    // Customers created last month
    const lastMonthCustomers = await prisma.user.count({
      where: {
        role: USER_ROLE,
        createdAt: {
          gte: startOfLastMonth,
          lte: endOfLastMonth,
        },
      },
    });

    // Customers with paid orders last month
    const lastMonthCustomersWithPaidOrders = await prisma.user.count({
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
    });

    // Customers created this month
    const thisMonthCustomers = await prisma.user.count({
      where: {
        role: USER_ROLE,
        createdAt: {
          gte: startOfThisMonth,
          lte: now,
        },
      },
    });

    // Customers with paid orders this month
    const thisMonthCustomersWithPaidOrders = await prisma.user.count({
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
    });

    // Calculate conversion rates
    const conversionRate = totalCustomers > 0 
      ? (customersWithPaidOrders / totalCustomers) * PERCENT_MULTIPLIER 
      : 0;
    const lastMonthConversionRate = lastMonthCustomers > 0
      ? (lastMonthCustomersWithPaidOrders / lastMonthCustomers) * PERCENT_MULTIPLIER
      : 0;
    const thisMonthConversionRate = thisMonthCustomers > 0
      ? (thisMonthCustomersWithPaidOrders / thisMonthCustomers) * PERCENT_MULTIPLIER
      : 0;

    // Calculate percent change from last month to this month
    const percentChange = calculatePercentChange(
      lastMonthConversionRate, 
      thisMonthConversionRate
    );

    // Completed appointments analytics
    const totalCompletedAppointments = await prisma.appointment.count({
      where: { status: COMPLETED_APPOINTMENT_STATUS },
    });

    const lastMonthCompletedAppointments = await prisma.appointment.count({
      where: {
        status: COMPLETED_APPOINTMENT_STATUS,
        createdAt: {
          gte: startOfLastMonth,
          lte: endOfLastMonth,
        },
      },
    });

    const thisMonthCompletedAppointments = await prisma.appointment.count({
      where: {
        status: COMPLETED_APPOINTMENT_STATUS,
        createdAt: {
          gte: startOfThisMonth,
          lte: now,
        },
      },
    });

    // Calculate appointment completion percent change
    const appointmentPercentChange = calculatePercentChange(
      lastMonthCompletedAppointments,
      thisMonthCompletedAppointments
    );

    return NextResponse.json({
      conversionRate,
      lastMonthConversionRate,
      thisMonthConversionRate,
      percentChange,
      totalCompleted: totalCompletedAppointments,
      appointmentPercentChange,
    });
  } catch (error) {
    debugLog.error('Failed to fetch analytics data', 
      { service: 'admin-analytics', operation: 'GET' },
      error
    );
    return NextResponse.json(
      { error: "Failed to fetch analytics data" },
      { status: 500 }
    );
  }
}

/**
 * Calculates percent change between two values.
 * @param oldValue Previous period value
 * @param newValue Current period value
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


// API Route Protection
export const GET = withAdminProtection(getHandler, {
  rateLimitType: 'admin'
});
