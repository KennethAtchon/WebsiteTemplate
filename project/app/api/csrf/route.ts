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
 * 
 * Security Model:
 * - Same-origin requests: Can create new sessions (legitimate users)
 * - Cross-origin requests: Require existing session (prevents malicious servers)
 * 
 * This prevents malicious servers from creating sessions via cross-origin requests
 * while still allowing legitimate users to get tokens on first visit.
 */

function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  
  // No origin header means same-origin request
  if (!origin) {
    return true;
  }
  
  // Check if origin matches the request host
  const originUrl = new URL(origin);
  const requestUrl = new URL(request.url);
  
  // Same protocol, hostname, and port = same origin
  return (
    originUrl.protocol === requestUrl.protocol &&
    originUrl.hostname === requestUrl.hostname &&
    originUrl.port === requestUrl.port
  );
}

async function getHandler(request: NextRequest) {
  try {
    const isSameOrigin = isSameOriginRequest(request);
    
    // Security: Reject cross-origin requests outright
    // CSRF tokens are same-origin only by design (they prevent cross-origin attacks)
    // Even if we checked for cookies, sameSite: "strict" prevents cookies from being
    // sent cross-origin anyway, so cross-origin requests would always fail
    if (!isSameOrigin) {
      debugLog.debug(
        "CSRF token request rejected - cross-origin not allowed",
        { service: "csrf-api" },
        {
          origin: request.headers.get("origin"),
        }
      );
      return NextResponse.json(
        {
          error: "Cross-origin requests not allowed",
          code: "CORS_NOT_ALLOWED",
          message: "CSRF tokens are only available for same-origin requests. This endpoint does not support cross-origin access.",
        },
        { status: 403 }
      );
    }
    
    // Same-origin: Get existing session (from cookie or header)
    const existingSessionId = getSessionId(request);
    
    // Get or create session (only creates if same-origin or session exists)
    const sessionId = getOrCreateSessionId(request);
    const tokenData = getCSRFTokenResponse(sessionId);

    const response = NextResponse.json(tokenData, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });

    // Hybrid approach: Set httpOnly cookie for session ID (XSS-safe)
    // CSRF token is returned in response body (sent via header, CSRF-safe)
    if (!existingSessionId && isSameOrigin) {
      // Set httpOnly cookie - JavaScript can't read it (XSS protection)
      response.cookies.set("session-id", sessionId, {
        httpOnly: true, // JavaScript can't read this (XSS protection)
        secure: shouldUseSecureCookies(), // HTTPS only in production
        sameSite: "strict", // CSRF protection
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
