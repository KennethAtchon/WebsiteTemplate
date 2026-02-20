/**
 * Integration tests for health/live and calculator API routes.
 * Mocks: requireAuth, prisma (user, featureUsage), rate limit (preload).
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { NextRequest, NextResponse } from "next/server";
import { GET as LiveGET } from "@/app/api/live/route";
import { POST as CalculatorCalculatePOST } from "@/app/api/calculator/calculate/route";
import { requireAuth } from "@/features/auth/services/firebase-middleware";
import { requireCSRFToken } from "@/shared/services/csrf/csrf-protection";
import { adminAuth } from "@/shared/services/firebase/admin";

const mockAuthResult = {
  user: {
    id: "test-user-id",
    firebaseUid: "test-user-uid",
    email: "test@example.com",
    name: "Test User",
    role: "user",
    isActive: true,
    isDeleted: false,
    timezone: "UTC",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  userId: "test-user-uid",
  firebaseUser: {
    uid: "test-user-uid",
    email: "test@example.com",
    stripeRole: "basic",
  },
};

describe("API Health and Calculator Integration Tests", () => {
  beforeEach(() => {
    (requireAuth as any).mockClear?.();
    (requireCSRFToken as any).mockResolvedValue?.(true);
    adminAuth.verifyIdToken.mockResolvedValue?.({
      uid: "test-user-uid",
    } as any);
    // Default: allow auth so tests that need it can override
    (requireAuth as any).mockResolvedValue(mockAuthResult);
  });

  describe("GET /api/live", () => {
    test("returns 200 with alive: true and process details", async () => {
      const request = new NextRequest("http://localhost:3000/api/live", {
        method: "GET",
      });
      const response = await LiveGET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.alive).toBe(true);
      expect(data.timestamp).toBeDefined();
      expect(data.uptime).toBeDefined();
      expect(data.response_time_ms).toBeDefined();
    });
  });

  describe("POST /api/calculator/calculate", () => {
    test("rejects unauthenticated request with 401", async () => {
      (requireAuth as any).mockResolvedValue(
        NextResponse.json({ error: "Authentication required" }, { status: 401 })
      );
      const request = new NextRequest(
        "http://localhost:3000/api/calculator/calculate",
        {
          method: "POST",
          body: JSON.stringify({
            type: "mortgage",
            inputs: {
              loanAmount: 200000,
              interestRate: 5,
              loanTerm: 30,
            },
          }),
        }
      );
      const response = await CalculatorCalculatePOST(request);
      const data = await response.json();
      expect(response.status).toBe(401);
      expect(data.error).toBeDefined();
    });

    test("returns 200 and calculation result for valid mortgage request", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/calculator/calculate",
        {
          method: "POST",
          headers: { Authorization: "Bearer test-token" },
          body: JSON.stringify({
            type: "mortgage",
            inputs: {
              loanAmount: 200000,
              interestRate: 5,
              loanTerm: 30,
            },
          }),
        }
      );
      const response = await CalculatorCalculatePOST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data).toBeDefined();
      expect(data.data.type).toBe("mortgage");
      expect(data.data.results).toBeDefined();
      expect(data.data.results.monthlyPayment).toBeGreaterThan(0);
      expect(data.data.results.amortizationSchedule).toBeDefined();
    });

    test("returns 400 for invalid calculation type", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/calculator/calculate",
        {
          method: "POST",
          headers: { Authorization: "Bearer test-token" },
          body: JSON.stringify({
            type: "invalid",
            inputs: {},
          }),
        }
      );
      const response = await CalculatorCalculatePOST(request);
      expect(response.status).toBe(400);
    });

    test("returns 400 for invalid mortgage inputs", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/calculator/calculate",
        {
          method: "POST",
          headers: { Authorization: "Bearer test-token" },
          body: JSON.stringify({
            type: "mortgage",
            inputs: {
              loanAmount: -1,
              interestRate: 5,
              loanTerm: 30,
            },
          }),
        }
      );
      const response = await CalculatorCalculatePOST(request);
      expect(response.status).toBe(400);
    });
  });
});
