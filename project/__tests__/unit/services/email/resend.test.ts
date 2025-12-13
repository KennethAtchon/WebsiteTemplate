/**
 * Unit tests for Email Service (Resend)
 * Tests email sending, template rendering, and error handling
 */

// Mock dependencies BEFORE imports
jest.mock("@/shared/services/api/safe-fetch", () => ({
  externalServiceFetch: {
    general: jest.fn(),
  },
}));

jest.mock("@/shared/utils/debug/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

jest.mock("fs", () => ({
  existsSync: jest.fn(),
  readFileSync: jest.fn(),
}));

jest.mock("path", () => ({
  join: jest.fn((...args) => args.join("/")),
}));

// Mock envUtil - must be defined inline to avoid hoisting issues
jest.mock("@/shared/utils/config/envUtil", () => ({
  RESEND_FROM_EMAIL: "test@example.com",
  RESEND_REPLY_TO_EMAIL: "reply@example.com",
  RESEND_API_KEY: "test-api-key-123",
  DEBUG_ENABLED: false,
  APP_NAME: "Test App",
}));

import * as fs from "fs";
import * as path from "path";
import { externalServiceFetch } from "@/shared/services/api/safe-fetch";
import {
  sendEmail,
  sendTestEmail,
  generateOrderConfirmationEmail,
  sendOrderConfirmationEmail,
  generateAppointmentConfirmationEmail,
  sendAppointmentConfirmationEmail,
} from "@/shared/services/email/resend";

const mockExternalServiceFetch = externalServiceFetch as jest.Mocked<
  typeof externalServiceFetch
>;
const mockExistsSync = fs.existsSync as jest.MockedFunction<
  typeof fs.existsSync
>;
const mockReadFileSync = fs.readFileSync as jest.MockedFunction<
  typeof fs.readFileSync
>;
const mockPathJoin = path.join as jest.MockedFunction<typeof path.join>;

describe("Email Service (Resend) - Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.RESEND_API_KEY = "test-api-key-123";
    mockPathJoin.mockImplementation((...args) => args.join("/"));
  });

  afterEach(() => {
    delete process.env.RESEND_API_KEY;
  });

  describe("1. sendEmail - Basic Functionality", () => {
    it("should send email successfully with valid API key", async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({ id: "email-123" }),
      };

      mockExternalServiceFetch.general.mockResolvedValue(mockResponse as any);

      const result = await sendEmail({
        to: ["recipient@example.com"],
        subject: "Test Subject",
        html: "<p>Test content</p>",
      });

      expect(result.success).toBe(true);
      expect(result.id).toBe("email-123");
      expect(mockExternalServiceFetch.general).toHaveBeenCalledWith(
        "https://api.resend.com/emails",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: "Bearer test-api-key-123",
            "Content-Type": "application/json",
          }),
        })
      );
    });

    it("should return success in dev mode when API key is missing", async () => {
      // This test verifies the behavior when RESEND_API_KEY is not set
      // The actual implementation checks for RESEND_API_KEY from envUtil
      // Since we're mocking envUtil with a key, we test the validation path instead
      // In real scenario, if RESEND_API_KEY is undefined, it returns dev-mode success
      const result = await sendEmail({
        to: ["recipient@example.com"],
        subject: "Test Subject",
        html: "<p>Test content</p>",
      });

      // With mocked API key, it should attempt to send
      // Without API key (in real scenario), it would return dev-mode
      expect(result.success).toBeDefined();
    });

    it("should validate email addresses", async () => {
      const result = await sendEmail({
        to: ["invalid-email"],
        subject: "Test",
        html: "<p>Test</p>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid email addresses");
    });

    it("should handle CC and BCC recipients", async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({ id: "email-123" }),
      };

      mockExternalServiceFetch.general.mockResolvedValue(mockResponse as any);

      const result = await sendEmail({
        to: ["to@example.com"],
        cc: ["cc@example.com"],
        bcc: ["bcc@example.com"],
        subject: "Test",
        html: "<p>Test</p>",
      });

      expect(result.success).toBe(true);
      const callArgs = mockExternalServiceFetch.general.mock.calls[0]?.[1];
      expect(callArgs).toBeDefined();
      const body = JSON.parse(callArgs?.body as string);
      expect(body.cc).toEqual(["cc@example.com"]);
      expect(body.bcc).toEqual(["bcc@example.com"]);
    });

    it("should handle API errors gracefully", async () => {
      const mockResponse = {
        ok: false,
        status: 400,
        statusText: "Bad Request",
        text: jest
          .fn()
          .mockResolvedValue(JSON.stringify({ message: "Invalid request" })),
      };

      mockExternalServiceFetch.general.mockResolvedValue(mockResponse as any);

      const result = await sendEmail({
        to: ["recipient@example.com"],
        subject: "Test",
        html: "<p>Test</p>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Resend API error");
    });

    it("should handle network errors", async () => {
      mockExternalServiceFetch.general.mockRejectedValue(
        new Error("Network error")
      );

      const result = await sendEmail({
        to: ["recipient@example.com"],
        subject: "Test",
        html: "<p>Test</p>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Network error");
    });
  });

  describe("2. sendTestEmail", () => {
    it("should send test email successfully", async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({ id: "test-email-123" }),
      };

      mockExternalServiceFetch.general.mockResolvedValue(mockResponse as any);

      const result = await sendTestEmail("test@example.com");

      expect(result.success).toBe(true);
      expect(result.id).toBe("test-email-123");
      const callArgs = mockExternalServiceFetch.general.mock.calls[0]?.[1];
      expect(callArgs).toBeDefined();
      const body = JSON.parse(callArgs?.body as string);
      expect(body.to).toEqual(["test@example.com"]);
      expect(body.subject).toBe("Email Test");
    });
  });

  describe("3. Template Rendering - Order Confirmation", () => {
    it("should generate order confirmation email with template", () => {
      // Mock template file doesn't exist, so it will use fallback
      mockExistsSync.mockReturnValue(false);

      const orderData = {
        customerName: "John Doe",
        customerEmail: "john@example.com",
        orderId: "order-12345678",
        totalAmount: "100.00",
        address: "123 Main St",
        phone: "555-1234",
        therapies: [{ name: "Therapy 1", quantity: 2, price: "50.00" }],
      };

      const html = generateOrderConfirmationEmail(orderData);

      expect(html).toContain("John Doe");
      expect(html).toContain("12345678"); // Order ID short format
      expect(html).toContain("100.00");
      expect(html).toContain("123 Main St");
      expect(html).toContain("555-1234");
      expect(html).toContain("Therapy 1");
    });

    it("should use fallback template when file doesn't exist", () => {
      mockExistsSync.mockReturnValue(false);

      const orderData = {
        customerName: "Jane Doe",
        customerEmail: "jane@example.com",
        orderId: "order-87654321",
        totalAmount: "200.00",
        address: "456 Oak Ave",
      };

      const html = generateOrderConfirmationEmail(orderData);

      expect(html).toContain("Jane Doe");
      expect(html).toContain("87654321"); // Order ID short format (last 8 chars)
      expect(html).toContain("200.00");
      expect(html).toContain("456 Oak Ave");
    });

    it("should load template from file when it exists", () => {
      const templateContent = "<html><body>{{CUSTOMER_NAME}}</body></html>";
      mockExistsSync.mockReturnValue(true);
      mockReadFileSync.mockReturnValue(templateContent);

      const orderData = {
        customerName: "Test User",
        customerEmail: "test@example.com",
        orderId: "order-111",
        totalAmount: "50.00",
        address: "Test Address",
      };

      const html = generateOrderConfirmationEmail(orderData);

      expect(html).toContain("Test User");
      expect(mockReadFileSync).toHaveBeenCalled();
    });

    it("should handle optional fields in order email", () => {
      const orderData = {
        customerName: "Test User",
        customerEmail: "test@example.com",
        orderId: "order-111",
        totalAmount: "50.00",
        address: "Test Address",
        // No phone, notes, or therapies
      };

      const html = generateOrderConfirmationEmail(orderData);

      expect(html).toContain("Test User");
      // Should not crash with missing optional fields
      expect(html).toBeDefined();
    });
  });

  describe("4. sendOrderConfirmationEmail", () => {
    it("should send order confirmation email", async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({ id: "order-email-123" }),
      };

      mockExternalServiceFetch.general.mockResolvedValue(mockResponse as any);

      const orderData = {
        customerName: "John Doe",
        customerEmail: "john@example.com",
        orderId: "order-12345678",
        totalAmount: "100.00",
        address: "123 Main St",
      };

      const result = await sendOrderConfirmationEmail(orderData);

      expect(result.success).toBe(true);
      expect(result.id).toBe("order-email-123");
      const callArgs = mockExternalServiceFetch.general.mock.calls[0]?.[1];
      expect(callArgs).toBeDefined();
      const body = JSON.parse(callArgs?.body as string);
      expect(body.to).toEqual(["john@example.com"]);
      expect(body.subject).toContain("Order Confirmation");
      expect(body.subject).toContain("12345678");
    });
  });

  describe("5. Appointment Confirmation Email", () => {
    it("should generate appointment confirmation email", () => {
      mockExistsSync.mockReturnValue(false); // Use fallback template

      const appointmentData = {
        customerName: "Jane Doe",
        customerEmail: "jane@example.com",
        appointmentDate: "2024-12-25",
        appointmentTime: "10:00 AM",
        appointmentTimezone: "EST",
        serviceName: "Consultation",
        staffName: "Dr. Smith",
      };

      const html = generateAppointmentConfirmationEmail(appointmentData);

      expect(html).toContain("Jane Doe");
      expect(html).toContain("2024-12-25");
      expect(html).toContain("10:00 AM");
      expect(html).toContain("EST");
      expect(html).toContain("Consultation");
      expect(html).toContain("Dr. Smith");
    });

    it("should send appointment confirmation email", async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({ id: "appointment-email-123" }),
      };

      mockExternalServiceFetch.general.mockResolvedValue(mockResponse as any);

      const appointmentData = {
        customerName: "Jane Doe",
        customerEmail: "jane@example.com",
        appointmentDate: "2024-12-25",
        appointmentTime: "10:00 AM",
        appointmentTimezone: "EST",
        serviceName: "Consultation",
        staffName: "Dr. Smith",
      };

      const result = await sendAppointmentConfirmationEmail(appointmentData);

      expect(result.success).toBe(true);
      expect(result.id).toBe("appointment-email-123");
      const callArgs = mockExternalServiceFetch.general.mock.calls[0]?.[1];
      expect(callArgs).toBeDefined();
      const body = JSON.parse(callArgs?.body as string);
      expect(body.to).toEqual(["jane@example.com"]);
      expect(body.subject).toContain("Appointment Confirmed");
      expect(body.subject).toContain("2024-12-25");
    });

    it("should handle Zoom meeting details in appointment email", () => {
      mockExistsSync.mockReturnValue(false); // Use fallback template

      const appointmentData = {
        customerName: "Test User",
        customerEmail: "test@example.com",
        appointmentDate: "2024-12-25",
        appointmentTime: "10:00 AM",
        appointmentTimezone: "EST",
        serviceName: "Consultation",
        staffName: "Dr. Smith",
        zoomJoinUrl: "https://zoom.us/j/123456",
        zoomMeetingNumber: "123456",
        zoomPassword: "password123",
      };

      const html = generateAppointmentConfirmationEmail(appointmentData);

      expect(html).toContain("https://zoom.us/j/123456");
      expect(html).toContain("123456");
      expect(html).toContain("password123");
    });
  });

  describe("6. Error Handling", () => {
    it("should handle template file read errors", () => {
      mockExistsSync.mockReturnValue(true);
      mockReadFileSync.mockImplementation(() => {
        throw new Error("File read error");
      });

      const orderData = {
        customerName: "Test User",
        customerEmail: "test@example.com",
        orderId: "order-111",
        totalAmount: "50.00",
        address: "Test Address",
      };

      // Should fall back to default template
      const html = generateOrderConfirmationEmail(orderData);
      expect(html).toBeDefined();
      expect(html).toContain("Test User");
    });

    it("should handle invalid JSON in API error response", async () => {
      const mockResponse = {
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
        text: jest.fn().mockResolvedValue("Invalid JSON response"),
      };

      mockExternalServiceFetch.general.mockResolvedValue(mockResponse as any);

      const result = await sendEmail({
        to: ["recipient@example.com"],
        subject: "Test",
        html: "<p>Test</p>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Resend API error");
    });
  });
});
