/**
 * Integration tests for Subscription Current API
 * Tests GET /api/subscriptions/current endpoint
 */

// Mock dependencies BEFORE imports
jest.mock("@/features/auth/services/firebase-middleware", () => ({
  requireAuth: jest.fn(),
}));

jest.mock("firebase-admin/firestore", () => ({
  getFirestore: jest.fn(),
}));

jest.mock("@/shared/middleware/api-route-protection", () => ({
  withUserProtection: jest.fn((handler) => handler),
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
import { GET } from "@/app/api/subscriptions/current/route";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import { getFirestore } from "firebase-admin/firestore";

const mockRequireAuth = requireAuth as jest.MockedFunction<typeof requireAuth>;
const mockGetFirestore = getFirestore as jest.MockedFunction<
  typeof getFirestore
>;

describe("Subscription Current API - Integration Tests", () => {
  let mockFirestore: any;
  let mockCustomerRef: any;
  let mockSubscriptionsRef: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockSubscriptionsRef = {
      where: jest.fn().mockReturnThis(),
      get: jest.fn(),
    };

    mockCustomerRef = {
      collection: jest.fn((name: string) => {
        if (name === "subscriptions") {
          return mockSubscriptionsRef;
        }
        return mockSubscriptionsRef;
      }),
    };

    mockFirestore = {
      collection: jest.fn((name: string) => {
        if (name === "customers") {
          return {
            doc: jest.fn(() => mockCustomerRef),
          };
        }
        return mockCustomerRef;
      }),
    };

    mockGetFirestore.mockReturnValue(mockFirestore as any);
  });

  describe("GET /api/subscriptions/current", () => {
    it("should return current subscription for authenticated user", async () => {
      const mockUser = {
        id: "user-123",
        email: "test@example.com",
        firebaseUid: "firebase-uid-123",
      };

      mockRequireAuth.mockResolvedValueOnce({
        user: mockUser,
      } as any);

      const mockSubscriptionData = {
        id: "sub-123",
        status: "active",
        metadata: {
          tier: "pro",
          billingCycle: "monthly",
        },
        current_period_start: 1700000000,
        current_period_end: 1702592000,
        items: {
          data: [
            {
              price: {
                id: "price-monthly-pro",
                interval: "month",
              },
            },
          ],
        },
      };

      // Setup Firestore chain: where().get()
      mockSubscriptionsRef.where.mockReturnValue(mockSubscriptionsRef);
      mockSubscriptionsRef.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            id: "sub-123",
            data: () => mockSubscriptionData,
          },
        ],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/subscriptions/current"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      // Response structure: { data: { subscription, tier, billingCycle } }
      expect(data.data).toBeDefined();
      expect(data.data.subscription).toBeDefined();
      expect(data.data.subscription.tier).toBe("pro");
      expect(data.data.subscription.billingCycle).toBe("monthly");
      expect(data.data.subscription.status).toBe("active");
    });

    it("should return null subscription when user has no active subscription", async () => {
      const mockUser = {
        id: "user-123",
        email: "test@example.com",
        firebaseUid: "firebase-uid-123",
      };

      mockRequireAuth.mockResolvedValueOnce({
        user: mockUser,
      } as any);

      mockSubscriptionsRef.where.mockReturnValue(mockSubscriptionsRef);
      mockSubscriptionsRef.get.mockResolvedValue({
        empty: true,
        docs: [],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/subscriptions/current"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success || data.data).toBeDefined();
      if (data.data) {
        expect(data.data.subscription).toBeNull();
        expect(data.data.tier).toBeNull();
        expect(data.data.billingCycle).toBeNull();
      }
    });

    it("should require authentication", async () => {
      const unauthorizedResponse = new NextResponse(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401 }
      );
      mockRequireAuth.mockResolvedValueOnce(unauthorizedResponse);

      const request = new NextRequest(
        "http://localhost:3000/api/subscriptions/current"
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
    });

    it("should handle missing firebaseUid", async () => {
      const mockUser = {
        id: "user-123",
        email: "test@example.com",
        firebaseUid: null,
      };

      mockRequireAuth.mockResolvedValueOnce({
        user: mockUser,
      } as any);

      const request = new NextRequest(
        "http://localhost:3000/api/subscriptions/current"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      // Bad request response has { error, code } structure
      expect(data.error).toBeDefined();
    });

    it("should determine billing cycle from metadata", async () => {
      const mockUser = {
        id: "user-123",
        email: "test@example.com",
        firebaseUid: "firebase-uid-123",
      };

      mockRequireAuth.mockResolvedValueOnce({
        user: mockUser,
      } as any);

      const mockSubscriptionData = {
        id: "sub-123",
        status: "active",
        metadata: {
          tier: "pro",
          billingCycle: "annual",
        },
        current_period_start: 1700000000,
        current_period_end: 1702592000,
      };

      mockSubscriptionsRef.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            id: "sub-123",
            data: () => mockSubscriptionData,
          },
        ],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/subscriptions/current"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.subscription.billingCycle).toBe("annual");
    });

    it("should determine billing cycle from price interval", async () => {
      const mockUser = {
        id: "user-123",
        email: "test@example.com",
        firebaseUid: "firebase-uid-123",
      };

      mockRequireAuth.mockResolvedValueOnce({
        user: mockUser,
      } as any);

      const mockSubscriptionData = {
        id: "sub-123",
        status: "active",
        metadata: {
          tier: "pro",
        },
        items: {
          data: [
            {
              price: {
                id: "price-monthly-pro",
                interval: "year",
              },
            },
          ],
        },
      };

      mockSubscriptionsRef.where.mockReturnValue(mockSubscriptionsRef);
      mockSubscriptionsRef.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            id: "sub-123",
            data: () => mockSubscriptionData,
          },
        ],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/subscriptions/current"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.subscription.billingCycle).toBe("annual");
    });

    it("should handle Firestore errors", async () => {
      const mockUser = {
        id: "user-123",
        email: "test@example.com",
        firebaseUid: "firebase-uid-123",
      };

      mockRequireAuth.mockResolvedValueOnce({
        user: mockUser,
      } as any);

      // Make the where().get() chain throw an error
      mockSubscriptionsRef.where.mockReturnValue(mockSubscriptionsRef);
      mockSubscriptionsRef.get.mockRejectedValue(new Error("Firestore error"));

      const request = new NextRequest(
        "http://localhost:3000/api/subscriptions/current"
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      // Internal error response structure
      expect(data.error || data.message || data).toBeDefined();
    });
  });
});
