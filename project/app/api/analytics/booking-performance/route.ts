/**
 * Booking Performance Analytics (legacy beacon)
 *
 * This is a no-op collector endpoint used by client-side performance monitoring.
 */

import { NextRequest, NextResponse } from "next/server";
import { withPublicProtection } from "@/shared/middleware/api-route-protection";

async function postHandler(_request: NextRequest) {
  // Intentionally accept and ignore payload; sendBeacon callers don't need a body.
  return new NextResponse(null, { status: 204 });
}

// API Route Protection
// SECURITY NOTE: CSRF protection is explicitly skipped for this analytics endpoint because:
// 1. This is a legacy beacon endpoint that only logs metrics (no state changes)
// 2. It's called via sendBeacon() from client-side, which doesn't support custom headers
// 3. No database writes or user data modifications are performed
// 4. Rate limiting provides protection against abuse
// If this endpoint is modified to write data to the database, CSRF protection should be added.
export const POST = withPublicProtection(postHandler, {
  rateLimitType: "public",
  skipCSRF: true,
});
