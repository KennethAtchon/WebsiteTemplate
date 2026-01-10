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

/**
 * Security headers middleware for comprehensive protection
 * 
 * SCOPE: This middleware runs on EVERY request (pages + API), not just /api/*
 * - Page requests: /, /about, /admin, etc. (gets security headers)
 * - API requests: /api/* (gets security headers + CORS handling)
 * - Static files: Excluded (images, fonts, etc. don't go through middleware)
 * 
 * What it does:
 * - CORS: Only for /api/* routes (handles preflight, validates origins)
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
  // Content Security Policy - Minimal essential policy
  // 
  // IMPORTANT: Middleware applies to ALL requests (pages + API), not just /api/*
  // The matcher pattern "/((?!_next|_vercel|.*\\..*).*)" means:
  // - Runs on all page requests (/, /about, /admin, etc.)
  // - Runs on all API requests (/api/*)
  // - Does NOT run on static files (images, fonts, etc.)
  //
  // Essential services:
  // - Firebase: Authentication, Firestore (REQUIRED)
  // - Stripe: Payment processing (REQUIRED if using payments)
  // - Google Fonts: Font loading (REQUIRED if using Google Fonts)
  // - Next.js: May require 'unsafe-inline' for hydration (TEST if can be removed)
  //
  // Optional services (not included - add if needed):
  // - Google Analytics: Only add if MEASUREMENT_ID is set
  
  const csp = [
    "default-src 'self'",
    // Scripts: Next.js (hydration) + Firebase + Stripe
    // TODO: Test removing 'unsafe-inline' and 'unsafe-eval' - may be required for Next.js/Firebase
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://apis.google.com",
    // Styles: Next.js + Google Fonts
    // TODO: Test replacing 'unsafe-inline' with hashes for inline styles
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    // Fonts: Google Fonts (required if using Inter/Lora from next/font/google)
    "font-src 'self' https://fonts.gstatic.com",
    // Images: Self + data URIs + external (for user content, avatars, etc.)
    "img-src 'self' data: https: blob:",
    // Media: Self + external (for video/audio if used)
    "media-src 'self' https:",
    // No plugins (security best practice)
    "object-src 'none'",
    // Frames: Stripe payment forms + Firebase Auth popups + Google OAuth
    "frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://accounts.google.com https://*.firebaseapp.com",
    // Connections: Stripe API + Firebase services (Auth, Firestore, Identity)
    "connect-src 'self' https://api.stripe.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://accounts.google.com",
    // Workers: Self + blob (for service workers if used)
    "worker-src 'self' blob:",
    // Manifest: Self (for PWA manifest if used)
    "manifest-src 'self'",
    // Base URI: Self (prevent base tag injection attacks)
    "base-uri 'self'",
    // Form actions: Self (prevent form hijacking attacks)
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
