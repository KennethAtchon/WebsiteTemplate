/**
 * Integration tests for Admin Subscriptions API
 * Tests /api/admin/subscriptions endpoint
 */

// Mock dependencies BEFORE imports
jest.mock("@/features/auth/services/firebase-middleware", () => ({
  requireAdmin: jest.fn(),
}));

jest.mock("@/shared/services/db/prisma", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
    },
    calculatorUsage: {
      count: jest.fn(),
    },
  },
}));

jest.mock("firebase-admin/firestore", () => ({
  getFirestore: jest.fn(),
}));

jest.mock("@/shared/middleware/api-route-protection", () => ({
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

jest.mock("@/shared/utils/api/response-helpers", () => ({
  createSuccessResponse: jest.fn((data) => ({
    status: 200,
    json: async () => ({ data }),
  })),
  createInternalErrorResponse: jest.fn((message, error) => ({
    status: 500,
    json: async () => ({
      error: message,
      ...(error && {
        details: error instanceof Error ? error.message : String(error),
      }),
    }),
  })),
}));

import { NextRequest } from "next/server";
import { GET } from "@/app/api/admin/subscriptions/route";
import { requireAdmin } from "@/features/auth/services/firebase-middleware";
import { getFirestore } from "firebase-admin/firestore";
import { prisma } from "@/shared/services/db/prisma";

const mockRequireAdmin = requireAdmin as jest.MockedFunction<
  typeof requireAdmin
>;
const mockGetFirestore = getFirestore as jest.MockedFunction<
  typeof getFirestore
>;
const mockPrisma = prisma as any;

describe("Admin Subscriptions API - Integration Tests", () => {
  let mockFirestore: any;
  let mockCustomersCollection: any;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup Firestore mocks
    mockCustomersCollection = {
      get: jest.fn(),
    };

    mockFirestore = {
      collection: jest.fn(() => mockCustomersCollection),
    };

    mockGetFirestore.mockReturnValue(mockFirestore as any);
  });

  describe("GET /api/admin/subscriptions", () => {
    it("should return subscriptions list for admin", async () => {
      const mockAdminSession = {
        user: {
          id: "admin-123",
          role: "admin",
        },
      };

      mockRequireAdmin.mockResolvedValue(mockAdminSession as any);

      // Mock customer with subscription
      const mockSubscriptionDoc = {
        id: "sub-123",
        data: () => ({
          status: "active",
          customer: "cus_123",
          current_period_start: 1609459200, // Unix timestamp
          current_period_end: 1612137600,
          created: 1609459200,
          metadata: {
            tier: "pro",
            billingCycle: "monthly",
          },
        }),
        createTime: {
          toDate: () => new Date("2021-01-01"),
        },
        updateTime: {
          toDate: () => new Date("2021-01-02"),
        },
      };

      const mockCustomerDoc = {
        id: "firebase-uid-123",
        ref: {
          collection: jest.fn(() => ({
            get: jest.fn().mockResolvedValue({
              docs: [mockSubscriptionDoc],
            }),
          })),
        },
      };

      mockCustomersCollection.get.mockResolvedValue({
        docs: [mockCustomerDoc],
      });

      mockPrisma.user.findUnique.mockResolvedValue({
        id: "user-123",
        name: "Test User",
        email: "test@example.com",
      });

      mockPrisma.calculatorUsage.count.mockResolvedValue(5);

      const request = new NextRequest(
        "http://localhost/api/admin/subscriptions?page=1&limit=50"
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data).toHaveProperty("subscriptions");
      expect(data.data).toHaveProperty("pagination");
      expect(Array.isArray(data.data.subscriptions)).toBe(true);
    });

    it("should filter subscriptions by status", async () => {
      const mockAdminSession = {
        user: {
          id: "admin-123",
          role: "admin",
        },
      };

      mockRequireAdmin.mockResolvedValue(mockAdminSession as any);

      const activeSub = {
        id: "sub-active",
        data: () => ({
          status: "active",
          customer: "cus_123",
          metadata: { tier: "pro" },
        }),
        createTime: { toDate: () => new Date() },
        updateTime: { toDate: () => new Date() },
      };

      const inactiveSub = {
        id: "sub-inactive",
        data: () => ({
          status: "canceled",
          customer: "cus_456",
          metadata: { tier: "basic" },
        }),
        createTime: { toDate: () => new Date() },
        updateTime: { toDate: () => new Date() },
      };

      const mockCustomerDoc = {
        id: "firebase-uid-123",
        ref: {
          collection: jest.fn(() => ({
            get: jest.fn().mockResolvedValue({
              docs: [activeSub, inactiveSub],
            }),
          })),
        },
      };

      mockCustomersCollection.get.mockResolvedValue({
        docs: [mockCustomerDoc],
      });

      mockPrisma.user.findUnique.mockResolvedValue({
        id: "user-123",
        name: "Test User",
        email: "test@example.com",
      });

      mockPrisma.calculatorUsage.count.mockResolvedValue(0);

      const request = new NextRequest(
        "http://localhost/api/admin/subscriptions?status=active"
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      // Should only return active subscriptions
      expect(
        data.data.subscriptions.every((sub: any) => sub.status === "active")
      ).toBe(true);
    });

    it("should filter subscriptions by tier", async () => {
      const mockAdminSession = {
        user: {
          id: "admin-123",
          role: "admin",
        },
      };

      mockRequireAdmin.mockResolvedValue(mockAdminSession as any);

      const proSub = {
        id: "sub-pro",
        data: () => ({
          status: "active",
          customer: "cus_123",
          metadata: { tier: "pro" },
        }),
        createTime: { toDate: () => new Date() },
        updateTime: { toDate: () => new Date() },
      };

      const basicSub = {
        id: "sub-basic",
        data: () => ({
          status: "active",
          customer: "cus_456",
          metadata: { tier: "basic" },
        }),
        createTime: { toDate: () => new Date() },
        updateTime: { toDate: () => new Date() },
      };

      const mockCustomerDoc = {
        id: "firebase-uid-123",
        ref: {
          collection: jest.fn(() => ({
            get: jest.fn().mockResolvedValue({
              docs: [proSub, basicSub],
            }),
          })),
        },
      };

      mockCustomersCollection.get.mockResolvedValue({
        docs: [mockCustomerDoc],
      });

      mockPrisma.user.findUnique.mockResolvedValue({
        id: "user-123",
        name: "Test User",
        email: "test@example.com",
      });

      mockPrisma.calculatorUsage.count.mockResolvedValue(0);

      const request = new NextRequest(
        "http://localhost/api/admin/subscriptions?tier=pro"
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      // Should only return pro subscriptions
      expect(
        data.data.subscriptions.every((sub: any) => sub.tier === "pro")
      ).toBe(true);
    });

    it("should paginate results", async () => {
      const mockAdminSession = {
        user: {
          id: "admin-123",
          role: "admin",
        },
      };

      mockRequireAdmin.mockResolvedValue(mockAdminSession as any);

      // Create multiple subscriptions
      const subscriptions = Array.from({ length: 10 }, (_, i) => ({
        id: `sub-${i}`,
        data: () => ({
          status: "active",
          customer: `cus_${i}`,
          metadata: { tier: "pro" },
        }),
        createTime: { toDate: () => new Date(2021, 0, i + 1) },
        updateTime: { toDate: () => new Date(2021, 0, i + 1) },
      }));

      const mockCustomerDoc = {
        id: "firebase-uid-123",
        ref: {
          collection: jest.fn(() => ({
            get: jest.fn().mockResolvedValue({
              docs: subscriptions,
            }),
          })),
        },
      };

      mockCustomersCollection.get.mockResolvedValue({
        docs: [mockCustomerDoc],
      });

      mockPrisma.user.findUnique.mockResolvedValue({
        id: "user-123",
        name: "Test User",
        email: "test@example.com",
      });

      mockPrisma.calculatorUsage.count.mockResolvedValue(0);

      const request = new NextRequest(
        "http://localhost/api/admin/subscriptions?page=1&limit=5"
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.pagination.page).toBe(1);
      expect(data.data.pagination.limit).toBe(5);
      expect(data.data.pagination.total).toBe(10);
      expect(data.data.subscriptions.length).toBe(5);
    });

    it("should require admin access", async () => {
      // Mock requireAdmin to return a NextResponse error (as the route expects)
      const { NextResponse } = await import("next/server");
      const errorResponse = NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );

      mockRequireAdmin.mockResolvedValue(errorResponse as any);

      const request = new NextRequest(
        "http://localhost/api/admin/subscriptions"
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe("Forbidden");
    });

    it("should handle Firestore errors gracefully", async () => {
      const mockAdminSession = {
        user: {
          id: "admin-123",
          role: "admin",
        },
      };

      mockRequireAdmin.mockResolvedValue(mockAdminSession as any);

      mockCustomersCollection.get.mockRejectedValue(
        new Error("Firestore error")
      );

      const request = new NextRequest(
        "http://localhost/api/admin/subscriptions"
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("Failed to fetch subscriptions");
    });
  });
});
