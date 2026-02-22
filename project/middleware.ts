import { NextRequest, NextResponse } from "next/server";
import {
  getAllowedCorsOrigins,
  IS_PRODUCTION,
} from "@/shared/utils/config/envUtil";

/**
 * CORS configuration with strict origin validation
 */
const getAllowedOrigins = getAllowedCorsOrigins;

/**
 * Validates if the origin is allowed for CORS requests
 */
const isOriginAllowed = (origin: string | null): boolean => {
  if (!origin) return false;
  const allowedOrigins = getAllowedOrigins();
  return allowedOrigins.includes(origin);
};

/**
 * Handles CORS preflight requests
 * SECURITY: Never use wildcard (*) with credentials enabled
 */
const handleCorsPreflightRequest = (request: NextRequest): NextResponse => {
  const origin = request.headers.get("origin");

  if (!isOriginAllowed(origin)) {
    return new NextResponse(null, { status: 403 });
  }

  const response = new NextResponse(null, { status: 200 });

  // SECURITY FIX (SEC-001): Never use wildcard when credentials are enabled
  // Only set origin if it's explicitly allowed
  if (origin) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
  }

  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, PATCH, OPTIONS"
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With, Accept, Origin, Cache-Control, X-File-Name, X-CSRF-Token"
  );
  response.headers.set("Access-Control-Max-Age", "86400");

  return response;
};

/**
 * Security headers middleware for comprehensive protection
 *
 * SCOPE: This middleware runs on EVERY request (pages + API), not just /api/*
 * - Page requests: /, /about, /admin, etc. (gets security headers)
 * - API requests: /api/* (gets security headers + CORS handling)
 * - Static files: Excluded (images, fonts, etc. don't go through middleware)
 *
 * What it does:
 * - CORS: Handles OPTIONS preflight requests for /api/* routes only
 *   (CORS validation and headers are handled by api-route-protection.ts to support custom origins)
 * - Security headers: Applied to ALL requests (CSP, HSTS, X-Frame-Options, etc.)
 * - Cache control: Only for /admin and /api/* routes
 *
 * Note: Rate limiting and CSRF are handled at API route level (not in middleware)
 * due to edge runtime limitations (can't use Redis/crypto in edge runtime)
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Handle CORS preflight requests for API routes
  if (request.method === "OPTIONS" && pathname.startsWith("/api/")) {
    return handleCorsPreflightRequest(request);
  }

  // OpenTelemetry tracing is disabled in Prisma client configuration
  // to prevent traceparent header issues with undici library

  // CSRF protection is handled at the API route level due to edge runtime limitations
  // The crypto module used by CSRF protection is not available in edge runtime

  // Rate limiting is handled at the API route level due to edge runtime limitations
  // The Redis connection used by rate limiting is not available in edge runtime

  // Locale detection is handled in layout.tsx via getLocale() from next-intl/server
  // No middleware routing needed when using localePrefix: "never"

  const response = NextResponse.next();

  // Apply security headers
  applySecurityHeaders(response, request);

  return response;
}

/**
 * Applies comprehensive security headers to a response
 */
function applySecurityHeaders(
  response: NextResponse,
  _request: NextRequest
): void {
  // Cross-Origin-Opener-Policy for popup authentication
  response.headers.set(
    "Cross-Origin-Opener-Policy",
    "same-origin-allow-popups"
  );

  // Prevent clickjacking attacks
  response.headers.set("X-Frame-Options", "DENY");

  // Prevent MIME type sniffing
  response.headers.set("X-Content-Type-Options", "nosniff");

  // Control referrer information
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  // Force HTTPS (only in production)
  if (IS_PRODUCTION) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload"
    );
  }

  // Permissions policy to restrict dangerous features
  const permissionsPolicy = [
    "camera=()",
    "microphone=()",
    "geolocation=()",
    "interest-cohort=()",
    "payment=(self)",
    "usb=()",
    "serial=()",
    "accelerometer=()",
    "gyroscope=()",
    "magnetometer=()",
    "fullscreen=(self)",
  ].join(", ");

  response.headers.set("Permissions-Policy", permissionsPolicy);

  // Additional security headers
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");

  // Content-Security-Policy
  // Allows scripts/styles/fonts from self and trusted CDNs used by the app.
  // Firebase, Stripe, and Google APIs are explicitly allowlisted.
  // 'unsafe-inline' is included for Next.js inline scripts (required for hydration);
  // a nonce-based approach can replace this once Next.js nonce support is stable.
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://maps.googleapis.com https://www.googletagmanager.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://api.stripe.com wss://*.firebaseio.com",
    "frame-src https://js.stripe.com https://hooks.stripe.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ].join("; ");

  response.headers.set("Content-Security-Policy", csp);
}

/**
 * Middleware configuration - applies to all routes except static files
 */
export const config = {
  matcher: [
    // Match all pathnames except for
    // - … if they start with `/_next` or `/_vercel`
    // - … the ones containing a dot (e.g. `favicon.ico`)
    "/((?!_next|_vercel|.*\\..*).*)",
  ],
};
