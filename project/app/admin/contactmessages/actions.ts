/**
 * Server Actions for Contact Messages
 *
 * Provides server-side operations for fetching contact messages with pagination.
 */

"use server";

import { requireServerAdmin } from "@/shared/services/auth/server-auth";
import { getContactMessages } from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import { withAdminActionProtection } from "@/shared/middleware/server-action-protection";
import type { PaginatedContactMessages } from "@/shared/services/db/services/contact-service";

export interface FetchContactMessagesInput {
  page?: number;
  limit?: number;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface FetchContactMessagesResult {
  success: boolean;
  error?: string;
  data?: PaginatedContactMessages;
}

/**
 * Fetch contact messages with pagination
 */
async function _fetchContactMessagesAction(
  input: FetchContactMessagesInput
): Promise<FetchContactMessagesResult> {
  try {
    await requireServerAdmin();

    const { page = 1, limit = 50, search, dateFrom, dateTo } = input;

    const result = await getContactMessages({
      page,
      limit,
      search,
      dateFrom,
      dateTo,
    });

    return {
      success: true,
      data: result,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to fetch contact messages in Server Action",
      {
        service: "server-actions",
        operation: "fetchContactMessages",
      },
      error
    );
    return {
      success: false,
      error: "Failed to fetch contact messages",
    };
  }
}

export const fetchContactMessagesAction = withAdminActionProtection(
  _fetchContactMessagesAction,
  {
    actionName: "fetchContactMessages",
  }
);
