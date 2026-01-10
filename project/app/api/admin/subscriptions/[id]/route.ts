/**
 * Admin Subscription by ID API Route - Modern SaaS Design
 *
 * GET: Get subscription details from Firestore
 * PATCH: Admin cannot update subscriptions - managed by Stripe/Firebase Extension
 *
 * Note: Subscriptions are managed by Stripe and synced to Firestore via Firebase Extension.
 * Admin updates should be done through Stripe Dashboard or Stripe API.
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/firebase-middleware";
import { getFirestore } from "firebase-admin/firestore";
import { prisma } from "@/shared/services/db/prisma";
import { debugLog } from "@/shared/utils/debug";
import { withAdminProtection } from "@/shared/middleware/api-route-protection";
import { updateSubscriptionSchema } from "@/shared/utils/validation/api-validation";
import {
  createSuccessResponse,
  createNotFoundResponse,
  createInternalErrorResponse,
  createBadRequestResponse,
} from "@/shared/utils/api/response-helpers";

async function getHandler(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) {
    return adminResult;
  }

  try {
    const db = getFirestore();
    const customersRef = db.collection("customers");
    const customersSnapshot = await customersRef.get();

    // Search for subscription across all customers
    let subscriptionDoc: FirebaseFirestore.DocumentSnapshot | null = null;
    let customerId: string | null = null;

    for (const customerDoc of customersSnapshot.docs) {
      const subscriptionsRef = customerDoc.ref.collection("subscriptions");
      const subDoc = await subscriptionsRef.doc(params.id).get();

      if (subDoc.exists) {
        subscriptionDoc = subDoc;
        customerId = customerDoc.id;
        break;
      }
    }

    if (!subscriptionDoc || !subscriptionDoc.exists) {
      return createNotFoundResponse("Subscription not found");
    }

    const subData = subscriptionDoc.data();
    if (!subData) {
      return createNotFoundResponse("Subscription data not found");
    }

    // Get user info from Prisma
    const dbUser = await prisma.user.findUnique({
      where: { firebaseUid: customerId! },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    // Extract tier from metadata
    const tierFromMetadata =
      subData.metadata?.tier ||
      subData.items?.data?.[0]?.price?.product?.metadata?.firebaseRole ||
      "basic";

    const subscription = {
      id: subscriptionDoc.id,
      userId: customerId,
      user: dbUser || {
        id: customerId!,
        name: subData.metadata?.userEmail || "Unknown",
        email: subData.metadata?.userEmail || "",
      },
      tier: tierFromMetadata,
      status: subData.status || "incomplete",
      stripeCustomerId: subData.customer,
      stripeSubscriptionId: subData.id,
      currentPeriodStart: subData.current_period_start
        ? new Date(subData.current_period_start * 1000)
        : null,
      currentPeriodEnd: subData.current_period_end
        ? new Date(subData.current_period_end * 1000)
        : null,
      cancelAtPeriodEnd: subData.cancel_at_period_end || false,
      canceledAt: subData.canceled_at
        ? new Date(subData.canceled_at * 1000)
        : null,
      createdAt: subData.created
        ? new Date(subData.created * 1000)
        : subscriptionDoc.createTime?.toDate() || new Date(),
      updatedAt: subData.updated
        ? new Date(subData.updated * 1000)
        : subscriptionDoc.updateTime?.toDate() || new Date(),
      // Include full Firestore data for admin reference
      firestoreData: subData,
    };

    return createSuccessResponse({ subscription });
  } catch (error) {
    debugLog.error(
      "Error fetching subscription",
      {
        service: "admin-subscriptions-api",
        operation: "GET",
      },
      error
    );

    return createInternalErrorResponse("Failed to fetch subscription", error);
  }
}

async function patchHandler(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // params.id is available but not used in this handler
  void params.id;
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) {
    return adminResult;
  }

  // Subscriptions are managed by Stripe and synced via Firebase Extension
  // Admin updates should be done through Stripe Dashboard or Stripe API
  return createBadRequestResponse(
    "Subscription updates are managed by Stripe. Please use Stripe Dashboard or Stripe API to update subscriptions.",
    {
      message:
        "Subscriptions are automatically synced from Stripe to Firestore via Firebase Extension.",
    }
  );
}

// API Route Protection
import { updateSubscriptionSchema } from "@/shared/utils/validation/api-validation";

export const GET = withAdminProtection(getHandler, {
  rateLimitType: "admin",
});

export const PATCH = withAdminProtection(patchHandler, {
  bodySchema: updateSubscriptionSchema, // Automatic validation + XSS protection
  rateLimitType: "admin",
});
