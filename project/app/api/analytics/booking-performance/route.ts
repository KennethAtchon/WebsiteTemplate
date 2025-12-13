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

export const POST = withPublicProtection(postHandler, {
  rateLimitType: "public",
  skipCSRF: true,
});


