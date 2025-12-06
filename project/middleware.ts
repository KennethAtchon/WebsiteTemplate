import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import {
  getAllowedCorsOrigins,
  IS_PRODUCTION,
} from "@/shared/utils/config/envUtil";
import { locales, defaultLocale } from "@/shared/i18n/config";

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
  response.headers.set("Access-Control-Allow-Origin", origin || "*");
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
    response.headers.set("Access-Control-Allow-Origin", origin || "*");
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
  response.headers.set(
    "Access-Control-Expose-Headers",
    "X-Total-Count, X-Rate-Limit-Limit, X-Rate-Limit-Remaining, X-Rate-Limit-Reset"
  );
};

// Create next-intl middleware
const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: "never", // Don't show locale in URL - use cookie/header instead
  localeDetection: true, // Detect from Accept-Language header and cookie
});

/**
 * Security headers middleware for comprehensive protection
 * Protects against XSS, clickjacking, MIME sniffing, CORS attacks, and other web attacks
 * Also includes comprehensive rate limiting for all API endpoints
 * Integrated with next-intl for internationalization
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Handle i18n routing first (but skip API routes)
  if (!pathname.startsWith("/api/")) {
    const intlResponse = intlMiddleware(request);
    if (intlResponse) {
      // Apply security headers to intl response
      applySecurityHeaders(intlResponse, request);
      return intlResponse;
    }
  }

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
 * Middleware configuration - applies to all routes
 * Updated to work with next-intl locale routing
 */
export const config = {
  matcher: [
    // Match all pathnames except for
    // - … if they start with `/api`, `/_next` or `/_vercel`
    // - … the ones containing a dot (e.g. `favicon.ico`)
    "/((?!api|_next|_vercel|.*\\..*).*)",
  ],
};
