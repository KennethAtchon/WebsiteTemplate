import { NextRequest, NextResponse } from "next/server";
import {
  getContactMessages,
  createContactMessage,
} from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import {
  contactMessageSchema,
  validateInput,
} from "@/shared/utils/validation/api-validation";
import {
  withGetProtection,
  withMutationProtection,
} from "@/shared/middleware/api-route-protection";
import { requireAdmin } from "@/features/auth/services/firebase-middleware";
import {
  createSuccessResponse,
  createBadRequestResponse,
  createInternalErrorResponse,
} from "@/shared/utils/api/response-helpers";

/**
 * GET /api/shared/contact-messages
 * Returns paginated list of contact messages for admin dashboard (Admin only).
 * Query parameters:
 * - page: Page number (1-based, default: 1)
 * - limit: Records per page (1-100, default: 50)
 * - search: Search term to filter by name, email, or subject
 * - dateFrom: Filter messages from this date (ISO string)
 * - dateTo: Filter messages up to this date (ISO string)
 */
async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) {
    return adminResult; // Error response
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const search = searchParams.get("search") || undefined;
    const dateFrom = searchParams.get("dateFrom") || undefined;
    const dateTo = searchParams.get("dateTo") || undefined;

    debugLog.info(
      "Fetching paginated contact messages",
      {
        service: "contact-messages",
        operation: "GET",
      },
      { page, limit, search, dateFrom, dateTo }
    );

    // Use contact service to fetch messages
    const result = await getContactMessages({
      page,
      limit,
      search,
      dateFrom,
      dateTo,
    });

    debugLog.info(
      "Successfully fetched paginated contact messages",
      {
        service: "contact-messages",
        operation: "GET",
      },
      { ...result }
    );

    return createSuccessResponse({
      messages: result.messages,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
        hasMore: result.hasMore,
        hasPrevious: result.hasPrevious,
        showing: result.showing,
        from: result.from,
        to: result.to,
      },
    });
  } catch (error) {
    debugLog.error(
      "Failed to fetch contact messages",
      { service: "contact-messages", operation: "GET" },
      error
    );
    return createInternalErrorResponse(
      "Failed to fetch contact messages",
      error
    );
  }
}

/**
 * POST /api/shared/contact-messages
 * Creates a new contact message (PUBLIC - customers can submit contact forms).
 * Includes comprehensive validation, rate limiting, and security measures.
 *
 * @param {ContactMessageInput} body - Contact message data
 * @returns {Object} Created contact message confirmation
 */
async function postHandler(request: NextRequest) {
  try {
    const data = await request.json();

    // Validate input data with comprehensive schema
    const validationResult = validateInput(
      contactMessageSchema,
      data,
      "contact-message-submission"
    );

    if (!validationResult.success) {
      debugLog.warn(
        "Invalid contact message submission",
        {
          service: "contact-messages",
          operation: "POST",
        },
        {
          error: validationResult.error,
          details: validationResult.details,
        }
      );

      return createBadRequestResponse(
        "Please check your information and try again",
        validationResult.details
      );
    }

    const { name, email, phone, subject, message, category } =
      validationResult.data;

    debugLog.info(
      "Processing contact message submission",
      {
        service: "contact-messages",
        operation: "POST",
      },
      {
        email: email.substring(0, 3) + "***", // Partial email for privacy
        category,
        messageLength: message.length,
      }
    );

    // Additional security checks for suspicious content
    const suspiciousPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi,
      /(http|https):\/\/[^\s]{10,}/gi, // Multiple URLs
      /(.)\1{50,}/gi, // Repeated characters (potential spam)
    ];

    const isSuspicious = suspiciousPatterns.some(
      (pattern) =>
        pattern.test(message) || pattern.test(subject) || pattern.test(name)
    );

    if (isSuspicious) {
      debugLog.warn(
        "Suspicious contact message content detected",
        {
          service: "contact-messages",
          operation: "POST",
        },
        {
          email: email.substring(0, 3) + "***",
          reason: "suspicious_patterns",
        }
      );

      return createBadRequestResponse(
        "Your message could not be submitted. Please ensure your message contains appropriate content.",
        { code: "CONTENT_VALIDATION_FAILED" }
      );
    }

    // Create contact message using service
    const newMessage = await createContactMessage({
      name,
      email,
      phone: phone || null,
      subject,
      message,
    });

    debugLog.info(
      "Contact message created successfully",
      {
        service: "contact-messages",
        operation: "POST",
      },
      {
        messageId: newMessage.id,
        email: email.substring(0, 3) + "***",
      }
    );

    // Return success without exposing sensitive data
    return createSuccessResponse(
      {
        message:
          "Your message has been sent successfully. We will get back to you soon.",
        id: newMessage.id,
        timestamp: newMessage.createdAt,
      },
      undefined,
      201
    );
  } catch (error: unknown) {
    debugLog.error(
      "Failed to create contact message",
      {
        service: "contact-messages",
        operation: "POST",
      },
      {
        error,
      }
    );

    // Don't expose internal error details to public users
    return createInternalErrorResponse(
      "Unable to send your message at this time. Please try again later or contact us directly.",
      { code: "SUBMISSION_FAILED" }
    );
  }
}

// API Route Protection
export const GET = withGetProtection(getHandler, {
  rateLimitType: "public",
});
export const POST = withMutationProtection(postHandler, {
  rateLimitType: "public",
});
