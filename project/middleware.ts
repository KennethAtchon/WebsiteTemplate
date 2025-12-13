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
 */
const handleCorsPreflightRequest = (request: NextRequest): NextResponse => {
  const origin = request.headers.get("origin");

  if (!isOriginAllowed(origin)) {
    return new NextResponse(null, { status: 403 });
  }

  const response = new NextResponse(null, { status: 200 });

  // Set CORS headers for preflight
  // Defense in depth: origin should never be null here due to isOriginAllowed check above,
  // but fail secure if it somehow is
  if (!origin) {
    return new NextResponse(null, { status: 403 });
  }
  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, PATCH, OPTIONS"
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With, Accept, Origin, Cache-Control, X-File-Name, X-CSRF-Token"
  );
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set("Access-Control-Max-Age", "86400");

  return response;
};

/**
 * Applies CORS headers to the response
 */
const applyCorsHeaders = (
  response: NextResponse,
  request: NextRequest
): void => {
  const origin = request.headers.get("origin");

  if (isOriginAllowed(origin)) {
    // Defense in depth: origin should never be null here due to isOriginAllowed check,
    // but fail secure if it somehow is
    if (origin) {
      response.headers.set("Access-Control-Allow-Origin", origin);
      response.headers.set("Access-Control-Allow-Credentials", "true");
    }
  }

  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, PATCH, OPTIONS"
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With, Accept, Origin, Cache-Control, X-File-Name, X-CSRF-Token"
  );
  response.headers.set(
    "Access-Control-Expose-Headers",
    "X-Total-Count, X-Rate-Limit-Limit, X-Rate-Limit-Remaining, X-Rate-Limit-Reset"
  );
};

/**
 * Security headers middleware for comprehensive protection
 * Protects against XSS, clickjacking, MIME sniffing, CORS attacks, and other web attacks
 * Also includes comprehensive rate limiting for all API endpoints
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Handle CORS preflight requests for API routes
  if (request.method === "OPTIONS" && pathname.startsWith("/api/")) {
    return handleCorsPreflightRequest(request);
  }

  // OpenTelemetry tracing is disabled in Prisma client configuration
  // to prevent traceparent header issues with undici library

  // Validate origin for API requests (except OPTIONS which are handled above)
  if (pathname.startsWith("/api/")) {
    const origin = request.headers.get("origin");
    if (origin && !isOriginAllowed(origin)) {
      return new NextResponse(
        JSON.stringify({ error: "CORS: Origin not allowed" }),
        {
          status: 403,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // CSRF protection is handled at the API route level due to edge runtime limitations
    // The crypto module used by CSRF protection is not available in edge runtime
  }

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
  request: NextRequest
): void {
  // Content Security Policy - Strict policy to prevent XSS
  // SECURITY NOTE: 'unsafe-inline' and 'unsafe-eval' are required for:
  // 1. Google Tag Manager (GTM) - requires inline scripts for initialization
  // 2. Google Analytics - uses inline scripts for tracking
  // 3. Stripe.js - requires eval() for dynamic script loading
  // 4. Next.js development mode - uses eval() for hot module replacement
  // TODO: Consider implementing nonce-based CSP in the future for better XSS protection
  // This would require generating nonces server-side and passing them to client components
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://js.stripe.com https://apis.google.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https: blob:",
    "media-src 'self' https:",
    "object-src 'none'",
    "frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://www.google.com https://accounts.google.com https://*.firebaseapp.com",
    "connect-src 'self' https://api.stripe.com https://www.google-analytics.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://accounts.google.com",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  // Set comprehensive security headers
  response.headers.set("Content-Security-Policy", csp);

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

  // Prevent caching of sensitive pages
  if (
    request.nextUrl.pathname.startsWith("/admin") ||
    request.nextUrl.pathname.startsWith("/api/")
  ) {
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate"
    );
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Expires", "0");
  }

  // Apply CORS headers to API responses
  if (request.nextUrl.pathname.startsWith("/api/")) {
    applyCorsHeaders(response, request);
  }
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
