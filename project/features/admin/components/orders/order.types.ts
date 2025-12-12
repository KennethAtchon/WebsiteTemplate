/**
 * Order Types
 *
 * Shared types for order-related components.
 * Extracted to avoid circular dependencies.
 */

import type { Order as PrismaOrder } from "@/infrastructure/database/lib/generated/prisma";

const _ORDER_STATUS = {
  PAID: "paid",
  PENDING: "pending",
  CANCELLED: "cancelled",
} as const;

export type OrderStatus = (typeof _ORDER_STATUS)[keyof typeof _ORDER_STATUS];

// Extend centralized types with component-specific fields
export interface OrderAppointment {
  id: string;
  appointmentTime?: string;
  status?: string;
}

// Extended order type for orders list with component-specific fields
export interface Order extends Omit<PrismaOrder, "totalAmount" | "user"> {
  products?: OrderProduct[];
  totalAmount: string | number; // API returns various formats (converted from Decimal)
  appointments?: OrderAppointment[];
  customer: {
    name: string;
    email: string;
    avatar?: string;
  };
}

export interface OrderProduct {
  name: string;
  quantity: number;
  price: number;
}
