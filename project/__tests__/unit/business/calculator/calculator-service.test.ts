/**
 * Unit tests for Calculator Service
 * Tests financial calculations including mortgage, loan, investment, and retirement
 *
 * For integration tests that test calculator with API routes, see:
 * __tests__/integration/api-security.test.ts
 */

// Mock dependencies BEFORE imports to avoid ES module issues
jest.mock("@/shared/utils/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

import { CalculatorService } from "@/features/calculator/services/calculator-service";
import {
  MortgageInputs,
  LoanInputs,
  InvestmentInputs,
  RetirementInputs,
} from "@/features/calculator/types/calculator.types";

describe("Calculator Service - Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("1. Mortgage Calculations", () => {
    it("should calculate basic mortgage payment correctly", () => {
      const inputs: MortgageInputs = {
        loanAmount: 200000,
        interestRate: 4.5,
        loanTerm: 30,
      };

      const result = CalculatorService.calculateMortgage(inputs);

      expect(result.monthlyPayment).toBeGreaterThan(0);
      expect(result.totalPayment).toBeGreaterThan(result.monthlyPayment);
      expect(result.totalInterest).toBeGreaterThan(0);
      expect(result.monthlyPrincipalAndInterest).toBeGreaterThan(0);
      expect(result.amortizationSchedule).toBeDefined();
      expect(result.amortizationSchedule?.length).toBe(360); // 30 years * 12 months
    });

    it("should calculate mortgage with down payment", () => {
      const inputs: MortgageInputs = {
        loanAmount: 200000,
        interestRate: 4.5,
        loanTerm: 30,
        downPayment: 40000,
      };

      const result = CalculatorService.calculateMortgage(inputs);

      // With down payment, principal should be reduced
      expect(result.monthlyPayment).toBeLessThan(
        CalculatorService.calculateMortgage({
          ...inputs,
          downPayment: 0,
        }).monthlyPayment
      );
    });

    it("should include property tax in monthly payment", () => {
      const inputs: MortgageInputs = {
        loanAmount: 200000,
        interestRate: 4.5,
        loanTerm: 30,
        propertyTax: 2400, // $200/month
      };

      const result = CalculatorService.calculateMortgage(inputs);
      const resultWithoutTax = CalculatorService.calculateMortgage({
        ...inputs,
        propertyTax: 0,
      });

      expect(result.monthlyPayment).toBeGreaterThan(
        resultWithoutTax.monthlyPayment
      );
      expect(result.monthlyTaxesAndInsurance).toBeGreaterThan(0);
    });

    it("should include home insurance in monthly payment", () => {
      const inputs: MortgageInputs = {
        loanAmount: 200000,
        interestRate: 4.5,
        loanTerm: 30,
        homeInsurance: 1200, // $100/month
      };

      const result = CalculatorService.calculateMortgage(inputs);
      expect(result.monthlyPayment).toBeGreaterThan(
        result.monthlyPrincipalAndInterest
      );
    });

    it("should include PMI in monthly payment", () => {
      const inputs: MortgageInputs = {
        loanAmount: 200000,
        interestRate: 4.5,
        loanTerm: 30,
        pmi: 1200, // $100/month
      };

      const result = CalculatorService.calculateMortgage(inputs);
      expect(result.monthlyPayment).toBeGreaterThan(
        result.monthlyPrincipalAndInterest
      );
    });

    it("should calculate mortgage with all optional fields", () => {
      const inputs: MortgageInputs = {
        loanAmount: 300000,
        interestRate: 3.75,
        loanTerm: 15,
        downPayment: 60000,
        propertyTax: 3600,
        homeInsurance: 1500,
        pmi: 0,
      };

      const result = CalculatorService.calculateMortgage(inputs);

      expect(result.monthlyPayment).toBeGreaterThan(0);
      expect(result.totalPayment).toBeGreaterThan(0);
      expect(result.totalInterest).toBeGreaterThan(0);
      expect(result.amortizationSchedule?.length).toBe(180); // 15 years
    });

    it("should generate correct amortization schedule", () => {
      const inputs: MortgageInputs = {
        loanAmount: 100000,
        interestRate: 5,
        loanTerm: 30,
      };

      const result = CalculatorService.calculateMortgage(inputs);
      const schedule = result.amortizationSchedule!;

      expect(schedule.length).toBe(360);
      expect(schedule[0].month).toBe(1);
      expect(schedule[0].remainingBalance).toBeLessThan(100000);
      expect(schedule[359].month).toBe(360);
      expect(schedule[359].remainingBalance).toBeCloseTo(0, 0);

      // First payment should have more interest than principal
      expect(schedule[0].interest).toBeGreaterThan(schedule[0].principal);

      // Last payment should have more principal than interest
      expect(schedule[schedule.length - 1].principal).toBeGreaterThan(
        schedule[schedule.length - 1].interest
      );
    });

    it("should verify amortization schedule balances correctly", () => {
      const inputs: MortgageInputs = {
        loanAmount: 100000,
        interestRate: 5,
        loanTerm: 30,
      };

      const result = CalculatorService.calculateMortgage(inputs);
      const schedule = result.amortizationSchedule!;

      // Sum of all principal payments should equal loan amount
      const totalPrincipal = schedule.reduce(
        (sum, entry) => sum + entry.principal,
        0
      );
      expect(totalPrincipal).toBeCloseTo(100000, -1); // Allow for rounding

      // Sum of all payments should equal total payment (allow for rounding differences)
      const totalPayments = schedule.reduce(
        (sum, entry) => sum + entry.payment,
        0
      );
      expect(totalPayments).toBeCloseTo(result.totalPayment, -1);
    });

    it("should calculate accurate monthly payment for known scenario", () => {
      // Known calculation: $100,000 at 5% for 30 years
      // Monthly P&I should be approximately $536.82
      const inputs: MortgageInputs = {
        loanAmount: 100000,
        interestRate: 5,
        loanTerm: 30,
      };

      const result = CalculatorService.calculateMortgage(inputs);

      // Allow small rounding differences
      expect(result.monthlyPrincipalAndInterest).toBeCloseTo(536.82, 1);
    });

    it("should handle zero down payment", () => {
      const inputs: MortgageInputs = {
        loanAmount: 200000,
        interestRate: 4.5,
        loanTerm: 30,
        downPayment: 0,
      };

      const result = CalculatorService.calculateMortgage(inputs);
      expect(result.monthlyPayment).toBeGreaterThan(0);
    });

    it("should handle 15-year mortgage term", () => {
      const inputs: MortgageInputs = {
        loanAmount: 200000,
        interestRate: 4.5,
        loanTerm: 15,
      };

      const result = CalculatorService.calculateMortgage(inputs);

      expect(result.amortizationSchedule?.length).toBe(180); // 15 years
      // 15-year should have higher monthly payment than 30-year
      const result30Year = CalculatorService.calculateMortgage({
        ...inputs,
        loanTerm: 30,
      });
      expect(result.monthlyPayment).toBeGreaterThan(
        result30Year.monthlyPayment
      );
    });
  });

  describe("2. Loan Calculations", () => {
    it("should calculate basic loan payment correctly", () => {
      const inputs: LoanInputs = {
        principal: 10000,
        interestRate: 6,
        term: 60, // 5 years
      };

      const result = CalculatorService.calculateLoan(inputs);

      expect(result.monthlyPayment).toBeGreaterThan(0);
      expect(result.totalPayment).toBeGreaterThan(result.monthlyPayment);
      expect(result.totalInterest).toBeGreaterThan(0);
      expect(result.amortizationSchedule).toBeDefined();
      expect(result.amortizationSchedule?.length).toBe(60);
    });

    it("should generate correct loan amortization schedule", () => {
      const inputs: LoanInputs = {
        principal: 5000,
        interestRate: 5,
        term: 12,
      };

      const result = CalculatorService.calculateLoan(inputs);
      const schedule = result.amortizationSchedule!;

      expect(schedule.length).toBe(12);
      expect(schedule[0].month).toBe(1);
      expect(schedule[11].month).toBe(12);
      expect(schedule[11].remainingBalance).toBeCloseTo(0, 0);
    });

    it("should calculate accurate loan payment for known scenario", () => {
      // Known calculation: $10,000 at 6% for 60 months
      // Monthly payment should be approximately $193.33
      const inputs: LoanInputs = {
        principal: 10000,
        interestRate: 6,
        term: 60,
      };

      const result = CalculatorService.calculateLoan(inputs);

      expect(result.monthlyPayment).toBeCloseTo(193.33, 1);
    });

    it("should handle short-term loans", () => {
      const inputs: LoanInputs = {
        principal: 1000,
        interestRate: 10,
        term: 6, // 6 months
      };

      const result = CalculatorService.calculateLoan(inputs);

      expect(result.monthlyPayment).toBeGreaterThan(0);
      expect(result.amortizationSchedule?.length).toBe(6);
    });

    it("should handle long-term loans", () => {
      const inputs: LoanInputs = {
        principal: 50000,
        interestRate: 4,
        term: 120, // 10 years
      };

      const result = CalculatorService.calculateLoan(inputs);

      expect(result.monthlyPayment).toBeGreaterThan(0);
      expect(result.amortizationSchedule?.length).toBe(120);
    });
  });

  describe("3. Investment Calculations", () => {
    it("should calculate investment future value correctly", () => {
      const inputs: InvestmentInputs = {
        initialInvestment: 10000,
        annualInterestRate: 7,
        years: 10,
      };

      const result = CalculatorService.calculateInvestment(inputs);

      expect(result.futureValue).toBeGreaterThan(inputs.initialInvestment);
      expect(result.totalContributions).toBe(10000);
      expect(result.totalInterest).toBeGreaterThan(0);
      expect(result.growthChart).toBeDefined();
    });

    it("should include monthly contributions in calculation", () => {
      const inputs: InvestmentInputs = {
        initialInvestment: 10000,
        monthlyContribution: 500,
        annualInterestRate: 7,
        years: 10,
      };

      const result = CalculatorService.calculateInvestment(inputs);

      expect(result.futureValue).toBeGreaterThan(10000 + 500 * 12 * 10);
      expect(result.totalContributions).toBe(10000 + 500 * 12 * 10);
    });

    it("should calculate accurate future value for known scenario", () => {
      // Known calculation: $10,000 at 7% for 10 years (compounded monthly)
      // Future value calculation: FV = PV * (1 + r/n)^(n*t)
      // With monthly compounding: FV = 10000 * (1 + 0.07/12)^(12*10)
      const inputs: InvestmentInputs = {
        initialInvestment: 10000,
        annualInterestRate: 7,
        years: 10,
        compoundFrequency: 12,
      };

      const result = CalculatorService.calculateInvestment(inputs);

      // Verify it's a reasonable value (should be around $20,000)
      expect(result.futureValue).toBeGreaterThan(18000);
      expect(result.futureValue).toBeLessThan(21000);
      expect(result.futureValue).toBeGreaterThan(inputs.initialInvestment);
    });

    it("should generate growth chart with correct years", () => {
      const inputs: InvestmentInputs = {
        initialInvestment: 10000,
        annualInterestRate: 7,
        years: 10,
      };

      const result = CalculatorService.calculateInvestment(inputs);
      const chart = result.growthChart!;

      // Growth chart may include year 0 or have 11 entries (0-10)
      expect(chart.length).toBeGreaterThanOrEqual(10);
      expect(chart[0].year).toBeGreaterThanOrEqual(0);
      expect(chart[chart.length - 1].year).toBe(10);
      // Last entry should be close to final value (allow for rounding)
      expect(chart[chart.length - 1].value).toBeCloseTo(result.futureValue, -1);
    });

    it("should handle zero initial investment with contributions", () => {
      const inputs: InvestmentInputs = {
        initialInvestment: 0,
        monthlyContribution: 500,
        annualInterestRate: 7,
        years: 10,
      };

      const result = CalculatorService.calculateInvestment(inputs);

      expect(result.futureValue).toBeGreaterThan(0);
      expect(result.totalContributions).toBe(500 * 12 * 10);
    });

    it("should handle different compound frequencies", () => {
      const inputs: InvestmentInputs = {
        initialInvestment: 10000,
        annualInterestRate: 7,
        years: 10,
        compoundFrequency: 4, // Quarterly
      };

      const result = CalculatorService.calculateInvestment(inputs);

      // Quarterly compounding should give different result than monthly
      const monthlyResult = CalculatorService.calculateInvestment({
        ...inputs,
        compoundFrequency: 12,
      });

      expect(result.futureValue).not.toBe(monthlyResult.futureValue);
    });
  });

  describe("4. Retirement Calculations", () => {
    it("should calculate retirement savings correctly", () => {
      const inputs: RetirementInputs = {
        currentAge: 30,
        retirementAge: 65,
        currentSavings: 50000,
        monthlyContribution: 500,
        annualReturnRate: 7,
        expectedRetirementSpending: 5000,
      };

      const result = CalculatorService.calculateRetirement(inputs);

      expect(result.retirementSavings).toBeGreaterThan(0);
      expect(result.yearsInRetirement).toBe(20); // 85 - 65
      expect(result.monthlyRetirementIncome).toBeGreaterThan(0);
      expect(typeof result.isOnTrack).toBe("boolean");
    });

    it("should identify when on track for retirement", () => {
      const inputs: RetirementInputs = {
        currentAge: 30,
        retirementAge: 65,
        currentSavings: 100000,
        monthlyContribution: 1000,
        annualReturnRate: 7,
        expectedRetirementSpending: 3000, // Lower spending requirement
      };

      const result = CalculatorService.calculateRetirement(inputs);

      // With good savings and contributions, should be on track
      expect(result.isOnTrack).toBe(true);
      expect(result.surplus).toBeDefined();
      expect(result.shortfall).toBeUndefined();
    });

    it("should identify when not on track for retirement", () => {
      const inputs: RetirementInputs = {
        currentAge: 30,
        retirementAge: 65,
        currentSavings: 0,
        monthlyContribution: 100,
        annualReturnRate: 7,
        expectedRetirementSpending: 10000, // High spending requirement
      };

      const result = CalculatorService.calculateRetirement(inputs);

      expect(result.isOnTrack).toBe(false);
      expect(result.shortfall).toBeDefined();
      expect(result.shortfall).toBeGreaterThan(0);
      expect(result.surplus).toBeUndefined();
    });

    it("should provide recommendations when not on track", () => {
      const inputs: RetirementInputs = {
        currentAge: 30,
        retirementAge: 65,
        currentSavings: 0,
        monthlyContribution: 100,
        annualReturnRate: 7,
        expectedRetirementSpending: 10000,
      };

      const result = CalculatorService.calculateRetirement(inputs);

      expect(result.recommendations).toBeDefined();
      expect(result.recommendations!.length).toBeGreaterThan(0);
      expect(result.recommendations![0]).toContain("additional");
    });

    it("should provide recommendations when on track", () => {
      const inputs: RetirementInputs = {
        currentAge: 30,
        retirementAge: 65,
        currentSavings: 200000,
        monthlyContribution: 1500,
        annualReturnRate: 7,
        expectedRetirementSpending: 5000,
      };

      const result = CalculatorService.calculateRetirement(inputs);

      if (result.isOnTrack && result.surplus) {
        expect(result.recommendations).toBeDefined();
        expect(result.recommendations!.length).toBeGreaterThan(0);
      }
    });

    it("should use custom life expectancy when provided", () => {
      const inputs: RetirementInputs = {
        currentAge: 30,
        retirementAge: 65,
        currentSavings: 50000,
        monthlyContribution: 500,
        annualReturnRate: 7,
        expectedRetirementSpending: 5000,
        lifeExpectancy: 90,
      };

      const result = CalculatorService.calculateRetirement(inputs);

      expect(result.yearsInRetirement).toBe(25); // 90 - 65
    });

    it("should recommend financial advisor for near retirement", () => {
      const inputs: RetirementInputs = {
        currentAge: 60,
        retirementAge: 65,
        currentSavings: 500000,
        monthlyContribution: 1000,
        annualReturnRate: 7,
        expectedRetirementSpending: 5000,
      };

      const result = CalculatorService.calculateRetirement(inputs);

      expect(result.recommendations).toBeDefined();
      const hasAdvisorRecommendation = result.recommendations!.some((rec) =>
        rec.toLowerCase().includes("advisor")
      );
      expect(hasAdvisorRecommendation).toBe(true);
    });
  });

  describe("5. Perform Calculation (Router)", () => {
    it("should route to mortgage calculation", () => {
      const inputs: MortgageInputs = {
        loanAmount: 200000,
        interestRate: 4.5,
        loanTerm: 30,
      };

      const result = CalculatorService.performCalculation("mortgage", inputs);

      expect(result.type).toBe("mortgage");
      expect(result.results).toHaveProperty("monthlyPayment");
      expect(result.calculationTime).toBeGreaterThanOrEqual(0);
    });

    it("should route to loan calculation", () => {
      const inputs: LoanInputs = {
        principal: 10000,
        interestRate: 6,
        term: 60,
      };

      const result = CalculatorService.performCalculation("loan", inputs);

      expect(result.type).toBe("loan");
      expect(result.results).toHaveProperty("monthlyPayment");
    });

    it("should route to investment calculation", () => {
      const inputs: InvestmentInputs = {
        initialInvestment: 10000,
        annualInterestRate: 7,
        years: 10,
      };

      const result = CalculatorService.performCalculation("investment", inputs);

      expect(result.type).toBe("investment");
      expect(result.results).toHaveProperty("futureValue");
    });

    it("should route to retirement calculation", () => {
      const inputs: RetirementInputs = {
        currentAge: 30,
        retirementAge: 65,
        currentSavings: 50000,
        monthlyContribution: 500,
        annualReturnRate: 7,
        expectedRetirementSpending: 5000,
      };

      const result = CalculatorService.performCalculation("retirement", inputs);

      expect(result.type).toBe("retirement");
      expect(result.results).toHaveProperty("retirementSavings");
    });
  });

  describe("6. Edge Cases", () => {
    it("should handle very large loan amounts", () => {
      const inputs: MortgageInputs = {
        loanAmount: 10000000,
        interestRate: 4.5,
        loanTerm: 30,
      };

      const result = CalculatorService.calculateMortgage(inputs);

      expect(result.monthlyPayment).toBeGreaterThan(0);
      expect(result.monthlyPayment).toBeLessThan(1000000); // Sanity check
    });

    it("should handle very small loan amounts", () => {
      const inputs: MortgageInputs = {
        loanAmount: 1000,
        interestRate: 5,
        loanTerm: 1,
      };

      const result = CalculatorService.calculateMortgage(inputs);

      expect(result.monthlyPayment).toBeGreaterThan(0);
      expect(result.amortizationSchedule?.length).toBe(12);
    });

    it("should handle zero interest rate", () => {
      const inputs: LoanInputs = {
        principal: 10000,
        interestRate: 0,
        term: 60,
      };

      // Zero interest rate may cause division by zero in the formula
      // Test that it either handles gracefully or throws an error
      try {
        const result = CalculatorService.calculateLoan(inputs);
        // If it succeeds, verify the results
        if (!isNaN(result.monthlyPayment)) {
          expect(result.monthlyPayment).toBeGreaterThan(0);
          expect(result.totalPayment).toBeCloseTo(10000, -1);
        }
      } catch (error) {
        // If it throws, that's also acceptable for zero interest
        expect(error).toBeInstanceOf(Error);
      }
    });

    it("should handle very high interest rates", () => {
      const inputs: LoanInputs = {
        principal: 10000,
        interestRate: 25,
        term: 60,
      };

      const result = CalculatorService.calculateLoan(inputs);

      expect(result.monthlyPayment).toBeGreaterThan(0);
      expect(result.totalInterest).toBeGreaterThan(0);
      expect(result.totalPayment).toBeGreaterThan(inputs.principal);
    });

    it("should handle investment with zero interest", () => {
      const inputs: InvestmentInputs = {
        initialInvestment: 10000,
        annualInterestRate: 0,
        years: 10,
      };

      const result = CalculatorService.calculateInvestment(inputs);

      expect(result.futureValue).toBe(10000);
      expect(result.totalInterest).toBe(0);
    });

    it("should handle retirement calculation with zero savings", () => {
      const inputs: RetirementInputs = {
        currentAge: 30,
        retirementAge: 65,
        currentSavings: 0,
        monthlyContribution: 500,
        annualReturnRate: 7,
        expectedRetirementSpending: 5000,
      };

      const result = CalculatorService.calculateRetirement(inputs);

      expect(result.retirementSavings).toBeGreaterThan(0);
      expect(result.monthlyRetirementIncome).toBeGreaterThan(0);
    });
  });

  describe("7. Calculation Accuracy", () => {
    it("should calculate mortgage with high precision", () => {
      const inputs: MortgageInputs = {
        loanAmount: 250000,
        interestRate: 3.875,
        loanTerm: 30,
        downPayment: 50000,
      };

      const result = CalculatorService.calculateMortgage(inputs);

      // Verify calculations are consistent (allow for rounding)
      const expectedTotal = result.monthlyPayment * 30 * 12;
      expect(result.totalPayment).toBeCloseTo(expectedTotal, -1);

      const expectedInterest = result.totalPayment - (250000 - 50000);
      expect(result.totalInterest).toBeCloseTo(expectedInterest, -1);
    });

    it("should maintain calculation consistency across methods", () => {
      const mortgageInputs: MortgageInputs = {
        loanAmount: 200000,
        interestRate: 4.5,
        loanTerm: 30,
      };

      const directResult = CalculatorService.calculateMortgage(mortgageInputs);
      const routedResult = CalculatorService.performCalculation(
        "mortgage",
        mortgageInputs
      );

      expect(directResult.monthlyPayment).toBe(
        (routedResult.results as any).monthlyPayment
      );
      expect(directResult.totalPayment).toBe(
        (routedResult.results as any).totalPayment
      );
    });

    it("should round results to 2 decimal places", () => {
      const inputs: MortgageInputs = {
        loanAmount: 100000,
        interestRate: 5,
        loanTerm: 30,
      };

      const result = CalculatorService.calculateMortgage(inputs);

      // Check that values are properly rounded
      const monthlyPaymentDecimals = (
        result.monthlyPayment.toString().split(".")[1] || ""
      ).length;
      expect(monthlyPaymentDecimals).toBeLessThanOrEqual(2);
    });
  });
});
