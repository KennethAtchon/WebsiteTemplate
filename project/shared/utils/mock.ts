/**
 * Mock data and helper functions using Prisma types
 */
import { 
  Appointment as PrismaAppointment,
  Order as PrismaOrder,
  User as PrismaUser,
  Therapy as PrismaTherapy,
  Availability,
  TimeSlot,
  AppointmentStatus,
  TimeSlotType,
  Prisma
} from '@/infrastructure/database/lib/generated/prisma';

// Extended types for UI components with computed fields
export interface AppointmentWithDetails extends Omit<PrismaAppointment, 'customer' | 'staff'> {
  customer: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    avatar?: string;
    initials: string;
  };
  staff: {
    id: string;
    name: string;
    email: string;
  };
  timeSlot?: {
    id: string;
    startTime: Date;
    endTime: Date;
    type: TimeSlotType;
  } | null;
}

export interface OrderWithDetails extends Omit<PrismaOrder, 'user'> {
  customer: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    initials: string;
  };
  products: { name: string; quantity: number; price: number }[];
  appointmentId?: string;
}

// Re-export Prisma types for convenience
export type { 
  Availability, 
  TimeSlot, 
  AppointmentStatus, 
  TimeSlotType,
  PrismaAppointment as Appointment,
  PrismaOrder as Order,
  PrismaUser as User,
  PrismaTherapy as Therapy
};

// Type aliases for commonly used Prisma queries
export type AppointmentWithIncludes = Prisma.AppointmentGetPayload<{
  include: {
    customer: true;
    staff: true;
    // No therapy relation - service details are stored directly on appointment
    timeSlot: true;
    order: {
      include: {
        orderTherapies: {
          include: {
            therapy: true;
          };
        };
      };
    };
  };
}>;

export type UserWithAppointments = Prisma.UserGetPayload<{
  include: {
    Appointments: true;
    StaffAppointments: true;
  };
}>;

export type TimeSlotWithStaff = Prisma.TimeSlotGetPayload<{
  include: {
    staff: true;
    appointment: true;
  };
}>;

/**
 * Legacy mock data - kept for backward compatibility
 */
export interface MockOrder {
  id: string;
  customer: {
    name: string;
    email: string;
    avatar: string;
    initials: string;
  };
  date: string;
  products: { name: string; quantity: number; price: number }[];
  status: string;
  appointmentId: string;
  total: string;
}

/**
 * Products mock data
 */
export interface ProductData {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  duration: number;
  status: string;
  image: string;
  stock: number;
  popular?: boolean;
  benefits?: string[];
  imageUrl?: string;
}


// Helper functions for working with Prisma types
export function formatAppointmentForUI(appointment: AppointmentWithIncludes): AppointmentWithDetails {
  return {
    ...appointment,
    customer: {
      ...appointment.customer,
      initials: appointment.customer.name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase(),
    },
  };
}

export function generateUserInitials(name: string): string {
  if (!name || typeof name !== 'string') {
    return '';
  }

  const trimmed = name.trim();
  if (!trimmed) {
    return '';
  }

  // Special case: if it's just punctuation and spaces, return all non-space chars
  if (/^[^\w]*$/.test(trimmed)) {
    return trimmed.replace(/\s+/g, '');
  }

  // Split by spaces, then further split hyphenated words
  const words = trimmed.split(/\s+/).filter(word => word.length > 0);

  if (words.length === 0) {
    return '';
  }

  // For each word, handle hyphens and apostrophes differently
  const allInitials = [];

  for (const word of words) {
    if (word.includes('-')) {
      // Split hyphenated words like "Jean-Claude" into "J" and "C"
      const hyphenatedParts = word.split('-').filter(part => part.length > 0);
      for (const part of hyphenatedParts) {
        const cleanPart = part.replace(/^[^\w]+/, ''); // Remove leading punctuation
        if (cleanPart.length > 0) {
          allInitials.push(cleanPart[0]);
        } else if (part.length > 0) {
          allInitials.push(part[0]);
        }
      }
    } else {
      // For words with apostrophes like "O'Connor", treat as single word
      const cleanWord = word.replace(/^[^\w]+/, ''); // Remove leading punctuation
      if (cleanWord.length > 0) {
        allInitials.push(cleanWord[0]);
      } else if (word.length > 0) {
        allInitials.push(word[0]);
      }
    }
  }

  return allInitials.join('').toUpperCase();
}

// Date and time utilities for appointments
export function formatAppointmentTime(startTime: Date, endTime: Date): string {
  const start = new Date(startTime);
  const end = new Date(endTime);

  return `${start.toLocaleDateString()} ${start.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC'
  })} - ${end.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC'
  })}`;
}

export function getAppointmentStatusColor(status: AppointmentStatus): string {
  switch (status) {
    case 'CONFIRMED':
      return 'bg-emerald-500 hover:bg-emerald-600';
    case 'PENDING':
      return 'text-amber-600 border-amber-600';
    case 'CANCELLED':
      return 'bg-red-500 hover:bg-red-600';
    case 'COMPLETED':
      return 'bg-green-600 hover:bg-green-700';
    case 'IN_PROGRESS':
      return 'bg-blue-500 hover:bg-blue-600';
    case 'NO_SHOW':
      return 'bg-orange-500 hover:bg-orange-600';
    case 'RESCHEDULED':
      return 'text-purple-600 border-purple-600';
    default:
      return 'bg-gray-500 hover:bg-gray-600';
  }
}