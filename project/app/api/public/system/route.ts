import { NextResponse } from "next/server";
import { prisma } from "@/shared/services/db/prisma";
import debugLog from "@/shared/utils/debug";
import { withPublicProtection } from "@/shared/middleware/api-route-protection";

async function getHandler() {
  try {
    // Check if there are any admin users (staff members)
    const adminCount = await prisma.user.count({
      where: {
        role: "admin",
        isActive: true,
        isDeleted: false,
      },
    });

    // Products, availability, and time slots features removed
    const productCount = 0;
    const availabilityCount = 0;
    const futureSlotCount = 0;

    const systemStatus = {
      hasStaff: adminCount > 0,
      hasProducts: false, // Feature removed
      hasAvailability: false, // Feature removed
      hasFutureSlots: false, // Feature removed
      canAcceptBookings: adminCount > 0, // Simplified - only check for staff
      counts: {
        staff: adminCount,
        products: productCount,
        availabilities: availabilityCount,
        futureSlots: futureSlotCount,
      },
      issues: [] as string[],
    };

    // Identify specific issues
    if (!systemStatus.hasStaff) {
      systemStatus.issues.push(
        "No staff members available. Please add admin users."
      );
    }

    return NextResponse.json({
      success: true,
      system: systemStatus,
    });
  } catch (error) {
    debugLog.error(
      "Failed to check system status",
      { service: "public-system", operation: "GET" },
      error
    );
    return NextResponse.json(
      { success: false, error: "Failed to check system status" },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withPublicProtection(getHandler, {
  rateLimitType: "public",
  skipCSRF: true,
});
