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
import { z } from "zod";
import { validateInput } from "@/shared/utils/validation/api-validation";

/**
 * Validates CORS for the request
 * NOTE: This provides per-route CORS validation (allows custom origins via options.customCorsOrigins)
 * Middleware also validates CORS, but this allows route-specific overrides
 * SECURITY: Never use wildcard (*) with credentials enabled
 */
export function validateCORS(
  request: NextRequest,
  customOrigins?: string[]
): NextResponse | null {
  const origin = request.headers.get("origin");

  if (!origin) return null; // Same-origin requests don't have origin header

  const allowedOrigins = customOrigins || getAllowedCorsOrigins();

  // SECURITY FIX (SEC-001): Explicitly validate origin, never allow wildcard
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
export async function applyRateLimiting(
  request: NextRequest,
  pathname: string,
  customRateLimitType?: string
): Promise<NextResponse | null> {
  const rateLimitType = customRateLimitType || determineRateLimitType(pathname);
  return await applyRateLimit(request, rateLimitType as RateLimitType);
}

/**
 * Validates CSRF token for authenticated endpoints
 * SECURITY FIX (SEC-007): Default to requiring CSRF for all mutation operations
 * Only skip CSRF for GET requests and explicitly whitelisted endpoints
 */
export async function validateCSRF(
  request: NextRequest,
  pathname: string
): Promise<NextResponse | null> {
  // Skip CSRF for GET requests (read-only operations)
  if (request.method === "GET") {
    return null;
  }

  // Skip CSRF for the CSRF token endpoint itself
  if (pathname.endsWith("/csrf")) {
    return null;
  }

  // SECURITY: Require CSRF for all mutation operations (POST, PUT, PATCH, DELETE)
  // Previously only checked specific endpoint prefixes, now defaults to requiring CSRF
  // for all mutations unless explicitly skipped via options.skipCSRF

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
    // checkRevoked: true — CSRF validation must also reject revoked tokens
    const decodedToken = await adminAuth.verifyIdToken(token, true);
    const firebaseUID = decodedToken.uid;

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
export async function validateAuthentication(
  request: NextRequest,
  authLevel: "user" | "admin"
): Promise<NextResponse | null> {
  try {
    if (authLevel === "admin") {
      const authResult = await requireAdmin(request);
      if (authResult instanceof NextResponse) {
        return authResult;
      }
      return null;
    } else if (authLevel === "user") {
      const authResult = await requireAuth(request);
      if (authResult instanceof NextResponse) {
        return authResult;
      }
      return null;
    }

    return null;
  } catch {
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
 * Validates request body and/or query parameters using Zod schemas
 */
export async function validateInputs(
  request: NextRequest,
  bodySchema?: z.ZodSchema<any>,
  querySchema?: z.ZodSchema<any>,
  pathname?: string
): Promise<NextResponse | null> {
  const method = request.method.toUpperCase();
  const context = pathname || request.nextUrl.pathname;

  try {
    if (bodySchema && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      let body: unknown;

      const clonedRequest = request.clone();
      const contentType = request.headers.get("content-type");

      if (contentType?.includes("application/json")) {
        try {
          body = await clonedRequest.json();
        } catch (error) {
          debugLog.debug("Failed to parse JSON body", {
            service: "api-route-protection",
            error: error,
            context,
          });
          return new NextResponse(
            JSON.stringify({
              error: "Invalid JSON in request body",
              code: "INVALID_JSON",
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" },
            }
          );
        }
      } else if (contentType?.includes("application/x-www-form-urlencoded")) {
        try {
          const formData = await clonedRequest.formData();
          body = Object.fromEntries(formData.entries());
        } catch (error) {
          debugLog.debug("Failed to parse form data", {
            service: "api-route-protection",
            error: error,
            context,
          });
          return new NextResponse(
            JSON.stringify({
              error: "Invalid form data",
              code: "INVALID_FORM_DATA",
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" },
            }
          );
        }
      } else {
        body = undefined;
      }

      if (body !== undefined) {
        const validationResult = validateInput(bodySchema, body, context);
        if (!validationResult.success) {
          debugLog.debug("Request body validation failed", {
            service: "api-route-protection",
            context,
            errors: validationResult.details,
          });
          return new NextResponse(
            JSON.stringify({
              error: "Validation failed",
              code: "VALIDATION_ERROR",
              message: validationResult.error,
              details: validationResult.details,
            }),
            {
              status: 422,
              headers: { "Content-Type": "application/json" },
            }
          );
        }
      }
    }

    if (querySchema) {
      const searchParams = request.nextUrl.searchParams;
      const query: Record<string, string | string[]> = {};

      for (const [key, value] of searchParams.entries()) {
        if (query[key]) {
          // Multiple values for same key
          const existing = query[key];
          query[key] = Array.isArray(existing)
            ? [...existing, value]
            : [existing as string, value];
        } else {
          query[key] = value;
        }
      }

      const validationResult = validateInput(querySchema, query, context);
      if (!validationResult.success) {
        debugLog.debug("Query parameters validation failed", {
          service: "api-route-protection",
          context,
          errors: validationResult.details,
        });
        return new NextResponse(
          JSON.stringify({
            error: "Invalid query parameters",
            code: "VALIDATION_ERROR",
            message: validationResult.error,
            details: validationResult.details,
          }),
          {
            status: 422,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
    }

    return null;
  } catch (error) {
    debugLog.error(
      "Input validation error",
      { service: "api-route-protection", context },
      error
    );
    return new NextResponse(
      JSON.stringify({
        error: "Input validation failed",
        code: "VALIDATION_ERROR",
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
 * NOTE: CORS headers are also set by middleware.ts, but this allows per-route custom origins
 * SECURITY: Never use wildcard (*) with credentials enabled
 */
export function addSecurityHeaders(
  response: NextResponse,
  request: NextRequest,
  pathname: string,
  rateLimitType?: string,
  customCorsOrigins?: string[]
): NextResponse {
  // Add CORS headers (allows custom origins per route via options.customCorsOrigins)
  // SECURITY FIX (SEC-001): Only set origin if explicitly allowed, never use wildcard
  const origin = request.headers.get("origin");
  if (origin) {
    // Use custom origins if provided, otherwise use default allowed origins
    const allowedOrigins = customCorsOrigins || getAllowedCorsOrigins();
    if (allowedOrigins.includes(origin)) {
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

  const limitType = rateLimitType || determineRateLimitType(pathname);
  const rateLimitHeaders = getRateLimitHeaders(limitType as RateLimitType);

  Object.entries(rateLimitHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "1; mode=block");

  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");

  return response;
}
