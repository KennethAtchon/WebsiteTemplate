import { NextResponse } from 'next/server';
import { prisma } from '@/shared/services/db/prisma';
import debugLog from '@/shared/utils/debug';
import { withPublicProtection } from '@/shared/middleware/api-route-protection';

async function getHandler() {
  try {
    // Check if there are any admin users (staff members)
    const adminCount = await prisma.user.count({
      where: {
        role: 'admin',
        isActive: true,
        isDeleted: false,
      },
    });

    // Check if there are any therapies available
    const therapyCount = await prisma.therapy.count({
      where: {
        status: { not: 'draft' }, // Assuming 'draft' means not available
        isDeleted: false,
      },
    });

    // Check if there are any availability patterns
    const availabilityCount = await prisma.availability.count({
      where: {
        isActive: true,
      },
    });

    // Check if there are any available time slots in the future
    // Note: Available slots are calculated dynamically from Availability rules
    // Here we check for blocked slots to estimate availability
    const blockedSlotCount = await prisma.timeSlot.count({
      where: {
        startTime: {
          gte: new Date(),
        },
        type: 'BLOCKED',
      },
    });
    
    // For system health, we consider having some availability patterns as good
    const futureSlotCount = availabilityCount;

    const systemStatus = {
      hasStaff: adminCount > 0,
      hasTherapies: therapyCount > 0,
      hasAvailability: availabilityCount > 0,
      hasFutureSlots: futureSlotCount > 0,
      canAcceptBookings: adminCount > 0 && availabilityCount > 0 && futureSlotCount > 0,
      counts: {
        staff: adminCount,
        therapies: therapyCount,
        availabilities: availabilityCount,
        futureSlots: futureSlotCount,
      },
      issues: [] as string[],
    };

    // Identify specific issues
    if (!systemStatus.hasStaff) {
      systemStatus.issues.push('No staff members available. Please add admin users to accept bookings.');
    }
    if (!systemStatus.hasTherapies) {
      systemStatus.issues.push('No therapies/services available. Please add services to your catalog.');
    }
    if (!systemStatus.hasAvailability) {
      systemStatus.issues.push('No staff availability patterns configured. Please set up working hours.');
    }
    if (!systemStatus.hasFutureSlots) {
      systemStatus.issues.push('No future time slots available. Please generate time slots or update availability.');
    }

    return NextResponse.json({
      success: true,
      system: systemStatus,
    });

  } catch (error) {
    debugLog.error('Failed to check system status', { service: 'public-system', operation: 'GET' }, error);
    return NextResponse.json(
      { success: false, error: 'Failed to check system status' },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withPublicProtection(getHandler, {
  rateLimitType: 'public',
  skipCSRF: true
});
