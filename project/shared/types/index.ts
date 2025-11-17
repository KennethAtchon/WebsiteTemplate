/**
 * Centralized type exports for the ACME application
 * This file re-exports all commonly used types to avoid duplication
 */

// Re-export Prisma types and extensions from mock.ts
export {
  // Extended UI types
  type AppointmentWithDetails,
  type OrderWithDetails,
  type MockOrder,
  type ProductData,
  
  // Re-exported Prisma types
  type Availability,
  type TimeSlot,
  type AppointmentStatus,
  type TimeSlotType,
  type Appointment,
  type Order,
  type User,
  type Therapy,
  
  // Prisma query result types
  type AppointmentWithIncludes,
  type UserWithAppointments,
  type TimeSlotWithStaff,
  
  // Helper functions
  formatAppointmentForUI,
  generateUserInitials,
  formatAppointmentTime,
  getAppointmentStatusColor
} from '@/shared/utils/mock';

// Additional commonly used derived types
export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  avatar?: string;
  initials: string;
}

export interface TherapySummary {
  id: string;
  name: string;
  price: number;
  duration?: number | null;
}

export interface OrderProduct {
  name: string;
  quantity: number;
  price: number;
}