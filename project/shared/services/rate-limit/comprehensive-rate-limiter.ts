import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "./rate-limit-redis";
import { debugLog } from "@/shared/utils/debug";
import { systemLogger } from "@/shared/utils/system/system-logger";
import { getSessionId } from "@/shared/services/session/session-manager";

// Rate limit configurations for different endpoint types
export const RATE_LIMIT_CONFIGS = {
  // Authentication endpoints - stricter limits
  auth: {
    window: 60, // 1 minute
    maxRequests: 5,
    keyPrefix: "auth_rate_limit",
  },

  // Payment/booking endpoints - very strict limits
  payment: {
    window: 3600, // 1 hour
    maxRequests: 30,
    keyPrefix: "payment_rate_limit",
  },

  // File upload endpoints - moderate limits
  upload: {
    window: 60, // 1 minute
    maxRequests: 25,
    keyPrefix: "upload_rate_limit",
  },

  // Admin endpoints - moderate limits
  admin: {
    window: 60, // 1 minute
    maxRequests: 30,
    keyPrefix: "admin_rate_limit",
  },

  // Customer endpoints - standard limits
  customer: {
    window: 60, // 1 minute
    maxRequests: 60,
    keyPrefix: "customer_rate_limit",
  },

  // Public endpoints - more generous limits (increased for development)
  public: {
    window: 60, // 1 minute
    maxRequests: 500, // Increased from 100 to 500 for development
    keyPrefix: "public_rate_limit",
  },

  // Health/system endpoints - minimal limits for monitoring
  health: {
    window: 60, // 1 minute
    maxRequests: 200,
    keyPrefix: "health_rate_limit",
  },

  // Default fallback for unclassified endpoints
  default: {
    window: 60, // 1 minute
    maxRequests: 30,
    keyPrefix: "default_rate_limit",
  },
} as const;

export type RateLimitType = keyof typeof RATE_LIMIT_CONFIGS;

/**
 * Check if an IP should be blocked (for security middleware)
 */
export function checkIpBlocking(
  request: NextRequest,
  blockedIps: string[] = []
): {
  shouldBlock: boolean;
  reason?: string;
  securityInfo: ReturnType<typeof getSecurityIp>;
} {
  const securityInfo = getSecurityIp(request);

  // Check against blocked IP list
  if (blockedIps.includes(securityInfo.ip)) {
    systemLogger.security(
      "warn",
      "Blocked IP attempted access",
      "ip-blocking",
      {
        blockedIp: securityInfo.ip,
        source: securityInfo.source,
        pathway: new URL(request.url).pathname,
        userAgent: request.headers.get("user-agent")?.substring(0, 100),
      }
    );

    return {
      shouldBlock: true,
      reason: "IP_BLOCKED",
      securityInfo,
    };
  }

  return {
    shouldBlock: false,
    securityInfo,
  };
}

/**
 * Gets the REAL client IP address for security purposes (blocking, monitoring)
 * This returns the actual IP even for localhost (for development vs production)
 */
export function getSecurityIp(request: NextRequest): {
  ip: string;
  source: string;
  isLocalhost: boolean;
  allSources: Record<string, string | null>;
} {
  const sources = {
    "x-forwarded-for":
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
    "x-real-ip": request.headers.get("x-real-ip") || null,
    "cf-connecting-ip": request.headers.get("cf-connecting-ip") || null,
    "nextjs-ip": (request as any).ip || null,
    host: request.headers.get("host") || null,
    "connection-remote": (request as any).connection?.remoteAddress || null,
    "socket-remote": (request as any).socket?.remoteAddress || null,
  };

  // Priority order for finding real IP
  const ipCandidates = [
    { ip: sources["cf-connecting-ip"], source: "CloudFlare" },
    { ip: sources["x-real-ip"], source: "Proxy-Real-IP" },
    { ip: sources["x-forwarded-for"], source: "Proxy-Forwarded" },
    { ip: sources["nextjs-ip"], source: "NextJS-Request" },
    { ip: sources["connection-remote"], source: "Connection-Remote" },
    { ip: sources["socket-remote"], source: "Socket-Remote" },
  ];

  // Find first valid IP
  for (const candidate of ipCandidates) {
    if (candidate.ip && candidate.ip !== "unknown" && candidate.ip !== "null") {
      const isLocalhost =
        candidate.ip === "::1" ||
        candidate.ip === "127.0.0.1" ||
        candidate.ip === "localhost";

      systemLogger.info(
        "Security IP detected",
        {
          service: "rate-limiter",
          operation: "getSecurityIp",
        },
        {
          detectedIp: candidate.ip,
          source: candidate.source,
          isLocalhost,
          allSources: sources,
        }
      );

      return {
        ip: candidate.ip,
        source: candidate.source,
        isLocalhost,
        allSources: sources,
      };
    }
  }

  // Fallback
  systemLogger.warn(
    "No security IP detected, using unknown",
    {
      service: "rate-limiter",
      operation: "getSecurityIp",
    },
    { allSources: sources }
  );

  return {
    ip: "unknown",
    source: "fallback",
    isLocalhost: false,
    allSources: sources,
  };
}

/**
 * Extracts client IP address from request headers (for rate limiting)
 */
export function getClientIp(request: NextRequest): string {
  // Get the actual request IP from NextJS (might not be available in all contexts)
  const requestIp = (request as any).ip;

  // Debug: Let's see what we actually get from different sources
  const debugInfo = {
    "nextjs-ip": requestIp,
    "x-forwarded-for": request.headers.get("x-forwarded-for"),
    "x-real-ip": request.headers.get("x-real-ip"),
    "cf-connecting-ip": request.headers.get("cf-connecting-ip"),
    host: request.headers.get("host"),
    "user-agent": request.headers.get("user-agent")?.substring(0, 50),
  };

  // ALWAYS log what we're seeing for debugging
  systemLogger.info(
    "IP detection analysis",
    {
      service: "rate-limiter",
      operation: "getClientIp-debug",
    },
    debugInfo
  );

  // Check if this is localhost (IPv4 or IPv6) from ANY source
  const possibleIps = [
    requestIp,
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
    request.headers.get("x-real-ip"),
    request.headers.get("cf-connecting-ip"),
  ].filter(Boolean);

  // Check if any of these IPs are localhost
  for (const ip of possibleIps) {
    if (ip === "::1" || ip === "127.0.0.1" || ip === "localhost") {
      systemLogger.info(
        "Localhost IP detected",
        {
          service: "rate-limiter",
          operation: "getClientIp",
        },
        {
          detectedIp: "localhost-dev",
          actualIp: ip,
          method: "localhost-detection",
          allIps: possibleIps,
        }
      );
      return "localhost-dev";
    }
  }

  // First try standard proxy headers
  const forwardedFor = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  if (forwardedFor && forwardedFor !== "unknown") {
    systemLogger.info(
      "IP detected via x-forwarded-for",
      {
        service: "rate-limiter",
        operation: "getClientIp",
      },
      {
        detectedIp: forwardedFor,
        method: "x-forwarded-for",
        headers: debugInfo,
      }
    );
    return forwardedFor;
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp && realIp !== "unknown") {
    systemLogger.info(
      "IP detected via x-real-ip",
      {
        service: "rate-limiter",
        operation: "getClientIp",
      },
      {
        detectedIp: realIp,
        method: "x-real-ip",
        headers: debugInfo,
      }
    );
    return realIp;
  }

  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp && cfIp !== "unknown") {
    systemLogger.info(
      "IP detected via cf-connecting-ip",
      {
        service: "rate-limiter",
        operation: "getClientIp",
      },
      {
        detectedIp: cfIp,
        method: "cf-connecting-ip",
        headers: debugInfo,
      }
    );
    return cfIp;
  }

  // Try to get from NextJS request IP (if not already handled above)
  if (
    requestIp &&
    requestIp !== "::1" &&
    requestIp !== "127.0.0.1" &&
    requestIp !== "localhost"
  ) {
    systemLogger.info(
      "IP detected via NextJS request.ip",
      {
        service: "rate-limiter",
        operation: "getClientIp",
      },
      {
        detectedIp: requestIp,
        method: "nextjs-request-ip",
        headers: debugInfo,
      }
    );
    return requestIp;
  }

  // For localhost development, use a consistent identifier
  const host = request.headers.get("host");
  if (host?.includes("localhost") || host?.includes("127.0.0.1")) {
    systemLogger.info(
      "Localhost development IP detected",
      {
        service: "rate-limiter",
        operation: "getClientIp",
      },
      {
        detectedIp: "localhost-dev",
        method: "localhost-detection",
        host,
        headers: debugInfo,
      }
    );
    return "localhost-dev";
  }

  // Log when we can't detect the IP
  systemLogger.warn(
    "Unable to detect client IP, using unknown",
    {
      service: "rate-limiter",
      operation: "getClientIp",
    },
    {
      detectedIp: "unknown",
      method: "fallback",
      headers: debugInfo,
    }
  );

  return "unknown";
}

/**
 * Determines rate limit type based on the request path
 */
export function determineRateLimitType(pathname: string): RateLimitType {
  // Authentication endpoints
  if (
    pathname.includes("/auth/") ||
    pathname.includes("/login") ||
    pathname.includes("/register") ||
    pathname.includes("/verify")
  ) {
    return "auth";
  }

  // Payment and booking endpoints (critical business operations)
  if (
    pathname.includes("/appointments/book") ||
    pathname.includes("/orders/create") ||
    pathname.includes("/payment") ||
    pathname.includes("/checkout")
  ) {
    return "payment";
  }

  // File upload endpoints
  if (pathname.includes("/upload") || pathname.includes("/upload-from-url")) {
    return "upload";
  }

  // Admin endpoints
  if (pathname.includes("/admin/")) {
    return "admin";
  }

  // Customer endpoints
  if (pathname.includes("/customer/")) {
    return "customer";
  }

  // Health and system endpoints
  if (
    pathname.includes("/health") ||
    pathname.includes("/ready") ||
    pathname.includes("/live") ||
    pathname.includes("/system")
  ) {
    return "health";
  }

  // Public endpoints
  if (pathname.includes("/public/")) {
    return "public";
  }

  // Default for any unclassified endpoint
  return "default";
}

/**
 * Gets a unique identifier for rate limiting (user ID, session ID, or IP)
 */
function getRateLimitKey(request: NextRequest): string {
  // Try to get user ID from Authorization header (if authenticated)
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    // For now, we can use a hash of the token or extract user ID
    // This would need to be implemented with your auth system
    const token = authHeader.substring(7);
    if (token && token.length > 10) {
      // Use first 16 chars of token as user identifier (in production, decode JWT to get user ID)
      return `user:${token.substring(0, 16)}`;
    }
  }

  // Get session ID using session manager (checks headers and cookies)
  const sessionId = getSessionId(request);
  if (sessionId) {
    return `session:${sessionId}`;
  }

  // Fallback to IP-based limiting
  const ip = getClientIp(request);
  return `ip:${ip}`;
}

/**
 * Comprehensive rate limiting middleware that can be applied to any API route
 */
export async function applyRateLimit(
  request: NextRequest,
  customType?: RateLimitType,
  customConfig?: { window?: number; maxRequests?: number; keyPrefix?: string }
): Promise<NextResponse | null> {
  try {
    const rateLimitKey = getRateLimitKey(request);
    const securityIp = getSecurityIp(request);
    const pathname = new URL(request.url).pathname;

    // Determine rate limit type
    const limitType = customType || determineRateLimitType(pathname);
    const config = customConfig || RATE_LIMIT_CONFIGS[limitType];

    // Log the rate limit check with both rate limiting key AND real IP
    systemLogger.info(
      "Rate limit check initiated",
      {
        service: "rate-limiter",
        operation: "applyRateLimit",
      },
      {
        rateLimitKey,
        securityIp: securityIp.ip,
        securitySource: securityIp.source,
        isLocalhost: securityIp.isLocalhost,
        pathname,
        limitType,
        config,
        method: request.method,
      }
    );

    // Check rate limit using the user/session/IP key
    const allowed = await checkRateLimit(rateLimitKey, {
      window: config.window,
      maxRequests: config.maxRequests,
      keyPrefix: config.keyPrefix,
    });

    if (!allowed) {
      systemLogger.rateLimit("Rate limit exceeded", "applyRateLimit", {
        rateLimitKey,
        securityIp: securityIp.ip,
        securitySource: securityIp.source,
        isLocalhost: securityIp.isLocalhost,
        pathname,
        limitType,
        config,
      });

      return NextResponse.json(
        {
          error: "Rate limit exceeded",
          message: `Too many requests. Please wait before trying again.`,
          retryAfter: config.window,
        },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": (config.maxRequests ?? 30).toString(),
            "X-RateLimit-Window": (config.window ?? 60).toString(),
            "X-RateLimit-Type": limitType,
            "Retry-After": (config.window ?? 60).toString(),
          },
        }
      );
    }

    // Rate limit passed, continue with request
    return null;
  } catch (error) {
    debugLog.error(
      "Rate limit check failed",
      {
        service: "rate-limiter",
        operation: "applyRateLimit",
      },
      error
    );

    // On error, allow the request to proceed (fail open)
    return null;
  }
}

/**
 * Enhanced rate limiting that supports user-based limits for authenticated users
 */
export async function applyUserBasedRateLimit(
  request: NextRequest,
  userId?: string,
  limitType?: RateLimitType
): Promise<NextResponse | null> {
  const ip = getClientIp(request);
  const pathname = new URL(request.url).pathname;
  const rateLimitType = limitType || determineRateLimitType(pathname);
  const config = RATE_LIMIT_CONFIGS[rateLimitType];

  try {
    // For authenticated users, use both IP and user-based rate limiting
    if (userId) {
      // Check user-based rate limit (typically more generous)
      const userConfig = {
        ...config,
        keyPrefix: `user_${config.keyPrefix}`,
        maxRequests: Math.floor(config.maxRequests * 1.5), // 50% more generous for authenticated users
      };

      const userAllowed = await checkRateLimit(userId, userConfig);
      if (!userAllowed) {
        debugLog.warn(
          "User rate limit exceeded",
          {
            service: "rate-limiter",
            operation: "applyUserBasedRateLimit",
          },
          {
            userId,
            ip,
            pathname,
            limitType: rateLimitType,
          }
        );

        return NextResponse.json(
          {
            error: "User rate limit exceeded",
            message:
              "You have made too many requests. Please wait before trying again.",
            retryAfter: userConfig.window,
          },
          {
            status: 429,
            headers: {
              "X-RateLimit-Limit": (userConfig.maxRequests ?? 45).toString(),
              "X-RateLimit-Window": (userConfig.window ?? 60).toString(),
              "X-RateLimit-Type": `user_${rateLimitType}`,
              "Retry-After": (userConfig.window ?? 60).toString(),
            },
          }
        );
      }
    }

    // Always check IP-based rate limit as well
    return applyRateLimit(request, rateLimitType);
  } catch (error) {
    debugLog.error(
      "User-based rate limit check failed",
      {
        service: "rate-limiter",
        operation: "applyUserBasedRateLimit",
      },
      error
    );

    // Fallback to IP-based rate limiting
    return applyRateLimit(request, rateLimitType);
  }
}

/**
 * Rate limit headers for successful requests
 */
export function getRateLimitHeaders(
  limitType: RateLimitType,
  remaining?: number
): Record<string, string> {
  const config = RATE_LIMIT_CONFIGS[limitType];

  return {
    "X-RateLimit-Limit": (config.maxRequests ?? 30).toString(),
    "X-RateLimit-Window": (config.window ?? 60).toString(),
    "X-RateLimit-Type": limitType,
    ...(remaining !== undefined && {
      "X-RateLimit-Remaining": remaining.toString(),
    }),
  };
}
