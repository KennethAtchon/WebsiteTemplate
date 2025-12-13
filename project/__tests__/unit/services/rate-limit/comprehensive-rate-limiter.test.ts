/**
 * Unit tests for Comprehensive Rate Limiter Service
 * Tests IP detection, rate limit type determination, rate limit application, and IP blocking
 *
 * For integration tests that test rate limiting with actual API routes, see:
 * __tests__/integration/api-security.test.ts
 */

// Mock dependencies BEFORE imports to avoid ES module issues
jest.mock("@/shared/services/db/redis", () => {
  const mockRedis = {
    get: jest.fn(),
    setex: jest.fn(),
    incr: jest.fn(),
    del: jest.fn(),
    ttl: jest.fn(),
  };
  return {
    __esModule: true,
    default: jest.fn(() => mockRedis),
  };
});

jest.mock("@/shared/services/rate-limit/rate-limit-redis", () => ({
  checkRateLimit: jest.fn(),
  checkRateLimitWithDetails: jest.fn(),
}));

jest.mock("@/shared/services/session/session-manager", () => ({
  getSessionId: jest.fn(),
}));

jest.mock("@/shared/utils/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

jest.mock("@/shared/utils/system/system-logger", () => ({
  systemLogger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    security: jest.fn(),
    rateLimit: jest.fn(),
  },
}));

import { NextRequest, NextResponse } from "next/server";
import {
  checkIpBlocking,
  getSecurityIp,
  getClientIp,
  determineRateLimitType,
  applyRateLimit,
  applyUserBasedRateLimit,
  getRateLimitHeaders,
} from "@/shared/services/rate-limit/comprehensive-rate-limiter";
import { checkRateLimit } from "@/shared/services/rate-limit/rate-limit-redis";
import { getSessionId } from "@/shared/services/session/session-manager";
import { RATE_LIMIT_CONFIGS } from "@/shared/constants/rate-limit.config";

const mockCheckRateLimit = checkRateLimit as jest.MockedFunction<
  typeof checkRateLimit
>;
const mockGetSessionId = getSessionId as jest.MockedFunction<
  typeof getSessionId
>;

describe("Comprehensive Rate Limiter Service - Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCheckRateLimit.mockResolvedValue(true);
    mockGetSessionId.mockReturnValue(null);
  });

  describe("1. IP Blocking", () => {
    it("should block IPs in the blocked list", () => {
      const blockedIps = ["192.168.1.100", "10.0.0.1"];
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-forwarded-for": "192.168.1.100",
        },
      });

      const result = checkIpBlocking(request, blockedIps);
      expect(result.shouldBlock).toBe(true);
      expect(result.reason).toBe("IP_BLOCKED");
      expect(result.securityInfo.ip).toBe("192.168.1.100");
    });

    it("should not block IPs not in the blocked list", () => {
      const blockedIps = ["192.168.1.100"];
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-forwarded-for": "192.168.1.200",
        },
      });

      const result = checkIpBlocking(request, blockedIps);
      expect(result.shouldBlock).toBe(false);
      expect(result.reason).toBeUndefined();
    });

    it("should handle empty blocked IP list", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-forwarded-for": "192.168.1.100",
        },
      });

      const result = checkIpBlocking(request, []);
      expect(result.shouldBlock).toBe(false);
    });

    it("should detect IP from various header sources", () => {
      const testCases: Array<{
        headers: Record<string, string>;
        expectedIp: string;
        expectedSource: string;
      }> = [
        {
          headers: { "cf-connecting-ip": "1.2.3.4" },
          expectedIp: "1.2.3.4",
          expectedSource: "CloudFlare",
        },
        {
          headers: { "x-real-ip": "5.6.7.8" },
          expectedIp: "5.6.7.8",
          expectedSource: "Proxy-Real-IP",
        },
        {
          headers: { "x-forwarded-for": "9.10.11.12" },
          expectedIp: "9.10.11.12",
          expectedSource: "Proxy-Forwarded",
        },
      ];

      testCases.forEach(({ headers, expectedIp, expectedSource }) => {
        const request = new NextRequest("http://localhost:3000/api/test", {
          headers: headers as HeadersInit,
        });
        const result = checkIpBlocking(request, []);
        expect(result.securityInfo.ip).toBe(expectedIp);
        expect(result.securityInfo.source).toBe(expectedSource);
      });
    });
  });

  describe("2. Security IP Detection", () => {
    it("should detect IP from CloudFlare header", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "cf-connecting-ip": "1.2.3.4",
        },
      });

      const result = getSecurityIp(request);
      expect(result.ip).toBe("1.2.3.4");
      expect(result.source).toBe("CloudFlare");
    });

    it("should detect IP from x-real-ip header", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-real-ip": "5.6.7.8",
        },
      });

      const result = getSecurityIp(request);
      expect(result.ip).toBe("5.6.7.8");
      expect(result.source).toBe("Proxy-Real-IP");
    });

    it("should detect IP from x-forwarded-for header", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-forwarded-for": "9.10.11.12",
        },
      });

      const result = getSecurityIp(request);
      expect(result.ip).toBe("9.10.11.12");
      expect(result.source).toBe("Proxy-Forwarded");
    });

    it("should handle x-forwarded-for with multiple IPs", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-forwarded-for": "1.2.3.4, 5.6.7.8, 9.10.11.12",
        },
      });

      const result = getSecurityIp(request);
      expect(result.ip).toBe("1.2.3.4");
    });

    it("should detect localhost IPs", () => {
      const localhostCases = [
        { ip: "127.0.0.1", isLocalhost: true },
        { ip: "::1", isLocalhost: true },
        { ip: "localhost", isLocalhost: true },
      ];

      localhostCases.forEach(({ ip, isLocalhost }) => {
        const request = new NextRequest("http://localhost:3000/api/test", {
          headers: {
            "x-forwarded-for": ip,
          },
        });

        const result = getSecurityIp(request);
        expect(result.isLocalhost).toBe(isLocalhost);
      });
    });

    it("should fallback to unknown when no IP detected", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {},
      });

      const result = getSecurityIp(request);
      expect(result.ip).toBe("unknown");
      expect(result.source).toBe("fallback");
    });

    it("should return all IP sources for debugging", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-forwarded-for": "1.2.3.4",
          "x-real-ip": "5.6.7.8",
        },
      });

      const result = getSecurityIp(request);
      expect(result.allSources).toHaveProperty("x-forwarded-for");
      expect(result.allSources).toHaveProperty("x-real-ip");
    });
  });

  describe("3. Client IP Detection", () => {
    it("should detect localhost IPs and return localhost-dev", () => {
      const localhostCases = [
        { header: "x-forwarded-for", value: "127.0.0.1" },
        { header: "x-forwarded-for", value: "::1" },
        { header: "x-forwarded-for", value: "localhost" },
      ];

      localhostCases.forEach(({ header, value }) => {
        const request = new NextRequest("http://localhost:3000/api/test", {
          headers: {
            [header]: value,
          },
        });

        const ip = getClientIp(request);
        expect(ip).toBe("localhost-dev");
      });
    });

    it("should detect IP from x-forwarded-for header", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-forwarded-for": "192.168.1.100",
        },
      });

      const ip = getClientIp(request);
      expect(ip).toBe("192.168.1.100");
    });

    it("should detect IP from x-real-ip header", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-real-ip": "10.0.0.1",
        },
      });

      const ip = getClientIp(request);
      expect(ip).toBe("10.0.0.1");
    });

    it("should detect IP from cf-connecting-ip header", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "cf-connecting-ip": "1.2.3.4",
        },
      });

      const ip = getClientIp(request);
      expect(ip).toBe("1.2.3.4");
    });

    it("should fallback to unknown when no IP detected", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {},
      });

      const ip = getClientIp(request);
      expect(ip).toBe("unknown");
    });

    it("should handle localhost in host header", () => {
      const request = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          host: "localhost:3000",
        },
      });

      const ip = getClientIp(request);
      expect(ip).toBe("localhost-dev");
    });
  });

  describe("4. Rate Limit Type Determination", () => {
    it("should determine auth type for authentication endpoints", () => {
      const authPaths = [
        "/api/auth/login",
        "/api/auth/register",
        "/api/auth/verify",
        "/login",
        "/register",
      ];

      authPaths.forEach((path) => {
        const type = determineRateLimitType(path);
        expect(type).toBe("auth");
      });
    });

    it("should determine payment type for payment endpoints", () => {
      const paymentPaths = [
        "/api/payment/checkout",
        "/api/orders/create",
        "/checkout",
      ];

      paymentPaths.forEach((path) => {
        const type = determineRateLimitType(path);
        expect(type).toBe("payment");
      });
    });

    it("should determine upload type for upload endpoints", () => {
      const uploadPaths = ["/api/upload", "/api/upload-from-url"];

      uploadPaths.forEach((path) => {
        const type = determineRateLimitType(path);
        expect(type).toBe("upload");
      });
    });

    it("should determine admin type for admin endpoints", () => {
      const adminPaths = ["/api/admin/dashboard", "/admin/users"];

      adminPaths.forEach((path) => {
        const type = determineRateLimitType(path);
        expect(type).toBe("admin");
      });
    });

    it("should determine customer type for customer endpoints", () => {
      const customerPaths = ["/api/customer/profile", "/customer/orders"];

      customerPaths.forEach((path) => {
        const type = determineRateLimitType(path);
        expect(type).toBe("customer");
      });
    });

    it("should determine health type for health endpoints", () => {
      const healthPaths = [
        "/api/health",
        "/api/ready",
        "/api/live",
        "/api/system",
      ];

      healthPaths.forEach((path) => {
        const type = determineRateLimitType(path);
        expect(type).toBe("health");
      });
    });

    it("should determine public type for public endpoints", () => {
      const publicPaths = ["/api/public/data", "/public/info"];

      publicPaths.forEach((path) => {
        const type = determineRateLimitType(path);
        expect(type).toBe("public");
      });
    });

    it("should default to default type for unknown endpoints", () => {
      const unknownPaths = ["/api/unknown", "/random/path"];

      unknownPaths.forEach((path) => {
        const type = determineRateLimitType(path);
        expect(type).toBe("default");
      });
    });
  });

  describe("5. Apply Rate Limit", () => {
    it("should allow request when rate limit not exceeded", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const result = await applyRateLimit(request);
      expect(result).toBeNull();
      expect(mockCheckRateLimit).toHaveBeenCalled();
    });

    it("should block request when rate limit exceeded", async () => {
      mockCheckRateLimit.mockResolvedValue(false);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const result = await applyRateLimit(request);
      expect(result).toBeInstanceOf(NextResponse);
      if (result) {
        expect(result.status).toBe(429);
        const data = await result.json();
        expect(data.error).toBe("Rate limit exceeded");
      }
    });

    it("should use custom rate limit type when provided", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      await applyRateLimit(request, "auth");
      expect(mockCheckRateLimit).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          window: RATE_LIMIT_CONFIGS.auth.window,
          maxRequests: RATE_LIMIT_CONFIGS.auth.maxRequests,
          keyPrefix: RATE_LIMIT_CONFIGS.auth.keyPrefix,
        })
      );
    });

    it("should use custom config when provided", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const customConfig = {
        window: 120,
        maxRequests: 50,
        keyPrefix: "custom_limit",
      };

      await applyRateLimit(request, "default", customConfig);
      expect(mockCheckRateLimit).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining(customConfig)
      );
    });

    it("should include rate limit headers in error response", async () => {
      mockCheckRateLimit.mockResolvedValue(false);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const result = await applyRateLimit(request, "public");
      expect(result).toBeInstanceOf(NextResponse);
      if (result) {
        const headers = result.headers;
        expect(headers.get("X-RateLimit-Limit")).toBe(
          RATE_LIMIT_CONFIGS.public.maxRequests.toString()
        );
        expect(headers.get("X-RateLimit-Window")).toBe(
          RATE_LIMIT_CONFIGS.public.window.toString()
        );
        expect(headers.get("X-RateLimit-Type")).toBe("public");
        expect(headers.get("Retry-After")).toBe(
          RATE_LIMIT_CONFIGS.public.window.toString()
        );
      }
    });

    it("should use session ID when available for rate limit key", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      mockGetSessionId.mockReturnValue("test-session-123");
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      await applyRateLimit(request);
      expect(mockCheckRateLimit).toHaveBeenCalledWith(
        expect.stringContaining("session:test-session-123"),
        expect.any(Object)
      );
    });

    it("should use IP when no session ID available", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      mockGetSessionId.mockReturnValue(null);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
        headers: {
          "x-forwarded-for": "192.168.1.100",
        },
      });

      await applyRateLimit(request);
      expect(mockCheckRateLimit).toHaveBeenCalledWith(
        expect.stringContaining("ip:192.168.1.100"),
        expect.any(Object)
      );
    });

    it("should handle errors gracefully and allow request", async () => {
      mockCheckRateLimit.mockRejectedValue(new Error("Redis error"));
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const result = await applyRateLimit(request);
      expect(result).toBeNull();
    });
  });

  describe("6. User-Based Rate Limit", () => {
    it("should allow request when user rate limit not exceeded", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const result = await applyUserBasedRateLimit(request, "user-123");
      expect(result).toBeNull();
    });

    it("should block request when user rate limit exceeded", async () => {
      // First call for user limit fails, second call for IP limit passes
      mockCheckRateLimit
        .mockResolvedValueOnce(false) // User limit exceeded
        .mockResolvedValueOnce(true); // IP limit OK (but won't be called)

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const result = await applyUserBasedRateLimit(request, "user-123");
      expect(result).toBeInstanceOf(NextResponse);
      if (result) {
        expect(result.status).toBe(429);
        const data = await result.json();
        expect(data.error).toBe("User rate limit exceeded");
      }
    });

    it("should use more generous limits for authenticated users", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      await applyUserBasedRateLimit(request, "user-123", "customer");
      // Should check user limit with 1.5x maxRequests
      expect(mockCheckRateLimit).toHaveBeenCalledWith(
        "user-123",
        expect.objectContaining({
          maxRequests: Math.floor(
            RATE_LIMIT_CONFIGS.customer.maxRequests * 1.5
          ),
          keyPrefix: "user_customer_rate_limit",
        })
      );
    });

    it("should fallback to IP-based limit when user limit check fails", async () => {
      mockCheckRateLimit
        .mockRejectedValueOnce(new Error("User limit check failed"))
        .mockResolvedValueOnce(true);

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const result = await applyUserBasedRateLimit(request, "user-123");
      // Should fallback to IP-based rate limiting
      expect(result).toBeNull();
    });

    it("should not check user limit when userId not provided", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      await applyUserBasedRateLimit(request);
      // Should only check IP-based limit
      expect(mockCheckRateLimit).toHaveBeenCalledTimes(1);
    });
  });

  describe("7. Rate Limit Headers", () => {
    it("should generate rate limit headers for a type", () => {
      const headers = getRateLimitHeaders("auth");
      expect(headers["X-RateLimit-Limit"]).toBe(
        RATE_LIMIT_CONFIGS.auth.maxRequests.toString()
      );
      expect(headers["X-RateLimit-Window"]).toBe(
        RATE_LIMIT_CONFIGS.auth.window.toString()
      );
      expect(headers["X-RateLimit-Type"]).toBe("auth");
      expect(headers["X-RateLimit-TPS"]).toBe(
        RATE_LIMIT_CONFIGS.auth.tps.toFixed(2)
      );
    });

    it("should include remaining requests when provided", () => {
      const headers = getRateLimitHeaders("public", 250);
      expect(headers["X-RateLimit-Remaining"]).toBe("250");
    });

    it("should not include remaining when not provided", () => {
      const headers = getRateLimitHeaders("public");
      expect(headers["X-RateLimit-Remaining"]).toBeUndefined();
    });

    it("should generate headers for all rate limit types", () => {
      const types: Array<keyof typeof RATE_LIMIT_CONFIGS> = [
        "auth",
        "payment",
        "upload",
        "admin",
        "customer",
        "public",
        "health",
        "default",
      ];

      types.forEach((type) => {
        const headers = getRateLimitHeaders(type);
        expect(headers["X-RateLimit-Limit"]).toBe(
          RATE_LIMIT_CONFIGS[type].maxRequests.toString()
        );
        expect(headers["X-RateLimit-Window"]).toBe(
          RATE_LIMIT_CONFIGS[type].window.toString()
        );
        expect(headers["X-RateLimit-Type"]).toBe(type);
      });
    });
  });

  describe("8. Edge Cases", () => {
    it("should handle requests with no headers", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
        headers: {},
      });

      const result = await applyRateLimit(request);
      expect(result).toBeNull();
    });

    it("should handle requests with malformed headers", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
        headers: {
          "x-forwarded-for": "invalid, malformed, ip, list",
        },
      });

      const ip = getClientIp(request);
      expect(ip).toBe("invalid");
    });

    it("should handle all HTTP methods", async () => {
      mockCheckRateLimit.mockResolvedValue(true);
      const methods = ["GET", "POST", "PUT", "DELETE", "PATCH"];

      for (const method of methods) {
        const request = new NextRequest("http://localhost:3000/api/test", {
          method,
        });

        const result = await applyRateLimit(request);
        expect(result).toBeNull();
      }
    });
  });
});
