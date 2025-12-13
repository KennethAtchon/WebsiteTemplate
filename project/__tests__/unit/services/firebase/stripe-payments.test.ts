/**
 * Unit tests for Stripe Payments Integration
 * Tests Firebase Stripe Payments SDK integration
 *
 * For integration tests that test Stripe with actual API calls, see:
 * __tests__/integration/api-security.test.ts
 */

// Mock dependencies BEFORE imports to avoid ES module issues
jest.mock("@invertase/firestore-stripe-payments", () => {
  const mockStripePaymentsInstance = {
    customers: {},
    products: {},
  };
  const mockFn = jest.fn(() => mockStripePaymentsInstance);
  return {
    getStripePayments: mockFn,
  };
});

jest.mock("firebase/app", () => ({
  getApp: jest.fn().mockReturnValue({
    name: "test-app",
  }),
}));

jest.mock("@/shared/utils/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

import { payments } from "@/shared/services/firebase/stripe-payments";
import { getStripePayments } from "@invertase/firestore-stripe-payments";

const mockGetStripePayments = getStripePayments as jest.MockedFunction<
  typeof getStripePayments
>;

describe("Stripe Payments Integration - Unit Tests", () => {
  // Get the calls before any beforeEach clears them
  // Module initializes at import time, so calls are made when module is imported
  const getInitializationCalls = () => mockGetStripePayments.mock.calls;

  describe("1. Stripe Payments Initialization", () => {
    it("should initialize Stripe Payments with correct configuration", () => {
      // The module calls getStripePayments on import
      const calls = getInitializationCalls();
      expect(calls.length).toBeGreaterThan(0);

      // Check the configuration passed
      const config = calls[0][1];
      expect(config).toMatchObject({
        productsCollection: "products",
        customersCollection: "customers",
      });
    });

    it("should use correct Firestore collection names", () => {
      const calls = getInitializationCalls();
      expect(calls.length).toBeGreaterThan(0);
      const config = calls[0][1];
      expect(config.productsCollection).toBe("products");
      expect(config.customersCollection).toBe("customers");
    });

    it("should export payments instance", () => {
      expect(payments).toBeDefined();
      // Payments instance is created by getStripePayments
      expect(payments).toHaveProperty("customers");
      expect(payments).toHaveProperty("products");
    });
  });

  describe("2. Configuration Constants", () => {
    it("should use products collection name", () => {
      const calls = getInitializationCalls();
      expect(calls.length).toBeGreaterThan(0);
      expect(calls[0][1].productsCollection).toBe("products");
    });

    it("should use customers collection name", () => {
      const calls = getInitializationCalls();
      expect(calls.length).toBeGreaterThan(0);
      expect(calls[0][1].customersCollection).toBe("customers");
    });
  });
});
