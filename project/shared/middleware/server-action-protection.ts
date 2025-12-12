/**
 * Server Action Protection Middleware
 *
 * Provides comprehensive protection for Server Actions including:
 * - Rate limiting
 * - CSRF protection (optional, Next.js has built-in CSRF for Server Actions)
 * - Authentication checks (optional, actions can handle their own auth)
 * - Error handling in Server Action format
 *
 * This wrapper adapts the API route protection logic for Server Actions,
 * which don't have access to NextRequest but can use headers() and cookies()
 * from next/headers.
 */

"use server";

import { headers, cookies } from "next/headers";
import { checkRateLimit } from "@/shared/services/rate-limit/rate-limit-redis";
import { validateCSRFToken } from "@/shared/services/csrf/csrf-protection";
import { getRateLimitConfig, type RateLimitType } from "@/shared/constants/rate-limit.config";
import { debugLog } from "@/shared/utils/debug";
import { getAllowedCorsOrigins } from "@/shared/utils/config/envUtil";

export interface ServerActionProtectionOptions {
  /** Skip rate limiting for this action */
  skipRateLimit?: boolean;
  /** Skip CSRF protection for this action (Next.js has built-in CSRF, but we can add token validation) */
  skipCSRF?: boolean;
  /** Custom rate limit type override */
  rateLimitType?: RateLimitType;
  /** Require authentication - 'user' for any authenticated user, 'admin' for admin only */
  requireAuth?: "user" | "admin" | false;
  /** Action name for logging and rate limiting key */
  actionName?: string;
}

export interface ServerActionResult<T = unknown> {
  success: boolean;
  error?: string;
  code?: string;
  data?: T;
}

/**
 * Extracts client IP from headers (Server Action context)
 */
async function getClientIpFromHeaders(): Promise<string> {
  const headersList = await headers();
  
  // Check proxy headers in priority order
  const forwardedFor = headersList.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwardedFor && forwardedFor !== "unknown") {
    return forwardedFor;
  }

  const realIp = headersList.get("x-real-ip");
  if (realIp && realIp !== "unknown") {
    return realIp;
  }

  const cfIp = headersList.get("cf-connecting-ip");
  if (cfIp && cfIp !== "unknown") {
    return cfIp;
  }

  // Check for localhost
  const host = headersList.get("host");
  if (host?.includes("localhost") || host?.includes("127.0.0.1")) {
    return "localhost-dev";
  }

  return "unknown";
}

/**
 * Gets session ID from cookies or headers
 */
async function getSessionIdFromHeaders(): Promise<string | null> {
  const headersList = await headers();
  const cookiesList = await cookies();

  // Check header first
  const headerSessionId = headersList.get("X-Session-ID");
  if (headerSessionId) {
    return headerSessionId;
  }

  // Fallback to cookie
  const cookieSessionId = cookiesList.get("session-id")?.value;
  if (cookieSessionId) {
    return cookieSessionId;
  }

  return null;
}

/**
 * Extracts CSRF token from headers
 */
async function getCSRFTokenFromHeaders(): Promise<string | null> {
  const headersList = await headers();
  const token = headersList.get("X-CSRF-Token");
  return token?.trim() || null;
}

/**
 * Validates CORS origin (for Server Actions called from external sources)
 */
async function validateCORSOrigin(): Promise<boolean> {
  const headersList = await headers();
  const origin = headersList.get("origin");

  if (!origin) {
    return true; // Same-origin requests don't have origin header
  }

  const allowedOrigins = getAllowedCorsOrigins();
  return allowedOrigins.includes(origin);
}

/**
 * Applies rate limiting to Server Action
 */
async function applyServerActionRateLimit(
  ip: string,
  rateLimitType: RateLimitType,
  actionName?: string
): Promise<{ allowed: boolean; error?: string }> {
  try {
    const config = getRateLimitConfig(rateLimitType);
    const keyPrefix = actionName 
      ? `${config.keyPrefix}:${actionName}` 
      : config.keyPrefix;
    
    const allowed = await checkRateLimit(ip, {
      window: config.window,
      maxRequests: config.maxRequests,
      keyPrefix,
    });

    if (!allowed) {
      debugLog.warn(
        "Server Action rate limit exceeded",
        {
          service: "server-action-protection",
          operation: "rate-limit",
        },
        {
          ip,
          rateLimitType,
          actionName,
          config: {
            window: config.window,
            maxRequests: config.maxRequests,
          },
        }
      );

      return {
        allowed: false,
        error: `Rate limit exceeded. Please try again later.`,
      };
    }

    return { allowed: true };
  } catch (error) {
    debugLog.error(
      "Rate limit check failed in Server Action",
      {
        service: "server-action-protection",
        operation: "rate-limit",
      },
      error
    );
    // Allow on error to prevent blocking legitimate requests
    return { allowed: true };
  }
}

/**
 * Validates CSRF token for Server Action
 */
async function validateServerActionCSRF(
  sessionId?: string | null
): Promise<{ valid: boolean; error?: string }> {
  try {
    const token = await getCSRFTokenFromHeaders();
    
    if (!token) {
      // Next.js Server Actions have built-in CSRF protection via origin checking
      // If no token is provided, we can still allow (Next.js handles it)
      // Or we can require it for additional security
      // For now, we'll allow if no token (relying on Next.js protection)
      return { valid: true };
    }

    const isValid = validateCSRFToken(token, sessionId || undefined);
    
    if (!isValid) {
      debugLog.warn(
        "CSRF token validation failed in Server Action",
        {
          service: "server-action-protection",
          operation: "csrf-validation",
        },
        {
          hasToken: !!token,
          hasSessionId: !!sessionId,
        }
      );

      return {
        valid: false,
        error: "CSRF token validation failed",
      };
    }

    return { valid: true };
  } catch (error) {
    debugLog.error(
      "CSRF validation error in Server Action",
      {
        service: "server-action-protection",
        operation: "csrf-validation",
      },
      error
    );
    // Fail closed for CSRF errors
    return {
      valid: false,
      error: "CSRF validation error",
    };
  }
}

/**
 * Higher-order function that wraps Server Actions with comprehensive protection
 */
export function withServerActionProtection<T extends any[], R extends ServerActionResult>(
  action: (...args: T) => Promise<R>,
  options: ServerActionProtectionOptions = {}
) {
  return async function protectedAction(...args: T): Promise<R> {
    const actionName = options.actionName || action.name || "unknown";
    
    try {
      // 1. CORS Validation (if needed for external calls)
      const corsValid = await validateCORSOrigin();
      if (!corsValid) {
        return {
          success: false,
          error: "CORS: Origin not allowed",
          code: "CORS_ERROR",
        } as R;
      }

      // 2. Rate Limiting
      if (!options.skipRateLimit) {
        const ip = await getClientIpFromHeaders();
        const rateLimitType = options.rateLimitType || "default";
        
        const rateLimitResult = await applyServerActionRateLimit(
          ip,
          rateLimitType,
          actionName
        );

        if (!rateLimitResult.allowed) {
          return {
            success: false,
            error: rateLimitResult.error || "Rate limit exceeded",
            code: "RATE_LIMIT_EXCEEDED",
          } as R;
        }
      }

      // 3. CSRF Protection (optional, Next.js has built-in CSRF)
      if (!options.skipCSRF) {
        const sessionId = await getSessionIdFromHeaders();
        const csrfResult = await validateServerActionCSRF(sessionId);

        if (!csrfResult.valid) {
          return {
            success: false,
            error: csrfResult.error || "CSRF token validation failed",
            code: "CSRF_TOKEN_INVALID",
          } as R;
        }
      }

      // 4. Authentication check (if required)
      // Note: Most Server Actions handle auth themselves via requireServerAuth()
      // This is optional and can be used for additional validation
      if (options.requireAuth) {
        // Import auth functions dynamically to avoid circular dependencies
        const { requireServerAuth, requireServerAdmin } = await import(
          "@/shared/services/auth/server-auth"
        );

        try {
          if (options.requireAuth === "admin") {
            await requireServerAdmin();
          } else {
            await requireServerAuth();
          }
        } catch (error) {
          // requireServerAuth/requireServerAdmin redirect on failure
          // If we get here, it means auth failed
          return {
            success: false,
            error: "Authentication required",
            code: "AUTH_REQUIRED",
          } as R;
        }
      }

      // 5. Execute the actual Server Action
      return await action(...args);
    } catch (error: unknown) {
      debugLog.error(
        "Server Action protection error",
        {
          service: "server-action-protection",
          operation: actionName,
        },
        error
      );

      // If it's already a ServerActionResult, return it
      if (
        error &&
        typeof error === "object" &&
        "success" in error &&
        typeof (error as any).success === "boolean"
      ) {
        return error as R;
      }

      // Otherwise, wrap in error format
      return {
        success: false,
        error: "An error occurred processing your request",
        code: "PROTECTION_ERROR",
      } as R;
    }
  };
}

/**
 * Convenience wrapper for admin Server Actions
 */
export function withAdminActionProtection<T extends any[], R extends ServerActionResult>(
  action: (...args: T) => Promise<R>,
  options: Omit<ServerActionProtectionOptions, "requireAuth" | "rateLimitType"> = {}
) {
  return withServerActionProtection(action, {
    ...options,
    requireAuth: "admin",
    rateLimitType: "admin",
  });
}

/**
 * Convenience wrapper for user-authenticated Server Actions
 */
export function withUserActionProtection<T extends any[], R extends ServerActionResult>(
  action: (...args: T) => Promise<R>,
  options: Omit<ServerActionProtectionOptions, "requireAuth"> = {}
) {
  return withServerActionProtection(action, {
    ...options,
    requireAuth: "user",
    rateLimitType: options.rateLimitType || "customer",
  });
}

/**
 * Convenience wrapper for public Server Actions (contact forms, etc.)
 */
export function withPublicActionProtection<T extends any[], R extends ServerActionResult>(
  action: (...args: T) => Promise<R>,
  options: Omit<ServerActionProtectionOptions, "skipCSRF" | "rateLimitType"> = {}
) {
  return withServerActionProtection(action, {
    ...options,
    skipCSRF: true, // Public actions might not have CSRF tokens
    rateLimitType: options.rateLimitType || "public",
  });
}

/**
 * Convenience wrapper for contact form Server Actions
 */
export function withContactActionProtection<T extends any[], R extends ServerActionResult>(
  action: (...args: T) => Promise<R>,
  options: Omit<ServerActionProtectionOptions, "rateLimitType"> = {}
) {
  return withServerActionProtection(action, {
    ...options,
    skipCSRF: true, // Contact forms might not have CSRF tokens
    rateLimitType: "contact",
  });
}

