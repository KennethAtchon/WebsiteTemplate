/**
 * Unit tests for API route protection middleware
 * Tests the middleware layer in isolation with mocked dependencies
 * 
 * For integration tests that test actual API routes, see:
 * __tests__/integration/api-security.test.ts
 */

// Mock dependencies BEFORE imports to avoid ES module issues
jest.mock("@/shared/services/firebase/admin", () => ({
  adminAuth: {
    verifyIdToken: jest.fn(),
    getUser: jest.fn(),
    setCustomUserClaims: jest.fn(),
  },
}));
jest.mock("@/features/auth/services/firebase-middleware");
jest.mock("@/shared/services/csrf/csrf-protection");
jest.mock("@/shared/services/rate-limit/comprehensive-rate-limiter");
jest.mock("@/shared/services/session/session-manager");
jest.mock("@/shared/services/db/prisma", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
  },
}));

import { NextRequest, NextResponse } from "next/server";
import { withApiProtection } from "@/shared/middleware/api-route-protection";
import { requireAuth, requireAdmin } from "@/features/auth/services/firebase-middleware";
import { requireCSRFToken, generateCSRFToken } from "@/shared/services/csrf/csrf-protection";
import { applyRateLimit } from "@/shared/services/rate-limit/comprehensive-rate-limiter";
import { getSessionId } from "@/shared/services/session/session-manager";
jest.mock("@/shared/utils/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));
jest.mock("@/shared/utils/config/envUtil", () => ({
  getAllowedCorsOrigins: jest.fn().mockReturnValue(["http://localhost:3000"]),
  shouldUseSecureCookies: jest.fn().mockReturnValue(false),
}));
jest.mock("@/shared/services/rate-limit/comprehensive-rate-limiter", () => ({
  applyRateLimit: jest.fn(),
  determineRateLimitType: jest.fn().mockReturnValue("default"),
  getRateLimitHeaders: jest.fn().mockReturnValue({
    "X-RateLimit-Limit": "30",
    "X-RateLimit-Window": "60",
  }),
  RATE_LIMIT_CONFIGS: {
    default: { window: 60, maxRequests: 30, keyPrefix: "default_rate_limit" },
  },
}));

const mockRequireAuth = requireAuth as jest.MockedFunction<typeof requireAuth>;
const mockRequireAdmin = requireAdmin as jest.MockedFunction<typeof requireAdmin>;
const mockRequireCSRFToken = requireCSRFToken as jest.MockedFunction<typeof requireCSRFToken>;
const mockApplyRateLimit = applyRateLimit as jest.MockedFunction<typeof applyRateLimit>;
const mockGetSessionId = getSessionId as jest.MockedFunction<typeof getSessionId>;

describe("API Route Protection Middleware - Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default mocks - allow requests by default
    mockApplyRateLimit.mockResolvedValue(null);
    mockGetSessionId.mockReturnValue("test-session-id");
  });

  describe("1. Authentication Checks on All API Routes", () => {
    it("should require authentication when requireAuth is set to 'user'", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // Mock authentication failure
      mockRequireAuth.mockResolvedValue(
        NextResponse.json({ error: "Authentication required" }, { status: 401 })
      );

      const protectedHandler = withApiProtection(mockHandler, {
        requireAuth: "user",
      });

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("Authentication required");
      expect(mockHandler).not.toHaveBeenCalled();
      expect(mockRequireAuth).toHaveBeenCalledWith(request);
    });

    it("should allow authenticated requests when requireAuth is set to 'user'", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // Mock successful authentication
      mockRequireAuth.mockResolvedValue({
        firebaseUser: { uid: "test-uid" } as any,
        userId: "test-uid",
        user: { id: "test-id", role: "user" } as any,
      });

      const protectedHandler = withApiProtection(mockHandler, {
        requireAuth: "user",
      });

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid-token",
        },
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockHandler).toHaveBeenCalled();
    });

    it("should not require authentication when requireAuth is false", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      const protectedHandler = withApiProtection(mockHandler, {
        requireAuth: false,
      });

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockRequireAuth).not.toHaveBeenCalled();
      expect(mockRequireAdmin).not.toHaveBeenCalled();
    });
  });

  describe("2. Admin Role Verification on Admin Routes", () => {
    it("should require admin role when requireAuth is set to 'admin'", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // Mock admin authentication failure (user is not admin)
      mockRequireAdmin.mockResolvedValue(
        NextResponse.json({ error: "Admin access required" }, { status: 403 })
      );

      const protectedHandler = withApiProtection(mockHandler, {
        requireAuth: "admin",
      });

      const request = new NextRequest("http://localhost:3000/api/admin/test", {
        method: "GET",
        headers: {
          Authorization: "Bearer user-token",
        },
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe("Admin access required");
      expect(mockHandler).not.toHaveBeenCalled();
      expect(mockRequireAdmin).toHaveBeenCalledWith(request);
    });

    it("should allow admin requests when requireAuth is set to 'admin'", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // Mock successful admin authentication
      mockRequireAdmin.mockResolvedValue({
        firebaseUser: { uid: "admin-uid" } as any,
        userId: "admin-uid",
        user: { id: "admin-id", role: "admin" } as any,
        dbUserId: "admin-id",
        staffId: "admin-id",
      });

      const protectedHandler = withApiProtection(mockHandler, {
        requireAuth: "admin",
      });

      const request = new NextRequest("http://localhost:3000/api/admin/test", {
        method: "GET",
        headers: {
          Authorization: "Bearer admin-token",
        },
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockHandler).toHaveBeenCalled();
    });

    it("should reject regular users from admin routes", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // But requireAdmin should reject
      mockRequireAdmin.mockResolvedValue(
        NextResponse.json({ error: "Admin access required" }, { status: 403 })
      );

      const protectedHandler = withApiProtection(mockHandler, {
        requireAuth: "admin",
      });

      const request = new NextRequest("http://localhost:3000/api/admin/test", {
        method: "GET",
        headers: {
          Authorization: "Bearer user-token",
        },
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe("Admin access required");
      expect(mockHandler).not.toHaveBeenCalled();
    });
  });

  describe("3. CSRF Protection Testing", () => {
    it("should require CSRF token for POST requests to sensitive endpoints", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // Mock CSRF validation failure
      mockRequireCSRFToken.mockResolvedValue(false);

      const protectedHandler = withApiProtection(mockHandler, {
        skipCSRF: false,
      });

      const request = new NextRequest("http://localhost:3000/api/customer/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "Test" }),
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe("CSRF token validation failed");
      expect(data.code).toBe("CSRF_TOKEN_INVALID");
      expect(mockHandler).not.toHaveBeenCalled();
    });

    it("should allow requests with valid CSRF token", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // Mock successful CSRF validation
      mockRequireCSRFToken.mockResolvedValue(true);

      const protectedHandler = withApiProtection(mockHandler, {
        skipCSRF: false,
      });

      const csrfToken = generateCSRFToken("test-session-id");
      const request = new NextRequest("http://localhost:3000/api/customer/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({ name: "Test" }),
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockHandler).toHaveBeenCalled();
    });

    it("should skip CSRF for GET requests", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      const protectedHandler = withApiProtection(mockHandler, {
        skipCSRF: false,
      });

      const request = new NextRequest("http://localhost:3000/api/customer/profile", {
        method: "GET",
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      // CSRF should not be checked for GET requests
      expect(mockRequireCSRFToken).not.toHaveBeenCalled();
    });

    it("should skip CSRF when skipCSRF option is true", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      const protectedHandler = withApiProtection(mockHandler, {
        skipCSRF: true,
      });

      const request = new NextRequest("http://localhost:3000/api/customer/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "Test" }),
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      // CSRF should not be checked when skipCSRF is true
      expect(mockRequireCSRFToken).not.toHaveBeenCalled();
    });
  });

  describe("4. Rate Limiting on Public Endpoints", () => {
    it("should apply rate limiting to public endpoints by default", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      const protectedHandler = withApiProtection(mockHandler, {
        skipRateLimit: false,
        rateLimitType: "public",
      });

      const request = new NextRequest("http://localhost:3000/api/public/system", {
        method: "GET",
      });

      await protectedHandler(request);

      expect(mockApplyRateLimit).toHaveBeenCalledWith(
        expect.any(NextRequest),
        "public"
      );
    });

    it("should reject requests when rate limit is exceeded", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // Mock rate limit exceeded
      mockApplyRateLimit.mockResolvedValue(
        NextResponse.json(
          { error: "Rate limit exceeded", retryAfter: 60 },
          { status: 429 }
        )
      );

      const protectedHandler = withApiProtection(mockHandler, {
        skipRateLimit: false,
        rateLimitType: "public",
      });

      const request = new NextRequest("http://localhost:3000/api/public/system", {
        method: "GET",
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(429);
      expect(data.error).toBe("Rate limit exceeded");
      expect(mockHandler).not.toHaveBeenCalled();
    });

    it("should skip rate limiting when skipRateLimit is true", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      const protectedHandler = withApiProtection(mockHandler, {
        skipRateLimit: true,
      });

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      await protectedHandler(request);

      expect(mockApplyRateLimit).not.toHaveBeenCalled();
    });
  });

  describe("5. API Route Authorization Logic", () => {
    it("should enforce authentication before authorization", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // No token provided
      mockRequireAuth.mockResolvedValue(
        NextResponse.json({ error: "Authentication required" }, { status: 401 })
      );

      const protectedHandler = withApiProtection(mockHandler, {
        requireAuth: "user",
      });

      const request = new NextRequest("http://localhost:3000/api/customer/profile", {
        method: "GET",
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("Authentication required");
      expect(mockHandler).not.toHaveBeenCalled();
    });

    it("should apply all protection layers in correct order", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // All checks should pass
      mockApplyRateLimit.mockResolvedValue(null);
      mockRequireCSRFToken.mockResolvedValue(true);
      mockRequireAuth.mockResolvedValue({
        firebaseUser: { uid: "test-uid" } as any,
        userId: "test-uid",
        user: { id: "test-id", role: "user" } as any,
      });

      const protectedHandler = withApiProtection(mockHandler, {
        requireAuth: "user",
        skipCSRF: false,
        skipRateLimit: false,
      });

      const csrfToken = generateCSRFToken("test-session-id");
      const request = new NextRequest("http://localhost:3000/api/customer/profile", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid-token",
          "X-CSRF-Token": csrfToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "Test" }),
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      // All checks passed, handler should execute
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockHandler).toHaveBeenCalled();
    });

    it("should stop at first failing protection layer", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      // Rate limit fails
      mockApplyRateLimit.mockResolvedValue(
        NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 })
      );

      const protectedHandler = withApiProtection(mockHandler, {
        requireAuth: "user",
        skipCSRF: false,
        skipRateLimit: false,
      });

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "POST",
      });

      const response = await protectedHandler(request);
      const data = await response.json();

      expect(response.status).toBe(429);
      expect(data.error).toBe("Rate limit exceeded");
      
      // Should not proceed to CSRF or auth checks
      expect(mockRequireCSRFToken).not.toHaveBeenCalled();
      expect(mockRequireAuth).not.toHaveBeenCalled();
      expect(mockHandler).not.toHaveBeenCalled();
    });
  });

  describe("6. Security Headers", () => {
    it("should add security headers to all responses", async () => {
      const mockHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      const protectedHandler = withApiProtection(mockHandler, {});

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      const response = await protectedHandler(request);

      // Check for security headers
      expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(response.headers.get("X-Frame-Options")).toBe("DENY");
      expect(response.headers.get("X-XSS-Protection")).toBe("1; mode=block");
      expect(response.headers.get("Cache-Control")).toContain("no-store");
    });
  });
});

