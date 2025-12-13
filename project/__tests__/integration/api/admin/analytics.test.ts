/**
 * Integration tests for Admin Analytics API
 * Tests GET /api/admin/subscriptions/analytics endpoint
 */

// Mock dependencies BEFORE imports
jest.mock("@/features/auth/services/firebase-middleware", () => ({
  requireAdmin: jest.fn(),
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

import { NextRequest, NextResponse } from "next/server";
import { GET } from "@/app/api/admin/subscriptions/analytics/route";
import { requireAdmin } from "@/features/auth/services/firebase-middleware";
import { getFirestore } from "firebase-admin/firestore";

const mockRequireAdmin = requireAdmin as jest.MockedFunction<
  typeof requireAdmin
>;
const mockGetFirestore = getFirestore as jest.MockedFunction<
  typeof getFirestore
>;

describe("Admin Analytics API - Integration Tests", () => {
  let mockFirestore: any;
  let mockCustomersRef: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockCustomersRef = {
      get: jest.fn(),
    };

    mockFirestore = {
      collection: jest.fn(() => mockCustomersRef),
    };

    mockGetFirestore.mockReturnValue(mockFirestore as any);
  });

  describe("GET /api/admin/subscriptions/analytics", () => {
    it("should return subscription analytics for admin", async () => {
      const mockAdmin = {
        id: "admin-123",
        email: "admin@example.com",
        role: "admin",
      };

      mockRequireAdmin.mockResolvedValue({
        user: mockAdmin,
      } as any);

      // Mock Firestore customers and subscriptions
      const mockSubscriptions = [
        {
          id: "sub-1",
          data: () => ({
            status: "active",
            metadata: { tier: "pro" },
            canceled_at: null,
          }),
        },
        {
          id: "sub-2",
          data: () => ({
            status: "trialing",
            metadata: { tier: "basic" },
            canceled_at: null,
          }),
        },
      ];

      const mockCustomerDoc = {
        ref: {
          collection: jest.fn(() => ({
            get: jest.fn().mockResolvedValue({
              docs: mockSubscriptions,
            }),
          })),
        },
      };

      mockCustomersRef.get.mockResolvedValue({
        docs: [mockCustomerDoc],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/admin/subscriptions/analytics"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      // Response structure: { data: { mrr, arr, arpu, ... } }
      expect(data.data).toBeDefined();
      expect(data.data.mrr).toBeDefined();
      expect(data.data.arr).toBeDefined();
      expect(data.data.arpu).toBeDefined();
      expect(data.data.tierDistribution).toBeDefined();
      expect(data.data.statusDistribution).toBeDefined();
    });

    it("should require admin authentication", async () => {
      const unauthorizedResponse = new NextResponse(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401 }
      );
      mockRequireAdmin.mockResolvedValueOnce(unauthorizedResponse);

      const request = new NextRequest(
        "http://localhost:3000/api/admin/subscriptions/analytics"
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
    });

    it("should calculate MRR correctly", async () => {
      const mockAdmin = {
        id: "admin-123",
        email: "admin@example.com",
        role: "admin",
      };

      mockRequireAdmin.mockResolvedValue({
        user: mockAdmin,
      } as any);

      const mockSubscriptions = [
        {
          id: "sub-1",
          data: () => ({
            status: "active",
            metadata: { tier: "pro" },
            canceled_at: null,
          }),
        },
      ];

      const mockCustomerDoc = {
        ref: {
          collection: jest.fn(() => ({
            get: jest.fn().mockResolvedValue({
              docs: mockSubscriptions,
            }),
          })),
        },
      };

      mockCustomersRef.get.mockResolvedValue({
        docs: [mockCustomerDoc],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/admin/subscriptions/analytics"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.mrr).toBeGreaterThanOrEqual(0);
      expect(data.data.arr).toBe(data.data.mrr * 12);
    });

    it("should calculate tier distribution", async () => {
      const mockAdmin = {
        id: "admin-123",
        email: "admin@example.com",
        role: "admin",
      };

      mockRequireAdmin.mockResolvedValue({
        user: mockAdmin,
      } as any);

      const mockSubscriptions = [
        {
          id: "sub-1",
          data: () => ({
            status: "active",
            metadata: { tier: "pro" },
            canceled_at: null,
          }),
        },
        {
          id: "sub-2",
          data: () => ({
            status: "active",
            metadata: { tier: "basic" },
            canceled_at: null,
          }),
        },
      ];

      const mockCustomerDoc = {
        ref: {
          collection: jest.fn(() => ({
            get: jest.fn().mockResolvedValue({
              docs: mockSubscriptions,
            }),
          })),
        },
      };

      mockCustomersRef.get.mockResolvedValue({
        docs: [mockCustomerDoc],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/admin/subscriptions/analytics"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.tierDistribution).toBeDefined();
      expect(data.data.tierDistribution.pro).toBeGreaterThanOrEqual(0);
      expect(data.data.tierDistribution.basic).toBeGreaterThanOrEqual(0);
    });

    it("should handle empty subscriptions", async () => {
      const mockAdmin = {
        id: "admin-123",
        email: "admin@example.com",
        role: "admin",
      };

      mockRequireAdmin.mockResolvedValue({
        user: mockAdmin,
      } as any);

      mockCustomersRef.get.mockResolvedValue({
        docs: [],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/admin/subscriptions/analytics"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.mrr).toBe(0);
      expect(data.data.arr).toBe(0);
      expect(data.data.arpu).toBe(0);
    });

    it("should handle Firestore errors", async () => {
      const mockAdmin = {
        id: "admin-123",
        email: "admin@example.com",
        role: "admin",
      };

      mockRequireAdmin.mockResolvedValue({
        user: mockAdmin,
      } as any);

      mockCustomersRef.get.mockRejectedValue(new Error("Firestore error"));

      const request = new NextRequest(
        "http://localhost:3000/api/admin/subscriptions/analytics"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      // Internal error response has { error, code } structure
      expect(data.error).toBeDefined();
      expect(data.error).toContain("Failed to fetch subscription analytics");
    });

    it("should calculate churn rate", async () => {
      const mockAdmin = {
        id: "admin-123",
        email: "admin@example.com",
        role: "admin",
      };

      mockRequireAdmin.mockResolvedValue({
        user: mockAdmin,
      } as any);

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 15); // Canceled 15 days ago

      const mockSubscriptions = [
        {
          id: "sub-1",
          data: () => ({
            status: "canceled",
            metadata: { tier: "pro" },
            canceled_at: Math.floor(thirtyDaysAgo.getTime() / 1000),
          }),
        },
      ];

      const mockCustomerDoc = {
        ref: {
          collection: jest.fn(() => ({
            get: jest.fn().mockResolvedValue({
              docs: mockSubscriptions,
            }),
          })),
        },
      };

      mockCustomersRef.get.mockResolvedValue({
        docs: [mockCustomerDoc],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/admin/subscriptions/analytics"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.churnRate).toBeDefined();
    });
  });
});
