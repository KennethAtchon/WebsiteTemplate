import { NextRequest, NextResponse } from "next/server";
import { getCSRFTokenResponse } from "@/shared/services/csrf/csrf-protection";
import { withPublicProtection } from "@/shared/middleware/api-route-protection";
import {
  getSessionId,
  getOrCreateSessionId,
} from "@/shared/services/session/session-manager";
import { debugLog } from "@/shared/utils/debug";
import { shouldUseSecureCookies } from "@/shared/utils/config/envUtil";

/**
 * CSRF Token API
 * Provides CSRF tokens for client-side applications
 */

async function getHandler(request: NextRequest) {
  try {
    // Check if session ID already exists (before creating a new one)
    const existingSessionId = getSessionId(request);
    const sessionId = getOrCreateSessionId(request);

    const tokenData = getCSRFTokenResponse(sessionId);

    const response = NextResponse.json(tokenData, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });

    // Set session ID in cookie if it was newly created
    if (!existingSessionId) {
      response.cookies.set("session-id", sessionId, {
        httpOnly: true,
        secure: shouldUseSecureCookies(),
        sameSite: "strict",
        maxAge: 24 * 60 * 60, // 24 hours
      });
    }

    return response;
  } catch (error) {
    debugLog.error(
      "CSRF token generation error",
      { service: "csrf-api" },
      error
    );
    return NextResponse.json(
      { error: "Failed to generate CSRF token" },
      { status: 500 }
    );
  }
}

async function optionsHandler() {
  return new NextResponse(null, { status: 200 });
}

// API Route Protection
export const GET = withPublicProtection(getHandler, {
  rateLimitType: "public",
  skipCSRF: true,
});
export const OPTIONS = withPublicProtection(optionsHandler, {
  rateLimitType: "public",
});
