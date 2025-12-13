import { NextRequest, NextResponse } from "next/server";
import { debugLog } from "@/shared/utils/debug";
import { withPublicProtection } from "@/shared/middleware/api-route-protection";

async function postHandler(request: NextRequest) {
  try {
    const body = await request.text();
    const completionData = JSON.parse(body);

    debugLog.info(
      "Form completion metric received",
      {
        service: "analytics",
        operation: "form-completion",
      },
      completionData
    );

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    debugLog.error(
      "Error processing form completion data",
      {
        service: "analytics",
        operation: "form-completion",
      },
      error
    );

    return NextResponse.json({ success: false }, { status: 500 });
  }
}

async function optionsHandler() {
  return new NextResponse(null, { status: 200 });
}

// API Route Protection
// SECURITY NOTE: CSRF protection is skipped for this analytics endpoint because:
// 1. This endpoint only logs metrics (read-only operation from security perspective)
// 2. It's called via sendBeacon() from client-side, which doesn't support custom headers
// 3. No state-changing operations are performed (no database writes, no user data modification)
// 4. Rate limiting provides protection against abuse
// If this endpoint is modified to write data to the database, CSRF protection should be added.
export const POST = withPublicProtection(postHandler, {
  rateLimitType: "public",
});

export const OPTIONS = withPublicProtection(optionsHandler, {
  skipRateLimit: true,
});
