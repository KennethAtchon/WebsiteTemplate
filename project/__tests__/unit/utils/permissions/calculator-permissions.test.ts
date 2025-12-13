/**
 * Unit tests for Calculator Permissions
 * Tests tier-based access control for calculators
 *
 * For integration tests that test permissions with actual API routes, see:
 * __tests__/integration/api-security.test.ts
 */

import {
  getRequiredTierForCalculator,
  isCalculatorFree,
  hasCalculatorAccess,
  hasTierAccess,
  getAccessibleCalculators,
  CALCULATOR_TIER_REQUIREMENTS,
} from "@/shared/utils/permissions/calculator-permissions";
import { SubscriptionTier } from "@/shared/constants/subscription.constants";
import type { CalculationType } from "@/features/calculator/constants/calculator.constants";

describe("Calculator Permissions - Unit Tests", () => {
  describe("1. Get Required Tier for Calculator", () => {
    it("should return null for free calculators", () => {
      const tier = getRequiredTierForCalculator("mortgage");
      expect(tier).toBeNull();
    });

    it("should return basic tier for loan calculator", () => {
      const tier = getRequiredTierForCalculator("loan");
      expect(tier).toBe("basic");
    });

    it("should return pro tier for investment calculator", () => {
      const tier = getRequiredTierForCalculator("investment");
      expect(tier).toBe("pro");
    });

    it("should return enterprise tier for retirement calculator", () => {
      const tier = getRequiredTierForCalculator("retirement");
      expect(tier).toBe("enterprise");
    });
  });

  describe("2. Is Calculator Free", () => {
    it("should return true for free calculators", () => {
      expect(isCalculatorFree("mortgage")).toBe(true);
    });

    it("should return false for paid calculators", () => {
      expect(isCalculatorFree("loan")).toBe(false);
      expect(isCalculatorFree("investment")).toBe(false);
      expect(isCalculatorFree("retirement")).toBe(false);
    });
  });

  describe("3. Has Calculator Access", () => {
    it("should allow access to free calculators for all users", () => {
      expect(hasCalculatorAccess(null, "mortgage")).toBe(true);
      expect(hasCalculatorAccess("basic", "mortgage")).toBe(true);
      expect(hasCalculatorAccess("pro", "mortgage")).toBe(true);
      expect(hasCalculatorAccess("enterprise", "mortgage")).toBe(true);
    });

    it("should deny access to paid calculators for users without tier", () => {
      expect(hasCalculatorAccess(null, "loan")).toBe(false);
      expect(hasCalculatorAccess(null, "investment")).toBe(false);
      expect(hasCalculatorAccess(null, "retirement")).toBe(false);
    });

    it("should allow basic tier access to loan calculator", () => {
      expect(hasCalculatorAccess("basic", "loan")).toBe(true);
      expect(hasCalculatorAccess("pro", "loan")).toBe(true);
      expect(hasCalculatorAccess("enterprise", "loan")).toBe(true);
    });

    it("should deny basic tier access to investment calculator", () => {
      expect(hasCalculatorAccess("basic", "investment")).toBe(false);
    });

    it("should allow pro tier access to investment calculator", () => {
      expect(hasCalculatorAccess("pro", "investment")).toBe(true);
      expect(hasCalculatorAccess("enterprise", "investment")).toBe(true);
    });

    it("should deny pro tier access to retirement calculator", () => {
      expect(hasCalculatorAccess("basic", "retirement")).toBe(false);
      expect(hasCalculatorAccess("pro", "retirement")).toBe(false);
    });

    it("should allow enterprise tier access to retirement calculator", () => {
      expect(hasCalculatorAccess("enterprise", "retirement")).toBe(true);
    });

    it("should handle undefined user tier", () => {
      expect(hasCalculatorAccess(undefined, "mortgage")).toBe(true);
      expect(hasCalculatorAccess(undefined, "loan")).toBe(false);
    });
  });

  describe("4. Has Tier Access", () => {
    it("should allow basic tier to access basic features", () => {
      expect(hasTierAccess("basic", "basic")).toBe(true);
    });

    it("should deny basic tier access to pro features", () => {
      expect(hasTierAccess("basic", "pro")).toBe(false);
    });

    it("should deny basic tier access to enterprise features", () => {
      expect(hasTierAccess("basic", "enterprise")).toBe(false);
    });

    it("should allow pro tier to access basic and pro features", () => {
      expect(hasTierAccess("pro", "basic")).toBe(true);
      expect(hasTierAccess("pro", "pro")).toBe(true);
    });

    it("should deny pro tier access to enterprise features", () => {
      expect(hasTierAccess("pro", "enterprise")).toBe(false);
    });

    it("should allow enterprise tier to access all features", () => {
      expect(hasTierAccess("enterprise", "basic")).toBe(true);
      expect(hasTierAccess("enterprise", "pro")).toBe(true);
      expect(hasTierAccess("enterprise", "enterprise")).toBe(true);
    });

    it("should deny access for null user tier", () => {
      expect(hasTierAccess(null, "basic")).toBe(false);
      expect(hasTierAccess(null, "pro")).toBe(false);
      expect(hasTierAccess(null, "enterprise")).toBe(false);
    });

    it("should deny access for undefined user tier", () => {
      expect(hasTierAccess(undefined, "basic")).toBe(false);
      expect(hasTierAccess(undefined, "pro")).toBe(false);
      expect(hasTierAccess(undefined, "enterprise")).toBe(false);
    });
  });

  describe("5. Get Accessible Calculators", () => {
    it("should return only free calculators for users without tier", () => {
      const calculators = getAccessibleCalculators(null);
      expect(calculators).toContain("mortgage");
      expect(calculators).not.toContain("loan");
      expect(calculators).not.toContain("investment");
      expect(calculators).not.toContain("retirement");
    });

    it("should return free and basic calculators for basic tier", () => {
      const calculators = getAccessibleCalculators("basic");
      expect(calculators).toContain("mortgage"); // Free
      expect(calculators).toContain("loan"); // Basic
      expect(calculators).not.toContain("investment"); // Pro
      expect(calculators).not.toContain("retirement"); // Enterprise
    });

    it("should return free, basic, and pro calculators for pro tier", () => {
      const calculators = getAccessibleCalculators("pro");
      expect(calculators).toContain("mortgage"); // Free
      expect(calculators).toContain("loan"); // Basic
      expect(calculators).toContain("investment"); // Pro
      expect(calculators).not.toContain("retirement"); // Enterprise
    });

    it("should return all calculators for enterprise tier", () => {
      const calculators = getAccessibleCalculators("enterprise");
      expect(calculators).toContain("mortgage"); // Free
      expect(calculators).toContain("loan"); // Basic
      expect(calculators).toContain("investment"); // Pro
      expect(calculators).toContain("retirement"); // Enterprise
    });

    it("should handle undefined user tier", () => {
      const calculators = getAccessibleCalculators(undefined);
      expect(calculators).toContain("mortgage");
      expect(calculators.length).toBe(1); // Only free calculators
    });
  });

  describe("6. Tier Hierarchy", () => {
    it("should enforce correct tier hierarchy", () => {
      // Enterprise > Pro > Basic
      expect(hasTierAccess("enterprise", "pro")).toBe(true);
      expect(hasTierAccess("enterprise", "basic")).toBe(true);
      expect(hasTierAccess("pro", "basic")).toBe(true);
      expect(hasTierAccess("pro", "enterprise")).toBe(false);
      expect(hasTierAccess("basic", "pro")).toBe(false);
      expect(hasTierAccess("basic", "enterprise")).toBe(false);
    });
  });

  describe("7. Edge Cases", () => {
    it("should handle all calculator types", () => {
      const allTypes: CalculationType[] = [
        "mortgage",
        "loan",
        "investment",
        "retirement",
      ];

      allTypes.forEach((type) => {
        const tier = getRequiredTierForCalculator(type);
        expect(
          tier === null || ["basic", "pro", "enterprise"].includes(tier)
        ).toBe(true);
      });
    });

    it("should consistently check access across all tiers", () => {
      const tiers: (SubscriptionTier | null)[] = [
        null,
        "basic",
        "pro",
        "enterprise",
      ];
      const calculators: CalculationType[] = [
        "mortgage",
        "loan",
        "investment",
        "retirement",
      ];

      tiers.forEach((tier) => {
        calculators.forEach((calc) => {
          const hasAccess = hasCalculatorAccess(tier, calc);
          expect(typeof hasAccess).toBe("boolean");
        });
      });
    });

    it("should return consistent results for same inputs", () => {
      const result1 = hasCalculatorAccess("pro", "investment");
      const result2 = hasCalculatorAccess("pro", "investment");
      expect(result1).toBe(result2);
    });
  });

  describe("8. CALCULATOR_TIER_REQUIREMENTS Export", () => {
    it("should export CALCULATOR_TIER_REQUIREMENTS", () => {
      expect(CALCULATOR_TIER_REQUIREMENTS).toBeDefined();
      expect(typeof CALCULATOR_TIER_REQUIREMENTS).toBe("object");
    });

    it("should have tier requirements for all calculator types", () => {
      expect(CALCULATOR_TIER_REQUIREMENTS.mortgage).toBeNull();
      expect(CALCULATOR_TIER_REQUIREMENTS.loan).toBe("basic");
      expect(CALCULATOR_TIER_REQUIREMENTS.investment).toBe("pro");
      expect(CALCULATOR_TIER_REQUIREMENTS.retirement).toBe("enterprise");
    });
  });
});
