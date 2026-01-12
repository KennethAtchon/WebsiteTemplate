import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "./rate-limit-redis";
import { debugLog } from "@/shared/utils/debug";
import { systemLogger } from "@/shared/utils/system/system-logger";
import { adminAuth } from "@/shared/services/firebase/admin";
import {
  RATE_LIMIT_CONFIGS,
  getRateLimitConfig,
  shouldAlertOnExceed,
  type RateLimitType,
} from "@/shared/constants/rate-limit.config";

// Re-export RateLimitType for convenience
export type { RateLimitType };

// Token cache for Firebase UID extraction (prevents repeated token verification)
const tokenCache = new Map<string, { uid: string; expires: number }>();

/**
 * Extracts Firebase UID from token (with caching)
 */
async function extractUserIdFromToken(token: string): Promise<string | null> {
  try {
    // Check cache first
    const cached = tokenCache.get(token);
    if (cached && cached.expires > Date.now()) {
      return cached.uid;
    }

    // Verify and decode token
    const decodedToken = await adminAuth.verifyIdToken(token);
    const uid = decodedToken.uid;

    // Cache for token lifetime (tokens expire in ~1 hour)
    tokenCache.set(token, {
      uid,
      expires: Date.now() + 55 * 60 * 1000, // 55 minutes
    });

    return uid;
  } catch (error) {
    debugLog.error(
      "Failed to extract user ID from token",
      { service: "rate-limiter" },
      error
    );
    return null;
  }
}

/**
 * Cleanup function for token cache (prevent memory leaks)
 */
export function cleanupTokenCache(): void {
  const now = Date.now();
  for (const [token, data] of tokenCache.entries()) {
    if (data.expires <= now) {
      tokenCache.delete(token);
    }
  }
}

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
 * Gets a unique identifier for rate limiting (Firebase UID for authenticated, IP for unauthenticated)
 */
async function getRateLimitKey(request: NextRequest): Promise<string> {
  // Try to get Firebase UID from Authorization header (if authenticated)
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    if (token && token.length > 10) {
      // Extract actual Firebase UID from token
      const userId = await extractUserIdFromToken(token);
      if (userId) {
        // Use Firebase UID for authenticated users (stable across token refreshes)
        return `user:${userId}`;
      }
    }
  }

  // Unauthenticated: use IP-based rate limiting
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
    // Get rate limit key (now async)
    const rateLimitKey = await getRateLimitKey(request);
    const securityIp = getSecurityIp(request);
    const pathname = new URL(request.url).pathname;

    // Determine rate limit type
    const limitType = customType || determineRateLimitType(pathname);
    const baseConfig = getRateLimitConfig(limitType);
    const config = customConfig || {
      window: baseConfig.window,
      maxRequests: baseConfig.maxRequests,
      keyPrefix: baseConfig.keyPrefix,
    };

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
      const baseConfig = getRateLimitConfig(limitType);
      const shouldAlert = shouldAlertOnExceed(limitType);

      // Log rate limit violation
      const logData = {
        rateLimitKey,
        securityIp: securityIp.ip,
        securitySource: securityIp.source,
        isLocalhost: securityIp.isLocalhost,
        pathname,
        limitType,
        config: {
          window: config.window,
          maxRequests: config.maxRequests,
          tps: baseConfig.tps,
        },
        description: baseConfig.description,
      };

      if (shouldAlert) {
        // Use error level for alertable rate limits
        systemLogger.rateLimit(
          "Rate limit exceeded (ALERT)",
          "applyRateLimit",
          logData
        );
      } else {
        // Use warn level for non-alertable rate limits
        systemLogger.rateLimit(
          "Rate limit exceeded",
          "applyRateLimit",
          logData
        );
      }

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

    // SECURITY FIX (SEC-003): Fail secure - block requests when rate limiting is unavailable
    // This prevents DoS attacks during Redis outages
    return NextResponse.json(
      {
        error: "Rate limit service unavailable",
        message: "Service temporarily unavailable. Please try again later.",
      },
      {
        status: 503, // Service Unavailable
        headers: {
          "Retry-After": "60", // Suggest retry after 60 seconds
        },
      }
    );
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
    // Extract user ID from token if not provided
    if (!userId) {
      const authHeader = request.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        const token = authHeader.substring(7);
        userId = (await extractUserIdFromToken(token)) || undefined;
      }
    }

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
  const config = getRateLimitConfig(limitType);

  return {
    "X-RateLimit-Limit": config.maxRequests.toString(),
    "X-RateLimit-Window": config.window.toString(),
    "X-RateLimit-Type": limitType,
    "X-RateLimit-TPS": config.tps.toFixed(2),
    ...(remaining !== undefined && {
      "X-RateLimit-Remaining": remaining.toString(),
    }),
  };
}
