/**
 * Integration tests for API security requirements
 * Tests actual API routes end-to-end to verify security checklist items:
 * - Verify all API routes have authentication checks
 * - Ensure admin routes require admin role verification
 * - Test CSRF protection is working
 * - Verify rate limiting is enabled on all public endpoints
 * - Review and test API route authorization logic
 *
 * These tests use actual route handlers with mocked external services (Firebase, Redis)
 */

// Mock firebase-admin BEFORE any other imports to prevent ES module issues
jest.mock("firebase-admin/app", () => ({
  initializeApp: jest.fn(),
  getApps: jest.fn(() => []),
  cert: jest.fn(),
}));
jest.mock("firebase-admin/auth", () => ({
  getAuth: jest.fn(() => ({
    verifyIdToken: jest.fn(),
    getUser: jest.fn(),
    setCustomUserClaims: jest.fn(),
  })),
}));

import { NextRequest } from "next/server";
import { GET as AdminCustomersGET } from "@/app/api/admin/customers/route";
import {
  GET as CustomerProfileGET,
  PUT as CustomerProfilePUT,
} from "@/app/api/customer/profile/route";
import { GET as PublicSystemGET } from "@/app/api/public/system/route";
import { GET as CSRFTokenGET } from "@/app/api/csrf/route";
import { adminAuth } from "@/shared/services/firebase/admin";
import { checkRateLimit } from "@/shared/services/rate-limit/rate-limit-redis";
import {
  generateCSRFToken,
  validateCSRFToken,
} from "@/shared/services/csrf/csrf-protection";
import {
  getSessionId,
  getOrCreateSessionId,
} from "@/shared/services/session/session-manager";
import { prisma } from "@/shared/services/db/prisma";

// Mock external services
jest.mock("@/shared/services/firebase/admin");
jest.mock("@/shared/services/rate-limit/rate-limit-redis");
jest.mock("@/shared/services/session/session-manager");
jest.mock("@/shared/services/db/prisma", () => {
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
  };
  return {
    __esModule: true,
    default: mockPrisma,
    prisma: mockPrisma,
  };
});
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
    rateLimit: jest.fn(),
    security: jest.fn(),
  },
}));

const mockAdminAuth = adminAuth as jest.Mocked<typeof adminAuth>;
const mockCheckRateLimit = checkRateLimit as jest.MockedFunction<
  typeof checkRateLimit
>;
const mockGetSessionId = getSessionId as jest.MockedFunction<
  typeof getSessionId
>;
const mockGetOrCreateSessionId = getOrCreateSessionId as jest.MockedFunction<
  typeof getOrCreateSessionId
>;
const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe("API Security Integration Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default: allow rate limiting, create session
    mockCheckRateLimit.mockResolvedValue(true);
    mockGetSessionId.mockReturnValue("test-session-id");
    mockGetOrCreateSessionId.mockReturnValue("test-session-id");
  });

  describe("1. Authentication Checks on All API Routes", () => {
    it("should reject unauthenticated requests to protected customer routes", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/customer/profile",
        {
          method: "GET",
        }
      );

      const response = await CustomerProfileGET(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("Authentication required");
    });

    it("should allow authenticated requests to customer routes", async () => {
      // Mock Firebase token verification
      const mockDecodedToken = {
        uid: "test-user-uid",
        email: "test@example.com",
      };

      mockAdminAuth.verifyIdToken = jest
        .fn()
        .mockResolvedValue(mockDecodedToken as any);
      mockAdminAuth.getUser = jest.fn().mockResolvedValue({
        uid: "test-user-uid",
        displayName: "Test User",
        providerData: [{ providerId: "password" }],
      } as any);

      // Mock Prisma user - need to handle both findUnique calls:
      // 1. getOrCreateDbUser calls findUnique with firebaseUid
      // 2. getHandler calls findUnique with id
      mockPrisma.user.findUnique = jest.fn().mockImplementation((args: any) => {
        if (args?.where?.firebaseUid === "test-user-uid") {
          return Promise.resolve({
            id: "test-user-id",
            firebaseUid: "test-user-uid",
            email: "test@example.com",
            name: "Test User",
            phone: null,
            address: null,
            role: "user",
            timezone: "UTC",
            isActive: true,
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        if (args?.where?.id === "test-user-id") {
          return Promise.resolve({
            id: "test-user-id",
            firebaseUid: "test-user-uid",
            email: "test@example.com",
            name: "Test User",
            phone: null,
            address: null,
            role: "user",
            timezone: "UTC",
            isActive: true,
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        return Promise.resolve(null);
      });

      const request = new NextRequest(
        "http://localhost:3000/api/customer/profile",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid-firebase-token",
          },
        }
      );

      const response = await CustomerProfileGET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data).toBeDefined();
      expect(data.data).toHaveProperty("profile");
    });
  });

  describe("2. Admin Role Verification on Admin Routes", () => {
    it("should reject non-admin users from admin routes", async () => {
      // Mock Firebase token verification for regular user
      const mockDecodedToken = {
        uid: "test-user-uid",
        email: "test@example.com",
        role: "user", // Not admin
      };

      mockAdminAuth.verifyIdToken = jest
        .fn()
        .mockResolvedValue(mockDecodedToken as any);

      // Mock Prisma user with user role
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue({
        id: "test-user-id",
        firebaseUid: "test-user-uid",
        email: "test@example.com",
        name: "Test User",
        role: "user", // Not admin
        isActive: true,
        isDeleted: false,
        timezone: "UTC",
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const request = new NextRequest(
        "http://localhost:3000/api/admin/customers",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer user-token",
          },
        }
      );

      const response = await AdminCustomersGET(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe("Admin access required");
    });

    it("should allow admin users to access admin routes", async () => {
      // Mock Firebase token verification for admin
      const mockDecodedToken = {
        uid: "admin-uid",
        email: "admin@example.com",
        role: "admin",
      };

      mockAdminAuth.verifyIdToken = jest
        .fn()
        .mockResolvedValue(mockDecodedToken as any);
      mockAdminAuth.setCustomUserClaims = jest
        .fn()
        .mockResolvedValue(undefined);

      // Mock Prisma user with admin role - need to handle both findUnique calls
      mockPrisma.user.findUnique = jest.fn().mockImplementation((args: any) => {
        if (args?.where?.firebaseUid === "admin-uid") {
          return Promise.resolve({
            id: "admin-id",
            firebaseUid: "admin-uid",
            email: "admin@example.com",
            name: "Admin User",
            role: "admin",
            isActive: true,
            isDeleted: false,
            timezone: "UTC",
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        return Promise.resolve(null);
      });

      // Mock Prisma count for customers list
      mockPrisma.user.count = jest.fn().mockResolvedValue(0);
      mockPrisma.user.findMany = jest.fn().mockResolvedValue([]);

      const request = new NextRequest(
        "http://localhost:3000/api/admin/customers?page=1&limit=20",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer admin-token",
          },
        }
      );

      const response = await AdminCustomersGET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data).toBeDefined();
      expect(data.data).toHaveProperty("customers");
      expect(data.data).toHaveProperty("pagination");
    });
  });

  describe("3. CSRF Protection Testing", () => {
    it("should require CSRF token for POST/PUT requests to sensitive endpoints", async () => {
      // Mock authentication
      const mockDecodedToken = {
        uid: "test-user-uid",
        email: "test@example.com",
      };

      mockAdminAuth.verifyIdToken = jest
        .fn()
        .mockResolvedValue(mockDecodedToken as any);
      mockAdminAuth.getUser = jest.fn().mockResolvedValue({
        uid: "test-user-uid",
        displayName: "Test User",
        providerData: [{ providerId: "password" }],
      } as any);

      // Mock Prisma user - need to handle both findUnique calls
      mockPrisma.user.findUnique = jest.fn().mockImplementation((args: any) => {
        if (args?.where?.firebaseUid === "test-user-uid") {
          return Promise.resolve({
            id: "test-user-id",
            firebaseUid: "test-user-uid",
            email: "test@example.com",
            name: "Test User",
            phone: null,
            address: null,
            role: "user",
            timezone: "UTC",
            isActive: true,
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        if (args?.where?.id === "test-user-id") {
          return Promise.resolve({
            id: "test-user-id",
            firebaseUid: "test-user-uid",
            email: "test@example.com",
            name: "Test User",
            phone: null,
            address: null,
            role: "user",
            timezone: "UTC",
            isActive: true,
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        return Promise.resolve(null);
      });

      // Request without CSRF token
      const request = new NextRequest(
        "http://localhost:3000/api/customer/profile",
        {
          method: "PUT",
          headers: {
            Authorization: "Bearer valid-token",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name: "Updated Name" }),
        }
      );

      const response = await CustomerProfilePUT(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe("CSRF token validation failed");
      expect(data.code).toBe("CSRF_TOKEN_INVALID");
    });

    it("should allow requests with valid CSRF token", async () => {
      // Mock authentication
      const mockDecodedToken = {
        uid: "test-user-uid",
        email: "test@example.com",
      };

      mockAdminAuth.verifyIdToken = jest
        .fn()
        .mockResolvedValue(mockDecodedToken as any);
      mockAdminAuth.getUser = jest.fn().mockResolvedValue({
        uid: "test-user-uid",
        displayName: "Test User",
        providerData: [{ providerId: "password" }],
      } as any);

      // Mock Prisma user - need to handle both findUnique calls
      mockPrisma.user.findUnique = jest.fn().mockImplementation((args: any) => {
        if (args?.where?.firebaseUid === "test-user-uid") {
          return Promise.resolve({
            id: "test-user-id",
            firebaseUid: "test-user-uid",
            email: "test@example.com",
            name: "Test User",
            phone: null,
            address: null,
            role: "user",
            timezone: "UTC",
            isActive: true,
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        if (args?.where?.id === "test-user-id") {
          return Promise.resolve({
            id: "test-user-id",
            firebaseUid: "test-user-uid",
            email: "test@example.com",
            name: "Test User",
            phone: null,
            address: null,
            role: "user",
            timezone: "UTC",
            isActive: true,
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        return Promise.resolve(null);
      });
      mockPrisma.user.update = jest.fn().mockResolvedValue({
        id: "test-user-id",
        firebaseUid: "test-user-uid",
        email: "test@example.com",
        name: "Updated Name",
        role: "user",
        isActive: true,
        isDeleted: false,
        timezone: "UTC",
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      // Generate valid CSRF token
      const sessionId = "test-session-id";
      const csrfToken = generateCSRFToken(sessionId);

      const request = new NextRequest(
        "http://localhost:3000/api/customer/profile",
        {
          method: "PUT",
          headers: {
            Authorization: "Bearer valid-token",
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
            Cookie: `session-id=${sessionId}`,
          },
          body: JSON.stringify({ name: "Updated Name" }),
        }
      );

      const response = await CustomerProfilePUT(request);

      // Should pass CSRF check and proceed (may fail on validation, but not CSRF)
      expect([200, 400]).toContain(response.status);
      // If it's 400, it means CSRF passed but validation failed (which is expected)
      // If it's 200, it means everything passed
    });

    it("should skip CSRF for GET requests", async () => {
      // Mock authentication
      const mockDecodedToken = {
        uid: "test-user-uid",
        email: "test@example.com",
      };

      mockAdminAuth.verifyIdToken = jest
        .fn()
        .mockResolvedValue(mockDecodedToken as any);
      mockAdminAuth.getUser = jest.fn().mockResolvedValue({
        uid: "test-user-uid",
        displayName: "Test User",
        providerData: [{ providerId: "password" }],
      } as any);

      // Mock Prisma user - need to handle both findUnique calls
      mockPrisma.user.findUnique = jest.fn().mockImplementation((args: any) => {
        if (args?.where?.firebaseUid === "test-user-uid") {
          return Promise.resolve({
            id: "test-user-id",
            firebaseUid: "test-user-uid",
            email: "test@example.com",
            name: "Test User",
            phone: null,
            address: null,
            role: "user",
            timezone: "UTC",
            isActive: true,
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        if (args?.where?.id === "test-user-id") {
          return Promise.resolve({
            id: "test-user-id",
            firebaseUid: "test-user-uid",
            email: "test@example.com",
            name: "Test User",
            phone: null,
            address: null,
            role: "user",
            timezone: "UTC",
            isActive: true,
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        return Promise.resolve(null);
      });

      // GET request without CSRF token should work
      const request = new NextRequest(
        "http://localhost:3000/api/customer/profile",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid-token",
          },
        }
      );

      const response = await CustomerProfileGET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data).toBeDefined();
      expect(data.data).toHaveProperty("profile");
    });
  });

  describe("4. Rate Limiting on Public Endpoints", () => {
    it("should apply rate limiting to public endpoints", async () => {
      // Mock Prisma for system status check
      mockPrisma.user.count = jest.fn().mockResolvedValue(1);

      const request = new NextRequest(
        "http://localhost:3000/api/public/system",
        {
          method: "GET",
        }
      );

      await PublicSystemGET(request);

      // Verify rate limiting was checked
      expect(mockCheckRateLimit).toHaveBeenCalled();
    });

    it("should allow requests within rate limit", async () => {
      // Mock rate limit passed
      mockCheckRateLimit.mockResolvedValue(true);

      // Mock Prisma for system status check
      mockPrisma.user.count = jest.fn().mockResolvedValue(1);

      const request = new NextRequest(
        "http://localhost:3000/api/public/system",
        {
          method: "GET",
        }
      );

      const response = await PublicSystemGET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  describe("5. CSRF Token Endpoint", () => {
    it("should provide CSRF tokens for clients", async () => {
      const sessionId = "test-session-id";
      mockGetOrCreateSessionId.mockReturnValue(sessionId);

      const request = new NextRequest("http://localhost:3000/api/csrf", {
        method: "GET",
        headers: {
          Cookie: `session-id=${sessionId}`,
        },
      });

      const response = await CSRFTokenGET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty("csrfToken");
      expect(data).toHaveProperty("expires");

      // Verify token is valid
      const isValid = validateCSRFToken(data.csrfToken, sessionId);
      expect(isValid).toBe(true);
    });
  });

  describe("6. Security Headers", () => {
    it("should include security headers in API responses", async () => {
      // Mock authentication for protected route
      const mockDecodedToken = {
        uid: "test-user-uid",
        email: "test@example.com",
      };

      mockAdminAuth.verifyIdToken = jest
        .fn()
        .mockResolvedValue(mockDecodedToken as any);
      mockAdminAuth.getUser = jest.fn().mockResolvedValue({
        uid: "test-user-uid",
        displayName: "Test User",
        providerData: [{ providerId: "password" }],
      } as any);

      // Mock Prisma user - need to handle both findUnique calls
      mockPrisma.user.findUnique = jest.fn().mockImplementation((args: any) => {
        if (args?.where?.firebaseUid === "test-user-uid") {
          return Promise.resolve({
            id: "test-user-id",
            firebaseUid: "test-user-uid",
            email: "test@example.com",
            name: "Test User",
            phone: null,
            address: null,
            role: "user",
            timezone: "UTC",
            isActive: true,
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        if (args?.where?.id === "test-user-id") {
          return Promise.resolve({
            id: "test-user-id",
            firebaseUid: "test-user-uid",
            email: "test@example.com",
            name: "Test User",
            phone: null,
            address: null,
            role: "user",
            timezone: "UTC",
            isActive: true,
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        return Promise.resolve(null);
      });

      const request = new NextRequest(
        "http://localhost:3000/api/customer/profile",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid-token",
          },
        }
      );

      const response = await CustomerProfileGET(request);

      // Check for security headers
      expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(response.headers.get("X-Frame-Options")).toBe("DENY");
      expect(response.headers.get("X-XSS-Protection")).toBe("1; mode=block");
    });
  });
});
