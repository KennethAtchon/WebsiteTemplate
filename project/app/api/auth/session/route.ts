/**
 * Auth Session API
 *
 * Creates an HTTP-only Firebase session cookie from a Firebase ID token.
 * This enables SSR + Server Actions to authenticate without relying on Authorization headers.
 */

import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/shared/services/firebase/admin";
import { withPublicProtection } from "@/shared/middleware/api-route-protection";
import {
  createBadRequestResponse,
  createInternalErrorResponse,
  createSuccessResponse,
} from "@/shared/utils/api/response-helpers";
import {
  FIREBASE_SESSION_COOKIE_NAME,
  getSessionCookieOptions,
} from "@/shared/services/auth/session-cookie";
import { debugLog } from "@/shared/utils/debug";

const SESSION_EXPIRES_IN_SECONDS = 14 * 24 * 60 * 60; // 14 days

async function postHandler(request: NextRequest) {
  try {
    const body = (await request.json()) as { idToken?: string };
    const idToken = body?.idToken;

    if (!idToken || typeof idToken !== "string") {
      return createBadRequestResponse("idToken is required");
    }

    // Verify ID token first (ensures it's valid and issued by our project)
    await adminAuth.verifyIdToken(idToken);

    // Create a session cookie for SSR usage
    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: SESSION_EXPIRES_IN_SECONDS * 1000,
    });

    const response = createSuccessResponse({ success: true });
    response.cookies.set(
      FIREBASE_SESSION_COOKIE_NAME,
      sessionCookie,
      getSessionCookieOptions(SESSION_EXPIRES_IN_SECONDS)
    );

    return response;
  } catch (error) {
    debugLog.error(
      "Failed to create auth session cookie",
      { service: "auth-session-api", operation: "POST" },
      error
    );
    return createInternalErrorResponse("Failed to create session", error);
  }
}

export const POST = withPublicProtection(postHandler, {
  rateLimitType: "auth",
  skipCSRF: true,
});


