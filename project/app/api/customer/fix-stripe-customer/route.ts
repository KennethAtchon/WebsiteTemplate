import { NextRequest, NextResponse } from "next/server";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import { withUserProtection } from "@/shared/middleware/api-route-protection";
import { fixStripeCustomerSchema } from "@/shared/utils/validation/api-validation";
import { debugLog } from "@/shared/utils/debug";
import {
  createSuccessResponse,
  createInternalErrorResponse,
} from "@/shared/utils/api/response-helpers";

/**
 * POST /api/customer/fix-stripe-customer
 *
 * Fixes invalid Stripe customer IDs by clearing the stripeId field in Firestore.
 * This allows the Firebase Stripe Extension to create a new customer automatically.
 *
 * Use this endpoint when you encounter "No such customer" errors during checkout.
 */
async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Error response
  }

  try {
    const db = getFirestore();
    const customerRef = db.collection("customers").doc(authResult.user.id);
    const customerDoc = await customerRef.get();

    if (!customerDoc.exists) {
      // Customer document doesn't exist, which is fine - Extension will create it
      debugLog.info(
        "Customer document does not exist - Extension will create it on next checkout",
        {
          service: "customer-fix-stripe-customer",
          operation: "POST",
        },
        { userId: authResult.user.id }
      );

      return createSuccessResponse({
        success: true,
        message:
          "Customer document will be created automatically on next checkout",
      });
    }

    const customerData = customerDoc.data();
    const currentStripeId = customerData?.stripeId;

    if (!currentStripeId) {
      // No stripeId to fix
      return createSuccessResponse({
        success: true,
        message: "No Stripe customer ID found - will be created automatically",
      });
    }

    // Clear the invalid stripeId field
    // Using FieldValue.delete() to remove the field completely
    await customerRef.update({
      stripeId: FieldValue.delete(),
    });

    debugLog.info(
      "Cleared invalid Stripe customer ID",
      {
        service: "customer-fix-stripe-customer",
        operation: "POST",
      },
      {
        userId: authResult.user.id,
        clearedStripeId: currentStripeId,
      }
    );

    return createSuccessResponse({
      success: true,
      message:
        "Invalid Stripe customer ID cleared. A new one will be created on next checkout.",
      clearedStripeId: currentStripeId,
    });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    debugLog.error(
      "Failed to fix Stripe customer ID",
      {
        service: "customer-fix-stripe-customer",
        operation: "POST",
      },
      {
        userId: authResult.user.id,
        error: errorMessage,
      }
    );

    return createInternalErrorResponse("Failed to fix Stripe customer ID", {
      details: errorMessage,
    });
  }
}

import { fixStripeCustomerSchema } from "@/shared/utils/validation/api-validation";

export const POST = withUserProtection(postHandler, {
  bodySchema: fixStripeCustomerSchema, // Automatic validation + XSS protection
  rateLimitType: "payment",
});
