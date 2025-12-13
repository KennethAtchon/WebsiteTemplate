/**
 * Lightweight API Docs endpoint
 *
 * The footer links to /api/docs; provide a small, always-available index.
 */

import { NextRequest, NextResponse } from "next/server";
import { withPublicProtection } from "@/shared/middleware/api-route-protection";

async function getHandler(_request: NextRequest) {
  return NextResponse.json(
    {
      name: "CalcPro API",
      notes:
        "This is a lightweight endpoint index. Most routes require auth and/or CSRF depending on method.",
      endpoints: [
        "/api/health",
        "/api/ready",
        "/api/live",
        "/api/csrf",
        "/api/auth/session",
        "/api/auth/logout",
        "/api/subscriptions/current",
        "/api/subscriptions/checkout",
        "/api/customer/profile",
        "/api/customer/fix-stripe-customer",
        "/api/admin/verify",
        "/api/admin/subscriptions",
        "/api/admin/orders",
        "/api/shared/contact-messages",
        "/api/analytics/web-vitals",
      ],
    },
    { status: 200 }
  );
}

export const GET = withPublicProtection(getHandler, {
  rateLimitType: "public",
  skipCSRF: true,
});


