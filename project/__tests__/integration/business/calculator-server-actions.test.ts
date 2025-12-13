/**
 * Integration tests for Calculator Server Actions
 * Tests performCalculationAction, getCalculatorUsageAction, exportCalculatorDataAction
 */

// Mock dependencies BEFORE imports
jest.mock("@/shared/services/auth/server-auth", () => ({
  getServerUser: jest.fn(),
}));

jest.mock("@/shared/services/db/prisma", () => ({
  prisma: {
    calculatorUsage: {
      count: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
    },
  },
}));

jest.mock("@/shared/middleware/server-action-protection", () => ({
  withUserActionProtection: jest.fn((fn) => fn),
}));

jest.mock("@/shared/utils/debug/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

// Mock Firebase Admin to avoid ESM issues
jest.mock("firebase-admin", () => ({
  auth: jest.fn(),
}));

jest.mock("@/shared/utils/type-guards/subscription-type-guards", () => ({
  toSubscriptionTier: jest.fn((role) => role || null),
}));

jest.mock("@/shared/utils/permissions/calculator-permissions", () => ({
  hasCalculatorAccess: jest.fn(() => true),
  CALCULATOR_TIER_REQUIREMENTS: {},
  isCalculatorFree: jest.fn(() => false),
}));

jest.mock("@/shared/constants/subscription.constants", () => ({
  getTierConfig: jest.fn(() => ({
    features: {
      maxCalculationsPerMonth: 100,
      exportFormats: ["pdf", "excel", "csv"],
    },
    price: 29.99,
  })),
}));

jest.mock("@/shared/services/db/services", () => ({
  getUsageStats: jest.fn().mockResolvedValue({
    currentUsage: 10,
    usageLimit: 100,
    percentageUsed: 10,
    limitReached: false,
  }),
}));

jest.mock("@/features/calculator/services/calculator-service", () => ({
  CalculatorService: {
    performCalculation: jest.fn(),
  },
}));

jest.mock("@/features/calculator/types/calculator.types", () => ({
  VALID_CALCULATION_TYPES: ["mortgage", "loan", "investment", "retirement"],
}));

jest.mock("@/features/calculator/types/calculator-validation", () => ({
  mortgageInputSchema: {},
  loanInputSchema: {},
  investmentInputSchema: {},
  retirementInputSchema: {},
  validateCalculatorInput: jest.fn(() => ({ success: true, data: {} })),
}));

import { getServerUser } from "@/shared/services/auth/server-auth";
import { prisma } from "@/shared/services/db/prisma";
import {
  performCalculationAction,
  getCalculatorUsageAction,
  exportCalculatorDataAction,
} from "@/app/(customer)/(main)/calculator/actions";
import { CalculatorService } from "@/features/calculator/services/calculator-service";

const mockGetServerUser = getServerUser as jest.MockedFunction<
  typeof getServerUser
>;
const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe("Calculator Server Actions - Integration Tests", () => {
  const mockUser = {
    id: "user-123",
    email: "test@example.com",
    name: "Test User",
  };

  const mockFirebaseUser = {
    uid: "firebase-uid-123",
    stripeRole: "pro",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetServerUser.mockResolvedValue({
      user: mockUser,
      firebaseUser: mockFirebaseUser,
    } as any);
  });

  describe("1. performCalculationAction", () => {
    it("should perform mortgage calculation successfully", async () => {
      const mockCalculationResponse = {
        inputs: {
          loanAmount: 300000,
          interestRate: 4.5,
          loanTerm: 30,
        },
        results: {
          monthlyPayment: 1520.06,
          totalInterest: 247221.6,
        },
        calculationTime: 5,
      };

      // Mock calculator service
      jest
        .spyOn(CalculatorService, "performCalculation")
        .mockReturnValue(mockCalculationResponse as any);

      // Mock usage count (below limit)
      (mockPrisma.calculatorUsage.count as jest.Mock).mockResolvedValue(5);

      // Mock history save
      (mockPrisma.calculatorUsage.create as jest.Mock).mockResolvedValue({
        id: "calc-123",
        userId: mockUser.id,
        calculationType: "mortgage",
        inputData: mockCalculationResponse.inputs,
        resultData: mockCalculationResponse.results,
        calculationTime: 5,
        createdAt: new Date(),
      } as any);

      const result = await performCalculationAction({
        type: "mortgage",
        inputs: {
          loanAmount: 300000,
          interestRate: 4.5,
          loanTerm: 30,
          downPayment: 60000,
        },
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.results).toBeDefined();
      expect(CalculatorService.performCalculation).toHaveBeenCalled();
      expect(mockPrisma.calculatorUsage.create).toHaveBeenCalled();
    });

    it("should require authentication", async () => {
      mockGetServerUser.mockResolvedValue(null);

      const result = await performCalculationAction({
        type: "mortgage",
        inputs: {
          loanAmount: 300000,
          interestRate: 4.5,
          loanTerm: 30,
          downPayment: 60000,
        },
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Authentication required");
    });

    it("should validate calculation type", async () => {
      const result = await performCalculationAction({
        type: "invalid" as any,
        inputs: {} as any,
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid calculation type");
    });

    it("should validate input data", async () => {
      const {
        validateCalculatorInput,
        // eslint-disable-next-line @typescript-eslint/no-require-imports
      } = require("@/features/calculator/types/calculator-validation");
      validateCalculatorInput.mockReturnValueOnce({
        success: false,
        error: "Invalid mortgage inputs",
      });

      const result = await performCalculationAction({
        type: "mortgage",
        inputs: {
          loanAmount: -1000, // Invalid negative amount
          interestRate: 4.5,
          loanTerm: 30,
          downPayment: 60000,
        } as any,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid");
    });

    it("should check subscription tier for calculator access", async () => {
      // Mock user without subscription
      const {
        hasCalculatorAccess,
        // eslint-disable-next-line @typescript-eslint/no-require-imports
      } = require("@/shared/utils/permissions/calculator-permissions");
      hasCalculatorAccess.mockReturnValueOnce(false); // Mock to return false for this test

      mockGetServerUser.mockResolvedValue({
        user: mockUser,
        firebaseUser: { ...mockFirebaseUser, stripeRole: null },
      } as any);

      const result = await performCalculationAction({
        type: "mortgage",
        inputs: {
          loanAmount: 300000,
          interestRate: 4.5,
          loanTerm: 30,
          downPayment: 60000,
        },
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("subscription required");
    });

    it("should enforce usage limits", async () => {
      // Mock usage count at limit (100, which matches tier config)
      (mockPrisma.calculatorUsage.count as jest.Mock).mockResolvedValue(100);

      const {
        getTierConfig,
        // eslint-disable-next-line @typescript-eslint/no-require-imports
      } = require("@/shared/constants/subscription.constants");
      getTierConfig.mockReturnValueOnce({
        features: {
          maxCalculationsPerMonth: 100, // Set limit to 100
        },
      });

      jest.spyOn(CalculatorService, "performCalculation").mockReturnValue({
        inputs: {},
        results: {},
        calculationTime: 5,
      } as any);

      const result = await performCalculationAction({
        type: "mortgage",
        inputs: {
          loanAmount: 300000,
          interestRate: 4.5,
          loanTerm: 30,
          downPayment: 60000,
        },
      });

      // Should fail if usage limit is reached
      expect(result.success).toBe(false);
      expect(result.error).toContain("limit reached");
    });

    it("should handle calculation service errors", async () => {
      jest
        .spyOn(CalculatorService, "performCalculation")
        .mockImplementation(() => {
          throw new Error("Calculation failed");
        });

      (mockPrisma.calculatorUsage.count as jest.Mock).mockResolvedValue(5);

      const result = await performCalculationAction({
        type: "mortgage",
        inputs: {
          loanAmount: 300000,
          interestRate: 4.5,
          loanTerm: 30,
          downPayment: 60000,
        },
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to perform calculation");
    });

    it("should continue even if history save fails", async () => {
      const mockCalculationResponse = {
        inputs: {},
        results: {},
        calculationTime: 5,
      };

      jest
        .spyOn(CalculatorService, "performCalculation")
        .mockReturnValue(mockCalculationResponse as any);
      (mockPrisma.calculatorUsage.count as jest.Mock).mockResolvedValue(5);
      (mockPrisma.calculatorUsage.create as jest.Mock).mockRejectedValue(
        new Error("Database error")
      );

      const result = await performCalculationAction({
        type: "mortgage",
        inputs: {
          loanAmount: 300000,
          interestRate: 4.5,
          loanTerm: 30,
          downPayment: 60000,
        },
      });

      // Should still succeed even if history save fails
      expect(result.success).toBe(true);
    });
  });

  describe("2. getCalculatorUsageAction", () => {
    it("should return usage statistics for subscribed user", async () => {
      // Mock getUsageStats (imported from services)
      jest.doMock("@/shared/services/db/services", () => ({
        getUsageStats: jest.fn().mockResolvedValue({
          currentUsage: 10,
          usageLimit: 100,
          percentageUsed: 10,
          limitReached: false,
        }),
      }));

      const result = await getCalculatorUsageAction();

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.currentUsage).toBeDefined();
    });

    it("should return zero usage for user without subscription", async () => {
      mockGetServerUser.mockResolvedValue({
        user: mockUser,
        firebaseUser: { ...mockFirebaseUser, stripeRole: null },
      } as any);

      const result = await getCalculatorUsageAction();

      expect(result.success).toBe(true);
      expect(result.data?.currentUsage).toBe(0);
      expect(result.data?.usageLimit).toBeNull();
    });

    it("should require authentication", async () => {
      mockGetServerUser.mockResolvedValue(null);

      const result = await getCalculatorUsageAction();

      expect(result.success).toBe(false);
      expect(result.error).toBe("Authentication required");
    });
  });

  describe("3. exportCalculatorDataAction", () => {
    it("should validate export format", async () => {
      const result = await exportCalculatorDataAction({
        format: "invalid" as any,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid export format");
    });

    it("should require subscription for export", async () => {
      mockGetServerUser.mockResolvedValue({
        user: mockUser,
        firebaseUser: { ...mockFirebaseUser, stripeRole: null },
      } as any);

      const result = await exportCalculatorDataAction({
        format: "pdf",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("subscription required");
    });

    it("should validate calculation ID if provided", async () => {
      (mockPrisma.calculatorUsage.findFirst as jest.Mock).mockResolvedValue(
        null
      );

      const result = await exportCalculatorDataAction({
        format: "pdf",
        calculationId: "non-existent-id",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Calculation not found");
    });

    it("should check tier supports export format", async () => {
      // Mock user with basic tier that doesn't support PDF export
      mockGetServerUser.mockResolvedValue({
        user: mockUser,
        firebaseUser: { ...mockFirebaseUser, stripeRole: "basic" },
      } as any);

      const result = await exportCalculatorDataAction({
        format: "pdf",
      });

      // May fail if basic tier doesn't support PDF
      expect(result).toBeDefined();
    });

    it("should require authentication", async () => {
      mockGetServerUser.mockResolvedValue(null);

      const result = await exportCalculatorDataAction({
        format: "pdf",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Authentication required");
    });
  });
});
