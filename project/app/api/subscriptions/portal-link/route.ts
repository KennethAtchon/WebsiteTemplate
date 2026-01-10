/**
 * Customer Portal API Route
 *
 * Creates a Stripe Customer Portal link for users to manage their subscriptions.
 * Uses Firebase Extension's createPortalLink function via HTTP call.
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import { debugLog } from "@/shared/utils/debug";
import { withUserProtection } from "@/shared/middleware/api-route-protection";
import {
  createSuccessResponse,
  createUnauthorizedResponse,
  createInternalErrorResponse,
} from "@/shared/utils/api/response-helpers";
import { subscriptionPortalLinkSchema } from "@/shared/utils/validation/api-validation";

async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Error response
  }

  try {
    // Get Firebase ID token from the authenticated user
    const token =
      request.headers.get("authorization")?.replace("Bearer ", "") ||
      request.cookies.get("__session")?.value;

    if (!token) {
      return createUnauthorizedResponse("Authentication required");
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || request.nextUrl.origin;
    const projectId = process.env.FIREBASE_PROJECT_ID || "gamma-didiservices";
    const region = "us-central1"; // Default region for Firebase Extension

    // Firebase Extension callable function URL
    // Callable functions use this format: https://[region]-[project-id].cloudfunctions.net/[function-name]
    const functionUrl = `https://${region}-${projectId}.cloudfunctions.net/ext-firestore-stripe-payments-createPortalLink`;

    // Firebase callable functions expect data in a specific format
    const callableData = {
      data: {
        returnUrl: `${baseUrl}/account/subscription`,
        locale: "auto",
      },
    };

    // Call Firebase Extension function via HTTP
    const response = await fetch(functionUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(callableData),
    });

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ error: "Unknown error" }));
      debugLog.error("Firebase Extension returned error", {
        service: "subscriptions-portal",
        operation: "POST",
        status: response.status,
        errorData,
      });
      throw new Error(
        errorData.error?.message || errorData.error || `HTTP ${response.status}`
      );
    }

    const result = await response.json();

    // Log the full response structure for debugging
    debugLog.info("Firebase Extension response received", {
      service: "subscriptions-portal",
      operation: "POST",
      userId: authResult.user.id,
      responseKeys: Object.keys(result),
      hasData: !!result.data,
      hasUrl: !!result.url,
      hasResult: !!result.result,
      dataKeys: result.data ? Object.keys(result.data) : [],
      fullResponse: JSON.stringify(result, null, 2).substring(0, 500), // First 500 chars for debugging
    });

    // Firebase callable functions can return data in different formats when called via HTTP:
    // 1. result.data.url (standard callable format)
    // 2. result.url (direct format)
    // 3. result.result?.url (nested format)
    // 4. result.result?.data?.url (double nested)
    // 5. result.data (if data is the URL string itself)
    // 6. Check for error in response
    if (result.error) {
      debugLog.error("Firebase Extension returned error in response", {
        service: "subscriptions-portal",
        operation: "POST",
        error: result.error,
      });
      throw new Error(
        result.error.message || result.error || "Firebase Extension error"
      );
    }

    const portalUrl =
      result.data?.url ||
      result.url ||
      result.result?.url ||
      result.result?.data?.url ||
      (typeof result.data === "string" ? result.data : null) ||
      (typeof result === "string" ? result : null);

    if (!portalUrl) {
      debugLog.error("No portal URL found in response", {
        service: "subscriptions-portal",
        operation: "POST",
        responseStructure: JSON.stringify(result, null, 2),
      });
      throw new Error(
        `No portal URL in response. Response structure: ${JSON.stringify(result).substring(0, 200)}`
      );
    }

    debugLog.info("Portal link created successfully", {
      service: "subscriptions-portal",
      operation: "POST",
      userId: authResult.user.id,
    });

    return createSuccessResponse({
      url: portalUrl,
    });
  } catch (error) {
    debugLog.error(
      "Error creating portal link",
      {
        service: "subscriptions-portal",
        operation: "POST",
      },
      error
    );

    return createInternalErrorResponse("Failed to create portal link", error);
  }
}

// API Route Protection
export const POST = withUserProtection(postHandler, {
  bodySchema: subscriptionPortalLinkSchema, // Automatic validation + XSS protection
  rateLimitType: "customer",
});
