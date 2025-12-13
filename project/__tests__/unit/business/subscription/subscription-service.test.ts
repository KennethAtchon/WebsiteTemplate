/**
 * Unit tests for Subscription Service
 * Tests subscription data access, tier extraction, and analytics calculations
 *
 * For integration tests that test subscriptions with actual Firestore, see:
 * __tests__/integration/api-security.test.ts
 */

// Mock dependencies BEFORE imports to avoid ES module issues
jest.mock("@/shared/services/firebase/admin", () => ({
  getFirestore: jest.fn(),
}));

jest.mock("@/shared/constants/subscription.constants", () => ({
  getTierConfig: jest.fn(),
  SubscriptionTier: {
    BASIC: "basic",
    PRO: "pro",
    ENTERPRISE: "enterprise",
  },
}));

jest.mock("@/shared/constants/stripe.constants", () => ({
  STRIPE_MAP: {
    tiers: {
      basic: {
        prices: {
          monthly: { priceId: "price_basic_monthly" },
          annual: { priceId: "price_basic_annual" },
        },
      },
      pro: {
        prices: {
          monthly: { priceId: "price_pro_monthly" },
          annual: { priceId: "price_pro_annual" },
        },
      },
      enterprise: {
        prices: {
          monthly: { priceId: "price_enterprise_monthly" },
          annual: { priceId: "price_enterprise_annual" },
        },
      },
    },
  },
}));

jest.mock("@/shared/utils/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

import { getCurrentSubscription } from "@/shared/services/db/services/subscription-service";
import { getFirestore } from "@/shared/services/firebase/admin";
import { getTierConfig } from "@/shared/constants/subscription.constants";

const mockGetFirestore = getFirestore as jest.MockedFunction<
  typeof getFirestore
>;
const mockGetTierConfig = getTierConfig as jest.MockedFunction<
  typeof getTierConfig
>;

describe("Subscription Service - Unit Tests", () => {
  let mockFirestore: any;
  let mockCustomersCollection: any;
  let mockCustomerDoc: any;
  let mockSubscriptionsCollection: any;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup Firestore mocks
    mockSubscriptionsCollection = {
      where: jest.fn().mockReturnThis(),
      get: jest.fn(),
    };

    mockCustomerDoc = {
      collection: jest.fn().mockReturnValue(mockSubscriptionsCollection),
    };

    mockCustomersCollection = {
      doc: jest.fn().mockReturnValue(mockCustomerDoc),
      get: jest.fn(),
    };

    mockFirestore = {
      collection: jest.fn().mockReturnValue(mockCustomersCollection),
    };

    mockGetFirestore.mockReturnValue(mockFirestore as any);

    // Setup tier config mocks
    mockGetTierConfig.mockImplementation((tier: string) => {
      const prices: Record<string, number> = {
        basic: 9.99,
        pro: 29.99,
        enterprise: 99.99,
      };
      return {
        price: prices[tier] || 0,
        name: tier,
      } as any;
    });
  });

  describe("1. Get Current Subscription", () => {
    it("should return null when user has no subscriptions", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: true,
        docs: [],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result).toEqual({
        tier: null,
        billingCycle: null,
      });
    });

    it("should extract tier from metadata", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "pro",
                billingCycle: "monthly",
              },
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result).toEqual({
        tier: "pro",
        billingCycle: "monthly",
      });
    });

    it("should default to basic tier when metadata tier is missing", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {},
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result).toEqual({
        tier: "basic",
        billingCycle: null,
      });
    });

    it("should extract billing cycle from metadata", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "enterprise",
                billingCycle: "annual",
              },
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result?.billingCycle).toBe("annual");
    });

    it("should extract billing cycle from Stripe price interval", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "pro",
              },
              items: {
                data: [
                  {
                    price: {
                      interval: "month",
                    },
                  },
                ],
              },
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result?.billingCycle).toBe("monthly");
    });

    it("should extract billing cycle from annual Stripe price interval", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "pro",
              },
              items: {
                data: [
                  {
                    price: {
                      interval: "year",
                    },
                  },
                ],
              },
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result?.billingCycle).toBe("annual");
    });

    it("should extract billing cycle from Stripe price ID", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "basic",
              },
              items: {
                data: [
                  {
                    price: {
                      id: "price_basic_monthly",
                    },
                  },
                ],
              },
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result?.billingCycle).toBe("monthly");
    });

    it("should extract billing cycle from annual Stripe price ID", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "pro",
              },
              items: {
                data: [
                  {
                    price: {
                      id: "price_pro_annual",
                    },
                  },
                ],
              },
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result?.billingCycle).toBe("annual");
    });

    it("should return first active subscription when multiple exist", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "basic",
                billingCycle: "monthly",
              },
            }),
          },
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "pro",
                billingCycle: "annual",
              },
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      // Should return first subscription
      expect(result?.tier).toBe("basic");
    });

    it("should handle trialing subscriptions", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "trialing",
              metadata: {
                tier: "pro",
                billingCycle: "monthly",
              },
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result?.tier).toBe("pro");
      expect(result?.billingCycle).toBe("monthly");
    });

    it("should handle errors gracefully", async () => {
      mockSubscriptionsCollection.get.mockRejectedValue(
        new Error("Firestore error")
      );

      const result = await getCurrentSubscription("user-123");

      expect(result).toBeNull();
    });

    it("should query for active and trialing subscriptions only", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: true,
        docs: [],
      });

      await getCurrentSubscription("user-123");

      expect(mockSubscriptionsCollection.where).toHaveBeenCalledWith(
        "status",
        "in",
        ["active", "trialing"]
      );
    });
  });

  describe("2. Edge Cases", () => {
    it("should handle missing items data", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "basic",
              },
              items: {},
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result?.tier).toBe("basic");
      expect(result?.billingCycle).toBeNull();
    });

    it("should handle empty items array", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "pro",
              },
              items: {
                data: [],
              },
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result?.tier).toBe("pro");
      expect(result?.billingCycle).toBeNull();
    });

    it("should handle unknown price ID", async () => {
      mockSubscriptionsCollection.get.mockResolvedValue({
        empty: false,
        docs: [
          {
            data: () => ({
              status: "active",
              metadata: {
                tier: "enterprise",
              },
              items: {
                data: [
                  {
                    price: {
                      id: "unknown_price_id",
                    },
                  },
                ],
              },
            }),
          },
        ],
      });

      const result = await getCurrentSubscription("user-123");

      expect(result?.tier).toBe("enterprise");
      expect(result?.billingCycle).toBeNull();
    });

    it("should handle all tier types", async () => {
      const tiers = ["basic", "pro", "enterprise"];

      for (const tier of tiers) {
        mockSubscriptionsCollection.get.mockResolvedValue({
          empty: false,
          docs: [
            {
              data: () => ({
                status: "active",
                metadata: {
                  tier,
                  billingCycle: "monthly",
                },
              }),
            },
          ],
        });

        const result = await getCurrentSubscription("user-123");

        expect(result?.tier).toBe(tier);
      }
    });
  });
});
