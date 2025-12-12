/**
 * Contact Service - Data Access Layer
 *
 * Provides reusable database operations for contact messages.
 * Used by both Server Components and API routes.
 *
 * Note: Contact message fields are automatically encrypted/decrypted
 * by the Prisma client extension in prisma.ts
 *
 * @example
 * ```typescript
 * // In Server Component
 * const messages = await getContactMessages({ page: 1, limit: 50 });
 *
 * // In API Route
 * const result = await getContactMessages({ page, limit, search });
 * return NextResponse.json(result);
 * ```
 */

import { prisma } from "../prisma";
import type { ContactMessage } from "@/infrastructure/database/lib/generated/prisma";
import {
  createSearchConditions,
  createDateRangeConditions,
} from "@/shared/utils/helpers/pagination";

export interface GetContactMessagesOptions {
  page?: number;
  limit?: number;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface PaginatedContactMessages {
  messages: Array<{
    id: string;
    name: string;
    email: string;
    phone: string | null;
    subject: string;
    message: string;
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

export interface CreateContactMessageInput {
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
}

/**
 * Get paginated list of contact messages (admin view)
 *
 * @param options - Pagination and filter options
 * @returns Paginated contact messages with metadata
 */
export async function getContactMessages(
  options: GetContactMessagesOptions = {}
): Promise<PaginatedContactMessages> {
  const { page = 1, limit = 50, search, dateFrom, dateTo } = options;
  const skip = (page - 1) * limit;

  // Build search and filter conditions
  const searchConditions = search
    ? createSearchConditions(search, ["name", "email", "subject"])
    : undefined;
  const dateConditions = createDateRangeConditions(
    dateFrom,
    dateTo,
    "createdAt"
  );

  const whereConditions = {
    ...searchConditions,
    ...dateConditions,
  };

  const [messages, total] = await Promise.all([
    prisma.contactMessage.findMany({
      where: whereConditions,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        subject: true,
        message: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc", // Most recent first
      },
      take: limit,
      skip,
    }),
    prisma.contactMessage.count({ where: whereConditions }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    messages,
    total,
    page,
    limit,
    totalPages,
    hasMore: page < totalPages,
    hasPrevious: page > 1,
    showing: messages.length,
    from: skip + 1,
    to: skip + messages.length,
  };
}

/**
 * Create a new contact message
 *
 * Note: Fields are automatically encrypted by Prisma client extension
 *
 * @param data - Contact message data
 * @returns Created contact message (with selected fields only)
 */
export async function createContactMessage(
  data: CreateContactMessageInput
): Promise<{
  id: string;
  name: string;
  email: string;
  subject: string;
  createdAt: Date;
}> {
  const newMessage = await prisma.contactMessage.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      subject: data.subject,
      message: data.message,
    },
    select: {
      id: true,
      name: true,
      email: true,
      subject: true,
      createdAt: true,
      // Don't return the full message content for security
    },
  });

  return newMessage;
}

/**
 * Get contact message by ID
 *
 * @param messageId - Message ID to fetch
 * @returns Contact message or null if not found
 */
export async function getContactMessageById(
  messageId: string
): Promise<ContactMessage | null> {
  return prisma.contactMessage.findUnique({
    where: { id: messageId },
  });
}
