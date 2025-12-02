/**
 * DEPRECATION NOTE (2025-11-30):
 * The preferred subscription checkout flow now uses the client-side Firestore + onSnapshot approach.
 * This route's server-side polling is deprecated and kept only for fallback/legacy support.
 * Please update new integrations to use the client-side flow (see features/payments/services/stripe-checkout.ts).
 *
 * Subscription Checkout API Route - Modern SaaS Design
 *
 * Creates a Stripe checkout session for subscription purchases via Firebase Extension.
 * Creates a Firestore document that triggers the Firebase Stripe Extension.
 *
 * ARCHITECTURE NOTE:
 * ==================
 * This route handles SUBSCRIPTIONS only. Subscriptions are stored in Firestore
 * (managed by Firebase Stripe Extension), NOT in Prisma Orders.
 *
 * - Subscriptions → Firestore (this route)
 * - One-time Orders → Prisma (/api/customer/orders/create)
 *
 * When a subscription checkout completes:
 *   1. Firebase Extension creates subscription in Firestore
 *   2. Firebase Extension sets custom claims (stripeRole)
 *   3. NO Order record is created in Prisma (by design)
 *
 * To view subscriptions: Query Firestore at /admin/subscriptions
 * To view one-time orders: Query Prisma at /admin/orders
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import {
  getTierConfig,
  SUBSCRIPTION_TIERS,
  SubscriptionTier,
} from "@/shared/constants/subscription.constants";
import { debugLog } from "@/shared/utils/debug";
import { getFirestore } from "firebase-admin/firestore";
import { adminAuth } from "@/shared/services/firebase/admin";
import { withUserProtection } from "@/shared/middleware/api-route-protection";

async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Error response
  }

  try {
    const body = await request.json();
    const { tier, billingCycle = 'monthly' } = body;

    // Validate tier
    if (!tier || !Object.values(SUBSCRIPTION_TIERS).includes(tier)) {
      return NextResponse.json(
        { error: "Invalid subscription tier" },
        { status: 400 }
      );
    }

    // Validate billing cycle
    if (billingCycle !== 'monthly' && billingCycle !== 'annual') {
      return NextResponse.json(
        { error: "Invalid billing cycle. Must be 'monthly' or 'annual'" },
        { status: 400 }
      );
    }

    const tierConfig = getTierConfig(tier as SubscriptionTier, billingCycle);

    if (!tierConfig.stripePriceId) {
      debugLog.error(
        "Stripe Price ID not configured for tier",
        {
          service: "subscriptions-checkout",
          operation: "POST",
        },
        { tier, billingCycle }
      );

      return NextResponse.json(
        { error: "Subscription tier not properly configured" },
        { status: 500 }
      );
    }

    // Get trial days from environment or use default
    const trialDays = parseInt(process.env.SUBSCRIPTION_TRIAL_DAYS || "14");

    // Build success and cancel URLs
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || request.nextUrl.origin;
    const successUrl = `${baseUrl}/payment/success?type=subscription&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${baseUrl}/payment/cancel`;

    // Get Firestore instance
    const db = getFirestore();

    // Create checkout session document in Firestore
    // The Firebase Stripe Extension will pick this up and create the Stripe checkout session
    const checkoutSessionRef = db
      .collection("customers")
      .doc(authResult.user.id)
      .collection("checkout_sessions")
      .doc();

    const checkoutSessionData: any = {
      price: tierConfig.stripePriceId,
      mode: "subscription",
      success_url: successUrl,
      cancel_url: cancelUrl,
      allow_promotion_codes: true,
      metadata: {
        userId: authResult.user.id,
        tier: tier,
        billingCycle: billingCycle,
        userEmail: authResult.user.email || "",
      },
    };

    // Add trial period if configured
    if (trialDays > 0) {
      checkoutSessionData.trial_period_days = trialDays;
    }

    // Create the document - Firebase Extension will process it
    await checkoutSessionRef.set(checkoutSessionData);

    debugLog.info(
      "Checkout session document created in Firestore",
      {
        service: "subscriptions-checkout",
        operation: "POST",
      },
      {
        userId: authResult.user.id,
        tier,
        billingCycle,
        sessionId: checkoutSessionRef.id,
      }
    );

    // Wait for Firebase Extension to populate the URL (with timeout)
    // The Extension typically processes within a few seconds
    const maxWaitTime = 10000; // 10 seconds
    const checkInterval = 500; // Check every 500ms
    let elapsed = 0;

    while (elapsed < maxWaitTime) {
      const doc = await checkoutSessionRef.get();
      const data = doc.data();

      if (data?.url) {
        debugLog.info(
          "Checkout URL received from Firebase Extension",
          {
            service: "subscriptions-checkout",
            operation: "POST",
          },
          {
            userId: authResult.user.id,
            url: data.url,
          }
        );

        return NextResponse.json({ url: data.url });
      }

      if (data?.error) {
        debugLog.error(
          "Firebase Extension returned error",
          {
            service: "subscriptions-checkout",
            operation: "POST",
          },
          data.error
        );

        return NextResponse.json(
          { error: data.error.message || "Failed to create checkout session" },
          { status: 500 }
        );
      }

      // Wait before checking again
      await new Promise((resolve) => setTimeout(resolve, checkInterval));
      elapsed += checkInterval;
    }

    // Timeout - return session ID for client to poll/listen
    debugLog.warn(
      "Checkout session creation timeout - returning session ID for client polling",
      {
        service: "subscriptions-checkout",
        operation: "POST",
      }
    );

    return NextResponse.json(
      {
        sessionId: checkoutSessionRef.id,
        message:
          "Checkout session is being created. Please poll or listen to Firestore for the URL.",
        firestorePath: `customers/${authResult.user.id}/checkout_sessions/${checkoutSessionRef.id}`,
      },
      { status: 202 }
    ); // 202 Accepted - processing

    // Note: The Firebase Extension will asynchronously create the Stripe checkout session
    // and update this Firestore document with the 'url' field.
    // The client should listen to the Firestore document to get the checkout URL.
  } catch (error) {
    debugLog.error(
      "Error in subscription checkout",
      {
        service: "subscriptions-checkout",
        operation: "POST",
      },
      error
    );

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// API Route Protection
export const POST = withUserProtection(postHandler, {
  rateLimitType: "customer",
});
