/**
 * Auth Logout API
 *
 * Clears the HTTP-only Firebase session cookie.
 */

import { NextRequest } from "next/server";
import { withPublicProtection } from "@/shared/middleware/api-route-protection";
import { createSuccessResponse } from "@/shared/utils/api/response-helpers";
import {
  FIREBASE_SESSION_COOKIE_NAME,
  getSessionCookieOptions,
} from "@/shared/services/auth/session-cookie";

async function postHandler(_request: NextRequest) {
  const response = createSuccessResponse({ success: true });

  // Clear cookie
  response.cookies.set(FIREBASE_SESSION_COOKIE_NAME, "", {
    ...getSessionCookieOptions(0),
    maxAge: 0,
  });

  return response;
}

export const POST = withPublicProtection(postHandler, {
  rateLimitType: "auth",
  skipCSRF: true,
});


