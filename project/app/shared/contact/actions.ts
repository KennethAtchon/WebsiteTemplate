/**
 * Server Actions for Contact Messages
 *
 * Provides server-side mutations for contact message operations.
 */

"use server";

import { revalidatePath } from "next/cache";
import { createContactMessage } from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import {
  contactMessageSchema,
  validateInput,
} from "@/shared/utils/validation/api-validation";
import { withContactActionProtection } from "@/shared/middleware/server-action-protection";

export interface CreateContactMessageInput {
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
}

export interface CreateContactMessageResult {
  success: boolean;
  error?: string;
  messageId?: string;
  timestamp?: Date;
}

/**
 * Create a contact message (Public - no auth required)
 *
 * Revalidates the admin contact messages page after creation.
 */
async function _createContactMessageAction(
  data: CreateContactMessageInput
): Promise<CreateContactMessageResult> {
  try {
    // Validate input data
    const validationResult = validateInput(
      contactMessageSchema,
      data,
      "server-action-contact-message"
    );

    if (!validationResult.success) {
      debugLog.warn(
        "Invalid contact message submission in Server Action",
        {
          service: "server-actions",
          operation: "createContactMessage",
        },
        {
          error: validationResult.error,
          details: validationResult.details,
        }
      );

      return {
        success: false,
        error: "Please check your information and try again",
      };
    }

    const { name, email, phone, subject, message } = validationResult.data;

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
        "Suspicious contact message content detected in Server Action",
        {
          service: "server-actions",
          operation: "createContactMessage",
        },
        {
          email: email.substring(0, 3) + "***",
          reason: "suspicious_patterns",
        }
      );

      return {
        success: false,
        error:
          "Your message could not be submitted. Please ensure your message contains appropriate content.",
      };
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
      "Contact message created successfully via Server Action",
      {
        service: "server-actions",
        operation: "createContactMessage",
      },
      {
        messageId: newMessage.id,
        email: email.substring(0, 3) + "***",
      }
    );

    // Revalidate admin contact messages page
    revalidatePath("/admin/contactmessages");

    return {
      success: true,
      messageId: newMessage.id,
      timestamp: newMessage.createdAt,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to create contact message in Server Action",
      {
        service: "server-actions",
        operation: "createContactMessage",
      },
      error
    );

    return {
      success: false,
      error:
        "Unable to send your message at this time. Please try again later or contact us directly.",
    };
  }
}

export const createContactMessageAction = withContactActionProtection(
  _createContactMessageAction,
  {
    actionName: "createContactMessage",
  }
);
