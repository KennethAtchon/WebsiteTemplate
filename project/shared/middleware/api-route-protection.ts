import { NextRequest, NextResponse } from "next/server";
import { type RateLimitType } from "@/shared/services/rate-limit/comprehensive-rate-limiter";
import { debugLog } from "@/shared/utils/debug";
import { z } from "zod";
import {
  recordHttpRequest,
  isMetricsEnabled,
} from "@/shared/services/observability/metrics";
import {
  validateCORS,
  applyRateLimiting,
  validateCSRF,
  validateAuthentication,
  validateInputs,
  addSecurityHeaders,
} from "@/shared/middleware/helper";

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
  /** Zod schema for validating request body (POST/PUT/PATCH/DELETE) */
  bodySchema?: z.ZodSchema<any>;
  /** Zod schema for validating query parameters (GET requests) */
  querySchema?: z.ZodSchema<any>;
}

export interface RouteHandler {
  (request: NextRequest, context?: any): Promise<NextResponse> | NextResponse;
}

/**
 * Higher-order function that wraps API routes with comprehensive protection
 * including rate limiting, CSRF protection, CORS, and authentication checks
 * Arguments: handler - Next Request handler function, example: async function getHandler(request: NextRequest), options - User defined options
 * Returns: A function, protectedHandler
 */
export function withApiProtection(
  handler: RouteHandler,
  options: ProtectionOptions = {}
) {
  const protectedHandler = async (
    request: NextRequest,
    context?: any
  ): Promise<NextResponse> => {
    const pathname = request.nextUrl.pathname;
    const method = request.method;
    const startTime = isMetricsEnabled() ? Date.now() : 0;

    debugLog.debug(
      "API route protection",
      {
        service: "api-route-protection",
        operation: "protection-start",
      },
      {
        pathname,
        options,
        request,
        context,
        handlerName: handler.name,
      }
    );

    try {
      const corsResponse = validateCORS(request, options.customCorsOrigins);
      if (corsResponse) return corsResponse;

      if (!options.skipRateLimit) {
        const rateLimitResponse = await applyRateLimiting(
          request,
          pathname,
          options.rateLimitType
        );
        if (rateLimitResponse) return rateLimitResponse;
      }

      if (!options.skipCSRF) {
        const csrfResponse = await validateCSRF(request, pathname);
        if (csrfResponse) return csrfResponse;
      }

      if (options.requireAuth) {
        const authResponse = await validateAuthentication(
          request,
          options.requireAuth
        );
        if (authResponse) return authResponse;
      }

      if (options.bodySchema || options.querySchema) {
        const validationResponse = await validateInputs(
          request,
          options.bodySchema,
          options.querySchema,
          pathname
        );
        if (validationResponse) return validationResponse;
      }

      const response = await handler(request, context);

      if (isMetricsEnabled() && startTime > 0) {
        const durationMs = Date.now() - startTime;
        const status = response.status;
        recordHttpRequest(method, pathname, status, durationMs);
      }

      // This is whats actually returned to the client
      return addSecurityHeaders(
        response,
        request,
        pathname,
        options.rateLimitType,
        options.customCorsOrigins
      );
    } catch (error) {
      if (isMetricsEnabled() && startTime > 0) {
        const durationMs = Date.now() - startTime;
        recordHttpRequest(method, pathname, 500, durationMs);
      }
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

  return protectedHandler;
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
