/**
 * Unit tests for Stripe Checkout Service
 * Tests checkout session creation, Firestore integration, and timeout handling
 *
 * For integration tests that test checkout with actual Firestore, see:
 * __tests__/integration/api-security.test.ts
 */

// Mock dependencies BEFORE imports to avoid ES module issues
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  addDoc: jest.fn(),
  onSnapshot: jest.fn(),
}));

jest.mock("@/shared/services/firebase/config", () => ({
  db: {},
}));

jest.mock("@/shared/utils/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

import {
  createCheckoutSession,
  createProductCheckout,
  createSubscriptionCheckout,
  CheckoutLineItem,
  CheckoutSessionData,
} from "@/features/payments/services/stripe-checkout";
import { collection, addDoc, onSnapshot } from "firebase/firestore";

const mockCollection = collection as jest.MockedFunction<typeof collection>;
const mockAddDoc = addDoc as jest.MockedFunction<typeof addDoc>;
const mockOnSnapshot = onSnapshot as jest.MockedFunction<typeof onSnapshot>;

// Note: window.location.origin is used but we'll test with whatever origin is available

describe("Stripe Checkout Service - Unit Tests", () => {
  const mockUserId = "user-123";
  const mockDocRef = {
    id: "doc-123",
  } as any;

  const mockLineItems: CheckoutLineItem[] = [
    {
      price_data: {
        currency: "usd",
        product_data: {
          name: "Test Product",
          description: "Test Description",
        },
        unit_amount: 1000,
      },
      quantity: 1,
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup default mocks
    mockCollection.mockReturnValue({} as any);
    mockAddDoc.mockResolvedValue(mockDocRef);
    mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
      // Call callback asynchronously using Promise.resolve().then()
      Promise.resolve().then(() => {
        callback({
          data: () => ({
            url: "https://checkout.stripe.com/test-session",
          }),
        } as any);
      });
      return () => {}; // Return unsubscribe function
    });
  });

  describe("1. Create Checkout Session", () => {
    it("should create checkout session document in Firestore", async () => {
      const sessionData: CheckoutSessionData = {
        mode: "payment",
        line_items: mockLineItems,
        success_url: "http://localhost:3000/success",
        cancel_url: "http://localhost:3000/cancel",
      };

      const result = await createCheckoutSession(mockUserId, sessionData);

      expect(mockCollection).toHaveBeenCalled();
      expect(mockAddDoc).toHaveBeenCalled();
      expect(result.url).toBeDefined();
    });

    it("should return checkout URL when session is created", async () => {
      const sessionData: CheckoutSessionData = {
        mode: "payment",
        line_items: mockLineItems,
        success_url: "http://localhost:3000/success",
        cancel_url: "http://localhost:3000/cancel",
      };

      const result = await createCheckoutSession(mockUserId, sessionData);

      expect(result.url).toBe("https://checkout.stripe.com/test-session");
      expect(result.error).toBeUndefined();
    });

    it("should handle errors from Firestore", async () => {
      const sessionData: CheckoutSessionData = {
        mode: "payment",
        line_items: mockLineItems,
        success_url: "http://localhost:3000/success",
        cancel_url: "http://localhost:3000/cancel",
      };

      const firestoreError = new Error("Firestore error");
      mockAddDoc.mockRejectedValue(firestoreError);

      const result = await createCheckoutSession(mockUserId, sessionData);

      expect(result.error).toBe(firestoreError);
      expect(result.url).toBeUndefined();
    });

    it("should handle timeout when session creation takes too long", async () => {
      const sessionData: CheckoutSessionData = {
        mode: "payment",
        line_items: mockLineItems,
        success_url: "http://localhost:3000/success",
        cancel_url: "http://localhost:3000/cancel",
      };

      // Mock onSnapshot to never call callback (simulating timeout)
      mockOnSnapshot.mockImplementation(() => () => {});

      const promise = createCheckoutSession(mockUserId, sessionData, 1000);
      jest.advanceTimersByTime(1100);
      const result = await promise;

      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toContain("taking too long");
      expect(result.url).toBeUndefined();
    });

    it("should handle error in session data", async () => {
      const sessionData: CheckoutSessionData = {
        mode: "payment",
        line_items: mockLineItems,
        success_url: "http://localhost:3000/success",
        cancel_url: "http://localhost:3000/cancel",
      };

      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              error: {
                message: "No such customer",
              },
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const result = await createCheckoutSession(mockUserId, sessionData);

      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toContain("Payment account error");
    });

    it("should handle generic error in session data", async () => {
      const sessionData: CheckoutSessionData = {
        mode: "payment",
        line_items: mockLineItems,
        success_url: "http://localhost:3000/success",
        cancel_url: "http://localhost:3000/cancel",
      };

      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              error: {
                message: "Generic error",
              },
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const result = await createCheckoutSession(mockUserId, sessionData);

      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toBe("Generic error");
    });

    it("should unsubscribe from snapshot listener on success", async () => {
      const sessionData: CheckoutSessionData = {
        mode: "payment",
        line_items: mockLineItems,
        success_url: "http://localhost:3000/success",
        cancel_url: "http://localhost:3000/cancel",
      };

      const unsubscribe = jest.fn();
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return unsubscribe;
      });

      const promise = createCheckoutSession(mockUserId, sessionData);
      jest.advanceTimersByTime(100);
      await promise;

      expect(unsubscribe).toHaveBeenCalled();
    });

    it("should use custom timeout when provided", async () => {
      const sessionData: CheckoutSessionData = {
        mode: "payment",
        line_items: mockLineItems,
        success_url: "http://localhost:3000/success",
        cancel_url: "http://localhost:3000/cancel",
      };

      mockOnSnapshot.mockImplementation(() => () => {});

      const promise = createCheckoutSession(mockUserId, sessionData, 5000);
      jest.advanceTimersByTime(5100);
      const result = await promise;

      expect(result.error).toBeInstanceOf(Error);
    });
  });

  describe("2. Create Product Checkout", () => {
    it("should create product checkout with payment mode", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const promise = createProductCheckout(mockUserId, mockLineItems);
      jest.advanceTimersByTime(100);
      const result = await promise;

      expect(result.url).toBe("https://checkout.stripe.com/test-session");
      expect(mockAddDoc).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          mode: "payment",
          line_items: mockLineItems,
        })
      );
    });

    it("should use default success and cancel URLs", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const promise = createProductCheckout(mockUserId, mockLineItems);
      jest.advanceTimersByTime(100);
      await promise;

      const callArgs = mockAddDoc.mock.calls[0];
      const sessionData = callArgs[1] as CheckoutSessionData;
      expect(sessionData.success_url).toContain("/payment/success");
      expect(sessionData.cancel_url).toContain("/payment/cancel");
    });

    it("should allow overriding options", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const options = {
        success_url: "https://custom.com/success",
        cancel_url: "https://custom.com/cancel",
        metadata: { test: "value" },
      };

      const promise = createProductCheckout(mockUserId, mockLineItems, options);
      jest.advanceTimersByTime(100);
      await promise;

      expect(mockAddDoc).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          success_url: "https://custom.com/success",
          cancel_url: "https://custom.com/cancel",
          metadata: { test: "value" },
        })
      );
    });

    it("should set automatic_tax to false by default", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const promise = createProductCheckout(mockUserId, mockLineItems);
      jest.advanceTimersByTime(100);
      await promise;

      expect(mockAddDoc).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          automatic_tax: false,
        })
      );
    });
  });

  describe("3. Create Subscription Checkout", () => {
    const mockPriceId = "price_1234567890";

    it("should create subscription checkout with subscription mode", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const promise = createSubscriptionCheckout(mockUserId, mockPriceId);
      jest.advanceTimersByTime(100);
      const result = await promise;

      expect(result.url).toBe("https://checkout.stripe.com/test-session");
      expect(mockAddDoc).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          mode: "subscription",
          price: mockPriceId,
        })
      );
    });

    it("should use price field for Firebase Extension compatibility", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const promise = createSubscriptionCheckout(mockUserId, mockPriceId);
      jest.advanceTimersByTime(100);
      await promise;

      const callArgs = mockAddDoc.mock.calls[0];
      const sessionData = callArgs[1] as any;
      expect(sessionData.price).toBe(mockPriceId);
      expect(sessionData.price_id).toBeUndefined();
    });

    it("should set allow_promotion_codes to true by default", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const promise = createSubscriptionCheckout(mockUserId, mockPriceId);
      jest.advanceTimersByTime(100);
      await promise;

      expect(mockAddDoc).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          allow_promotion_codes: true,
        })
      );
    });

    it("should use default success URL with subscription type", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const promise = createSubscriptionCheckout(mockUserId, mockPriceId);
      jest.advanceTimersByTime(100);
      await promise;

      const callArgs = mockAddDoc.mock.calls[0];
      const sessionData = callArgs[1] as CheckoutSessionData;
      expect(sessionData.success_url).toContain("type=subscription");
    });

    it("should allow overriding options", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const options = {
        success_url: "https://custom.com/success",
        trial_period_days: 14,
      };

      const promise = createSubscriptionCheckout(
        mockUserId,
        mockPriceId,
        options
      );
      jest.advanceTimersByTime(100);
      await promise;

      expect(mockAddDoc).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          success_url: "https://custom.com/success",
          trial_period_days: 14,
        })
      );
    });
  });

  describe("4. Edge Cases", () => {
    it("should handle empty line items array", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
        }, 0);
        return jest.fn();
      });

      const promise = createProductCheckout(mockUserId, []);
      jest.advanceTimersByTime(100);
      const result = await promise;

      expect(result.url).toBe("https://checkout.stripe.com/test-session");
    });

    it("should handle multiple snapshot updates", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        // First update - no URL yet
        Promise.resolve().then(() => {
          callback({
            data: () => ({}),
          } as any);
        });
        // Second update - URL available (after a delay)
        Promise.resolve()
          .then(() => Promise.resolve())
          .then(() => {
            callback({
              data: () => ({
                url: "https://checkout.stripe.com/test-session",
              }),
            } as any);
          });
        return () => {}; // Return unsubscribe function
      });

      const result = await createCheckoutSession(mockUserId, {
        mode: "payment",
        success_url: "http://localhost:3000/success",
        cancel_url: "http://localhost:3000/cancel",
      });

      expect(result.url).toBe("https://checkout.stripe.com/test-session");
    });

    it("should resolve only once even if multiple updates occur", async () => {
      mockOnSnapshot.mockImplementation((docRef: any, callback: any) => {
        setTimeout(() => {
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session",
            }),
          } as any);
          // Call again immediately
          callback({
            data: () => ({
              url: "https://checkout.stripe.com/test-session-2",
            }),
          } as any);
        }, 0);
        return () => {}; // Return unsubscribe function
      });

      const promise = createCheckoutSession(mockUserId, {
        mode: "payment",
        success_url: "http://localhost:3000/success",
        cancel_url: "http://localhost:3000/cancel",
      });
      jest.advanceTimersByTime(100);
      const result = await promise;

      // Should resolve with first URL
      expect(result.url).toBe("https://checkout.stripe.com/test-session");
    });
  });
});
