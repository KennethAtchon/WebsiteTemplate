import { NextRequest, NextResponse } from "next/server";
import {
  applyRateLimit,
  determineRateLimitType,
  getRateLimitHeaders,
  type RateLimitType,
} from "@/shared/services/rate-limit/comprehensive-rate-limiter";
import { requireCSRFToken } from "@/shared/services/csrf/csrf-protection";
import {
  requireAuth,
  requireAdmin,
} from "@/features/auth/services/firebase-middleware";
import { adminAuth } from "@/shared/services/firebase/admin";
import { debugLog } from "@/shared/utils/debug";
import { getAllowedCorsOrigins } from "@/shared/utils/config/envUtil";

export interface ProtectionOptions {
  /** Skip rate limiting for this route */
  skipRateLimit?: boolean;
  /** Skip CSRF protection for this route */
  skipCSRF?: boolean;
  /** Custom rate limit type override */
  rateLimitType?: RateLimitType;
  /** Require authentication for this route - 'user' for any authenticated user, 'admin' for admin only */
  requireAuth?: "user" | "admin" | false;
  /** Custom CORS origins for this route */
  customCorsOrigins?: string[];
}

export interface RouteHandler {
  (request: NextRequest, context?: any): Promise<NextResponse> | NextResponse;
}

/**
 * Higher-order function that wraps API routes with comprehensive protection
 * including rate limiting, CSRF protection, CORS, and authentication checks
 */
export function withApiProtection(
  handler: RouteHandler,
  options: ProtectionOptions = {}
) {
  return async function protectedHandler(
    request: NextRequest,
    context?: any
  ): Promise<NextResponse> {
    const pathname = request.nextUrl.pathname;

    try {
      // 1. CORS Validation
      const corsResponse = validateCORS(request, options.customCorsOrigins);
      if (corsResponse) return corsResponse;

      // 2. Rate Limiting
      if (!options.skipRateLimit) {
        const rateLimitResponse = await applyRateLimiting(
          request,
          pathname,
          options.rateLimitType
        );
        if (rateLimitResponse) return rateLimitResponse;
      }

      // 3. CSRF Protection for sensitive endpoints
      if (!options.skipCSRF) {
        const csrfResponse = await validateCSRF(request, pathname);
        if (csrfResponse) return csrfResponse;
      }
      // 4. Authentication check (if required)
      if (options.requireAuth) {
        const authResponse = await validateAuthentication(
          request,
          options.requireAuth
        );
        if (authResponse) return authResponse;
      }

      // 5. Execute the actual route handler
      const response = await handler(request, context);

      // 6. Add security headers and rate limit info to response
      return addSecurityHeaders(
        response,
        request,
        pathname,
        options.rateLimitType
      );
    } catch (error) {
      debugLog.error(
        "API route protection error",
        { service: "api-route-protection" },
        error
      );
      return new NextResponse(
        JSON.stringify({
          error: "Internal server error",
          code: "PROTECTION_ERROR",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
  };
}

/**
 * Validates CORS for the request
 */
function validateCORS(
  request: NextRequest,
  customOrigins?: string[]
): NextResponse | null {
  const origin = request.headers.get("origin");

  if (!origin) return null; // Same-origin requests don't have origin header

  const allowedOrigins = customOrigins || getAllowedOrigins();

  if (!allowedOrigins.includes(origin)) {
    return new NextResponse(
      JSON.stringify({ error: "CORS: Origin not allowed" }),
      {
        status: 403,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  return null;
}

/**
 * Applies rate limiting to the request
 */
async function applyRateLimiting(
  request: NextRequest,
  pathname: string,
  customRateLimitType?: string
): Promise<NextResponse | null> {
  // Skip rate limiting for health check endpoints
  if (
    pathname === "/api/health" ||
    pathname === "/api/live" ||
    pathname === "/api/ready"
  ) {
    return await applyRateLimit(request, "health");
  }

  const rateLimitType = customRateLimitType || determineRateLimitType(pathname);
  return await applyRateLimit(request, rateLimitType as RateLimitType);
}

/**
 * Validates CSRF token for authenticated endpoints
 */
async function validateCSRF(
  request: NextRequest,
  pathname: string
): Promise<NextResponse | null> {
  const sensitiveEndpoints = [
    "/api/admin/",
    "/api/customer/",
    "/api/users/",
    "/api/payments/",
  ];
  
  const isSensitiveEndpoint = sensitiveEndpoints.some((endpoint) =>
    pathname.startsWith(endpoint)
  );
  
  // Skip CSRF for GET requests, non-sensitive endpoints, and CSRF endpoint
  if (
    request.method === "GET" ||
    !isSensitiveEndpoint ||
    pathname.endsWith("/csrf")
  ) {
    return null;
  }
  
  // Extract Firebase UID from Authorization header
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new NextResponse(
      JSON.stringify({
        error: "Authentication required for CSRF validation",
        code: "AUTH_REQUIRED",
      }),
      {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
  
  try {
    const token = authHeader.substring(7);
    const decodedToken = await adminAuth.verifyIdToken(token);
    const firebaseUID = decodedToken.uid;
    
    // Validate CSRF token against Firebase UID
    const isValidCSRF = await requireCSRFToken(request, firebaseUID);
    if (!isValidCSRF) {
      return new NextResponse(
        JSON.stringify({
          error: "CSRF token validation failed",
          code: "CSRF_TOKEN_INVALID",
        }),
        {
          status: 403,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
    
    return null;
  } catch (error) {
    debugLog.error(
      "CSRF validation error",
      { service: "api-route-protection" },
      error
    );
    return new NextResponse(
      JSON.stringify({
        error: "Invalid authentication token",
        code: "INVALID_TOKEN",
      }),
      {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

/**
 * Validates authentication for protected routes using Firebase middleware
 */
async function validateAuthentication(
  request: NextRequest,
  authLevel: "user" | "admin"
): Promise<NextResponse | null> {
  try {
    if (authLevel === "admin") {
      // Use requireAdmin for admin-only routes
      const authResult = await requireAdmin(request);
      if (authResult instanceof NextResponse) {
        return authResult; // This is already a proper error response
      }
      // Success - authResult contains admin user data
      return null;
    } else if (authLevel === "user") {
      // Use requireAuth for general authenticated routes
      const authResult = await requireAuth(request);
      if (authResult instanceof NextResponse) {
        return authResult; // This is already a proper error response
      }
      // Success - authResult contains user data
      return null;
    }

    return null;
  } catch {
    // Firebase middleware functions handle their own errors, but just in case
    return new NextResponse(
      JSON.stringify({
        error: "Authentication validation failed",
        code: "AUTH_VALIDATION_ERROR",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

/**
 * Adds security headers and rate limit information to the response
 */
function addSecurityHeaders(
  response: NextResponse,
  request: NextRequest,
  pathname: string,
  rateLimitType?: string
): NextResponse {
  // Add CORS headers
  const origin = request.headers.get("origin");
  if (origin && getAllowedOrigins().includes(origin)) {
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
  response.headers.set(
    "Access-Control-Expose-Headers",
    "X-Total-Count, X-Rate-Limit-Limit, X-Rate-Limit-Remaining, X-Rate-Limit-Reset"
  );

  // Add rate limit headers
  const limitType = rateLimitType || determineRateLimitType(pathname);
  const rateLimitHeaders = getRateLimitHeaders(limitType as RateLimitType);

  Object.entries(rateLimitHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  // Add basic security headers
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "1; mode=block");

  // Prevent caching of API responses
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");

  return response;
}

/**
 * Gets allowed CORS origins based on environment
 */
function getAllowedOrigins(): string[] {
  return getAllowedCorsOrigins();
}

/**
 * Convenience wrapper for GET routes that typically don't need CSRF protection
 */
export function withGetProtection(
  handler: RouteHandler,
  options: Omit<ProtectionOptions, "skipCSRF"> = {}
) {
  return withApiProtection(handler, { ...options, skipCSRF: true });
}

/**
 * Convenience wrapper for POST/PUT/DELETE routes that need full protection
 */
export function withMutationProtection(
  handler: RouteHandler,
  options: ProtectionOptions = {}
) {
  return withApiProtection(handler, options);
}

/**
 * Convenience wrapper for admin routes with stricter protection
 */
export function withAdminProtection(
  handler: RouteHandler,
  options: ProtectionOptions = {}
) {
  return withApiProtection(handler, {
    ...options,
    requireAuth: "admin", // Use admin-level authentication
    rateLimitType: "admin",
  });
}

/**
 * Convenience wrapper for user-authenticated routes
 */
export function withUserProtection(
  handler: RouteHandler,
  options: ProtectionOptions = {}
) {
  return withApiProtection(handler, {
    ...options,
    requireAuth: "user", // Require user-level authentication
    rateLimitType: options.rateLimitType || "customer",
  });
}

/**
 * Convenience wrapper for public routes with basic protection
 */
export function withPublicProtection(
  handler: RouteHandler,
  options: ProtectionOptions = {}
) {
  return withApiProtection(handler, {
    ...options,
    skipCSRF: true,
    rateLimitType: "public",
  });
}
