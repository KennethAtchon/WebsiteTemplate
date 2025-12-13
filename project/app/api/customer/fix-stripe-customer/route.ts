/**
 * Fix Stripe Customer ID API
 *
 * Clears an invalid Stripe customer ID stored by the Firebase Stripe Extension in Firestore.
 * This allows the extension to recreate a new customer on the next checkout attempt.
 */

import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getFirestore } from "@/shared/services/firebase/admin";
import { withUserProtection } from "@/shared/middleware/api-route-protection";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import {
  createInternalErrorResponse,
  createSuccessResponse,
} from "@/shared/utils/api/response-helpers";
import { debugLog } from "@/shared/utils/debug";

async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  try {
    const db = getFirestore();
    const customerRef = db.collection("customers").doc(authResult.user.firebaseUid);

    await customerRef.update({
      stripeId: FieldValue.delete(),
    });

    return createSuccessResponse({ success: true });
  } catch (error) {
    debugLog.error(
      "Failed to clear invalid stripeId",
      { service: "fix-stripe-customer-api", operation: "POST" },
      error
    );
    return createInternalErrorResponse("Failed to fix customer", error);
  }
}

export const POST = withUserProtection(postHandler, { rateLimitType: "customer" });


