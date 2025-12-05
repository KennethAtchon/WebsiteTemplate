import { NextRequest, NextResponse } from "next/server";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import { withUserProtection } from "@/shared/middleware/api-route-protection";
import { debugLog } from "@/shared/utils/debug";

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

      return NextResponse.json({
        success: true,
        message: "Customer document will be created automatically on next checkout",
      });
    }

    const customerData = customerDoc.data();
    const currentStripeId = customerData?.stripeId;

    if (!currentStripeId) {
      // No stripeId to fix
      return NextResponse.json({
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

    return NextResponse.json({
      success: true,
      message: "Invalid Stripe customer ID cleared. A new one will be created on next checkout.",
      clearedStripeId: currentStripeId,
    });
  } catch (error: unknown) {
    debugLog.error(
      "Failed to fix Stripe customer ID",
      {
        service: "customer-fix-stripe-customer",
        operation: "POST",
      },
      {
        userId: authResult.user.id,
        error: error.message,
      }
    );

    return NextResponse.json(
      {
        error: "Failed to fix Stripe customer ID",
        details: error.message,
      },
      { status: 500 }
    );
  }
}

export const POST = withUserProtection(postHandler, {
  rateLimitType: "payment",
});

