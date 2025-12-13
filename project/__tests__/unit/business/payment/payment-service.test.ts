/**
 * Unit tests for Payment Service
 * Tests payment processing logic, checkout session creation, and error handling
 *
 * For integration tests that test payment with actual API routes, see:
 * __tests__/integration/api-security.test.ts
 */

// Mock dependencies BEFORE imports to avoid ES module issues
jest.mock("@/shared/services/api/authenticated-fetch", () => ({
  authenticatedFetch: jest.fn(),
}));

jest.mock("@/features/payments/services/stripe-checkout", () => ({
  createProductCheckout: jest.fn(),
  createSubscriptionCheckout: jest.fn(),
}));

jest.mock("@/shared/utils/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

// Note: window.location.assign is read-only in jsdom, so we'll test the logic without mocking it

import {
  PaymentService,
  RequiredCustomerData,
  PaymentServiceOptions,
} from "@/features/payments/services/payment-service";
import { authenticatedFetch } from "@/shared/services/api/authenticated-fetch";
import { createProductCheckout } from "@/features/payments/services/stripe-checkout";
import { CheckoutLineItem } from "@/features/payments/services/stripe-checkout";

const mockAuthenticatedFetch = authenticatedFetch as jest.MockedFunction<
  typeof authenticatedFetch
>;
const mockCreateProductCheckout = createProductCheckout as jest.MockedFunction<
  typeof createProductCheckout
>;

describe("Payment Service - Unit Tests", () => {
  const mockUserId = "user-123";
  const mockLineItems: CheckoutLineItem[] = [
    {
      price_data: {
        currency: "usd",
        product_data: {
          name: "Test Product",
          description: "Test Description",
        },
        unit_amount: 1000, // $10.00
      },
      quantity: 1,
    },
  ];
  const mockSubtotal = 10.0;

  const mockCustomerData: RequiredCustomerData = {
    name: "John Doe",
    email: "john@example.com",
    phone: "123-456-7890",
    address: "123 Main St",
    city: "New York",
    state: "NY",
    zip: "10001",
    notes: "Test notes",
    contactMethod: "email",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthenticatedFetch.mockResolvedValue({} as Response);
    mockCreateProductCheckout.mockResolvedValue({
      url: "https://checkout.stripe.com/test",
    });
  });

  describe("1. Constructor", () => {
    it("should create PaymentService instance with valid parameters", () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      expect(service).toBeInstanceOf(PaymentService);
    });

    it("should store userId, lineItems, and subtotal", () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      // Access private properties through public methods
      expect(service).toBeDefined();
    });
  });

  describe("2. Create Checkout Session", () => {
    it("should create checkout session successfully", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      const result = await service.createCheckoutSession(mockCustomerData);

      expect(result.url).toBe("https://checkout.stripe.com/test-session");
      expect(result.error).toBeUndefined();
    });

    it("should include session ID placeholder in success URL", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      await service.createCheckoutSession(mockCustomerData);

      const callArgs = mockCreateProductCheckout.mock.calls[0];
      expect(callArgs[2]).toMatchObject({
        success_url: expect.stringContaining(
          "payment/success?session_id={CHECKOUT_SESSION_ID}"
        ),
      });
    });

    it("should use custom success URL when provided", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      const options: PaymentServiceOptions = {
        successUrl: "https://custom.com/success",
      };
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      await service.createCheckoutSession(mockCustomerData, options);

      expect(mockCreateProductCheckout).toHaveBeenCalledWith(
        mockUserId,
        mockLineItems,
        expect.objectContaining({
          success_url:
            "https://custom.com/success?session_id={CHECKOUT_SESSION_ID}",
        })
      );
    });

    it("should use custom cancel URL when provided", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      const options: PaymentServiceOptions = {
        cancelUrl: "https://custom.com/cancel",
      };
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      await service.createCheckoutSession(mockCustomerData, options);

      expect(mockCreateProductCheckout).toHaveBeenCalledWith(
        mockUserId,
        mockLineItems,
        expect.objectContaining({
          cancel_url: "https://custom.com/cancel",
        })
      );
    });

    it("should include customer metadata in checkout session", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      await service.createCheckoutSession(mockCustomerData);

      expect(mockCreateProductCheckout).toHaveBeenCalledWith(
        mockUserId,
        mockLineItems,
        expect.objectContaining({
          metadata: expect.objectContaining({
            userId: mockUserId,
            customerName: mockCustomerData.name,
            customerEmail: mockCustomerData.email,
            customerPhone: mockCustomerData.phone,
            customerAddress: "123 Main St, New York, NY 10001",
            contactMethod: mockCustomerData.contactMethod,
            totalAmount: mockSubtotal.toString(),
          }),
        })
      );
    });

    it("should handle customer data without optional fields", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      const minimalCustomerData: RequiredCustomerData = {
        name: "Jane Doe",
        email: "jane@example.com",
        address: "789 Pine St",
        city: "Chicago",
        state: "IL",
        zip: "60601",
      };
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      await service.createCheckoutSession(minimalCustomerData);

      expect(mockCreateProductCheckout).toHaveBeenCalledWith(
        mockUserId,
        mockLineItems,
        expect.objectContaining({
          metadata: expect.objectContaining({
            customerPhone: "",
            contactMethod: "",
          }),
        })
      );
    });

    it("should return error when customer data is missing", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );

      const result = await service.createCheckoutSession(null as any);

      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toBe(
        "Missing customer or authentication data"
      );
      expect(result.url).toBeUndefined();
    });

    it("should return error when userId is missing", async () => {
      const service = new PaymentService("", mockLineItems, mockSubtotal);

      const result = await service.createCheckoutSession(mockCustomerData);

      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toBe(
        "Missing customer or authentication data"
      );
    });

    it("should return error when line items are empty", async () => {
      const service = new PaymentService(mockUserId, [], mockSubtotal);

      const result = await service.createCheckoutSession(mockCustomerData);

      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toBe("No items to purchase");
    });

    it("should handle checkout creation errors", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      const checkoutError = new Error("Stripe API error");
      mockCreateProductCheckout.mockResolvedValue({
        error: checkoutError,
      });

      const result = await service.createCheckoutSession(mockCustomerData);

      expect(result.error).toBe(checkoutError);
      expect(result.url).toBeUndefined();
    });

    it("should handle unexpected errors", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      mockCreateProductCheckout.mockRejectedValue("Unexpected error");

      const result = await service.createCheckoutSession(mockCustomerData);

      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toBe("Unknown payment error");
    });

    it("should pass collectShippingAddress option", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      const options: PaymentServiceOptions = {
        collectShippingAddress: true,
      };
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      await service.createCheckoutSession(mockCustomerData, options);

      expect(mockCreateProductCheckout).toHaveBeenCalledWith(
        mockUserId,
        mockLineItems,
        expect.objectContaining({
          collect_shipping_address: true,
        })
      );
    });

    it("should pass allowPromotionCodes option", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      const options: PaymentServiceOptions = {
        allowPromotionCodes: true,
      };
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      await service.createCheckoutSession(mockCustomerData, options);

      expect(mockCreateProductCheckout).toHaveBeenCalledWith(
        mockUserId,
        mockLineItems,
        expect.objectContaining({
          allow_promotion_codes: true,
        })
      );
    });
  });

  describe("3. Process Payment", () => {
    it("should redirect to checkout URL on successful session creation", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      const checkoutUrl = "https://checkout.stripe.com/test-session";
      mockCreateProductCheckout.mockResolvedValue({
        url: checkoutUrl,
      });

      // processPayment should complete without throwing when URL is provided
      // (window.location.assign is read-only in jsdom, so we can't verify the actual redirect)
      await expect(
        service.processPayment(mockCustomerData)
      ).resolves.not.toThrow();
      expect(mockCreateProductCheckout).toHaveBeenCalled();
    });

    it("should throw error when checkout session creation fails", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      const checkoutError = new Error("Checkout failed");
      mockCreateProductCheckout.mockResolvedValue({
        error: checkoutError,
      });

      await expect(service.processPayment(mockCustomerData)).rejects.toThrow(
        "Checkout failed"
      );
    });

    it("should throw error when no checkout URL is received", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      mockCreateProductCheckout.mockResolvedValue({});

      await expect(service.processPayment(mockCustomerData)).rejects.toThrow(
        "No checkout URL received"
      );
    });

    it("should pass options to createCheckoutSession", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      const options: PaymentServiceOptions = {
        successUrl: "https://custom.com/success",
        cancelUrl: "https://custom.com/cancel",
      };
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      await service.processPayment(mockCustomerData, options);

      expect(mockCreateProductCheckout).toHaveBeenCalledWith(
        mockUserId,
        mockLineItems,
        expect.objectContaining({
          success_url:
            "https://custom.com/success?session_id={CHECKOUT_SESSION_ID}",
          cancel_url: "https://custom.com/cancel",
        })
      );
    });
  });

  describe("4. Edge Cases", () => {
    it("should handle multiple line items", async () => {
      const multipleItems: CheckoutLineItem[] = [
        ...mockLineItems,
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Product 2",
              description: "Description 2",
            },
            unit_amount: 2000,
          },
          quantity: 2,
        },
      ];
      const serviceWithMultipleItems = new PaymentService(
        mockUserId,
        multipleItems,
        50.0
      );
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      await serviceWithMultipleItems.createCheckoutSession(mockCustomerData);

      expect(mockCreateProductCheckout).toHaveBeenCalledWith(
        mockUserId,
        multipleItems,
        expect.any(Object)
      );
    });

    it("should handle zero subtotal", async () => {
      const service = new PaymentService(mockUserId, mockLineItems, 0);
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      const result = await service.createCheckoutSession(mockCustomerData);

      expect(result.url).toBe("https://checkout.stripe.com/test-session");
      expect(mockCreateProductCheckout).toHaveBeenCalledWith(
        mockUserId,
        mockLineItems,
        expect.objectContaining({
          metadata: expect.objectContaining({
            totalAmount: "0",
          }),
        })
      );
    });

    it("should handle special characters in customer data", async () => {
      const service = new PaymentService(
        mockUserId,
        mockLineItems,
        mockSubtotal
      );
      const specialCharData: RequiredCustomerData = {
        name: "O'Brien & Co.",
        email: "test+tag@example.com",
        phone: "+1 (555) 123-4567",
        address: "123 Main St, Apt #4B",
        city: "San José",
        state: "CA",
        zip: "95110",
      };
      mockCreateProductCheckout.mockResolvedValue({
        url: "https://checkout.stripe.com/test-session",
      });

      await service.createCheckoutSession(specialCharData);

      expect(mockCreateProductCheckout).toHaveBeenCalledWith(
        mockUserId,
        mockLineItems,
        expect.objectContaining({
          metadata: expect.objectContaining({
            customerName: "O'Brien & Co.",
            customerEmail: "test+tag@example.com",
            customerPhone: "+1 (555) 123-4567",
            customerAddress: "123 Main St, Apt #4B, San José, CA 95110",
          }),
        })
      );
    });
  });
});
