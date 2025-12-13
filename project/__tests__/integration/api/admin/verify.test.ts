/**
 * Integration tests for Admin Verify API
 * Tests /api/admin/verify endpoint
 */

// Mock dependencies BEFORE imports
jest.mock("@/features/auth/services/firebase-middleware", () => ({
  requireAdmin: jest.fn(),
}));

jest.mock("@/shared/services/firebase/admin", () => ({
  adminAuth: {
    verifyIdToken: jest.fn(),
    setCustomUserClaims: jest.fn(),
  },
}));

jest.mock("@/shared/services/db/prisma", () => ({
  prisma: {
    user: {
      upsert: jest.fn(),
    },
  },
}));

jest.mock("@/shared/middleware/api-route-protection", () => ({
  withUserProtection: jest.fn((handler) => handler),
  withAdminProtection: jest.fn((handler) => handler),
}));

jest.mock("@/shared/utils/debug/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

jest.mock("@/shared/utils/config/envUtil", () => ({
  ADMIN_SPECIAL_CODE_HASH: "test-admin-code",
}));

import { NextRequest } from "next/server";
import { POST, GET } from "@/app/api/admin/verify/route";
import { requireAdmin } from "@/features/auth/services/firebase-middleware";
import { adminAuth } from "@/shared/services/firebase/admin";
import { prisma } from "@/shared/services/db/prisma";
import { ADMIN_SPECIAL_CODE_HASH } from "@/shared/utils/config/envUtil";

const mockRequireAdmin = requireAdmin as jest.MockedFunction<
  typeof requireAdmin
>;
const mockAdminAuth = adminAuth as any;
const mockPrisma = prisma as any;

describe("Admin Verify API - Integration Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /api/admin/verify", () => {
    it("should grant admin role with valid code and token", async () => {
      const mockDecodedToken = {
        uid: "firebase-uid-123",
        email: "admin@example.com",
        name: "Admin User",
      };

      mockAdminAuth.verifyIdToken.mockResolvedValue(mockDecodedToken);
      mockAdminAuth.setCustomUserClaims.mockResolvedValue(undefined);
      mockPrisma.user.upsert.mockResolvedValue({
        id: "user-123",
        role: "admin",
      });

      const request = new NextRequest("http://localhost/api/admin/verify", {
        method: "POST",
        headers: {
          authorization: "Bearer valid-token",
        },
        body: JSON.stringify({
          adminCode: ADMIN_SPECIAL_CODE_HASH,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toBe("Admin role granted successfully");
      expect(mockAdminAuth.setCustomUserClaims).toHaveBeenCalledWith(
        mockDecodedToken.uid,
        { role: "admin" }
      );
      expect(mockPrisma.user.upsert).toHaveBeenCalled();
    });

    it("should reject request without admin code", async () => {
      const request = new NextRequest("http://localhost/api/admin/verify", {
        method: "POST",
        headers: {
          authorization: "Bearer valid-token",
        },
        body: JSON.stringify({}),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Admin code is required");
    });

    it("should reject request without authorization token", async () => {
      const request = new NextRequest("http://localhost/api/admin/verify", {
        method: "POST",
        body: JSON.stringify({
          adminCode: ADMIN_SPECIAL_CODE_HASH,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("Authorization token required");
    });

    it("should reject invalid admin code", async () => {
      const mockDecodedToken = {
        uid: "firebase-uid-123",
        email: "user@example.com",
      };

      mockAdminAuth.verifyIdToken.mockResolvedValue(mockDecodedToken);

      const request = new NextRequest("http://localhost/api/admin/verify", {
        method: "POST",
        headers: {
          authorization: "Bearer valid-token",
        },
        body: JSON.stringify({
          adminCode: "wrong-code",
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe("Invalid admin code");
      expect(mockAdminAuth.setCustomUserClaims).not.toHaveBeenCalled();
    });

    it("should reject invalid Firebase token", async () => {
      mockAdminAuth.verifyIdToken.mockRejectedValue(new Error("Invalid token"));

      const request = new NextRequest("http://localhost/api/admin/verify", {
        method: "POST",
        headers: {
          authorization: "Bearer invalid-token",
        },
        body: JSON.stringify({
          adminCode: ADMIN_SPECIAL_CODE_HASH,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("Invalid authentication token");
    });

    it("should handle database errors gracefully", async () => {
      const mockDecodedToken = {
        uid: "firebase-uid-123",
        email: "admin@example.com",
        name: "Admin User",
      };

      mockAdminAuth.verifyIdToken.mockResolvedValue(mockDecodedToken);
      mockAdminAuth.setCustomUserClaims.mockResolvedValue(undefined);
      mockPrisma.user.upsert.mockRejectedValue(new Error("Database error"));

      const request = new NextRequest("http://localhost/api/admin/verify", {
        method: "POST",
        headers: {
          authorization: "Bearer valid-token",
        },
        body: JSON.stringify({
          adminCode: ADMIN_SPECIAL_CODE_HASH,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("Failed to set admin role");
    });
  });

  describe("GET /api/admin/verify", () => {
    it("should return admin status for authenticated admin", async () => {
      const mockAdminSession = {
        user: {
          id: "user-123",
          email: "admin@example.com",
          name: "Admin User",
          role: "admin",
        },
      };

      mockRequireAdmin.mockResolvedValue(mockAdminSession as any);

      const request = new NextRequest("http://localhost/api/admin/verify");

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toBe("Admin access verified");
      expect(data.user).toEqual(mockAdminSession.user);
    });

    it("should reject non-admin users", async () => {
      const errorResponse = {
        status: 403,
        json: async () => ({ error: "Forbidden" }),
      } as any;

      mockRequireAdmin.mockResolvedValue(errorResponse);

      const request = new NextRequest("http://localhost/api/admin/verify");

      const response = await GET(request);

      expect(response.status).toBe(403);
    });
  });
});
