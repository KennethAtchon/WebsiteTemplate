/**
 * Mortgage Calculator Component
 *
 * Calculator for mortgage payments including principal, interest, taxes, and insurance.
 */

"use client";

import { useState, useMemo, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { CalculatorInput } from "./calculator-input";
import { useCalculator } from "../hooks/use-calculator";
import { useSubscription } from "@/features/subscriptions/hooks/use-subscription";
import {
  MortgageInputs,
  MortgageResult,
} from "../types/calculator.types";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Loader2, Calculator } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";

export function MortgageCalculator() {
  const { role } = useSubscription();
  const {
    calculate,
    isLoading,
    error: calcError,
    usageLimitReached,
  } = useCalculator();
  const [inputs, setInputs] = useState<MortgageInputs>({
    loanAmount: 0,
    interestRate: 0,
    loanTerm: 30,
    downPayment: 0,
    propertyTax: 0,
    homeInsurance: 0,
    pmi: 0,
  });
  const [result, setResult] = useState<MortgageResult | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Memoize validation function
  const validateInputs = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (inputs.loanAmount <= 0) {
      newErrors.loanAmount = "Loan amount must be greater than 0";
    }
    if (inputs.interestRate <= 0 || inputs.interestRate > 100) {
      newErrors.interestRate = "Interest rate must be between 0 and 100";
    }
    if (inputs.loanTerm <= 0) {
      newErrors.loanTerm = "Loan term must be greater than 0";
    }
    if (inputs.downPayment && inputs.downPayment >= inputs.loanAmount) {
      newErrors.downPayment = "Down payment must be less than loan amount";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [inputs]);

  // Memoize calculate handler
  const handleCalculate = useCallback(async () => {
    if (!validateInputs()) {
      return;
    }

    const calculationResult = await calculate("mortgage", inputs);
    if (calculationResult) {
      setResult(calculationResult.results as MortgageResult);
    }
  }, [inputs, validateInputs, calculate]);

  // Memoize amortization schedule display
  const showAmortization = useMemo(
    () =>
      result?.amortizationSchedule && result.amortizationSchedule.length > 0,
    [result?.amortizationSchedule]
  );

  // Memoize first 12 months of amortization schedule
  const amortizationPreview = useMemo(
    () => result?.amortizationSchedule?.slice(0, 12) || [],
    [result?.amortizationSchedule]
  );

  // Memoize input change handlers
  const handleLoanAmountChange = useCallback(
    (value: number) => setInputs((prev) => ({ ...prev, loanAmount: value })),
    []
  );

  const handleInterestRateChange = useCallback(
    (value: number) => setInputs((prev) => ({ ...prev, interestRate: value })),
    []
  );

  const handleLoanTermChange = useCallback(
    (value: number) => setInputs((prev) => ({ ...prev, loanTerm: value })),
    []
  );

  const handleDownPaymentChange = useCallback(
    (value: number) => setInputs((prev) => ({ ...prev, downPayment: value })),
    []
  );

  const handlePropertyTaxChange = useCallback(
    (value: number) => setInputs((prev) => ({ ...prev, propertyTax: value })),
    []
  );

  const handleHomeInsuranceChange = useCallback(
    (value: number) => setInputs((prev) => ({ ...prev, homeInsurance: value })),
    []
  );

  const handlePmiChange = useCallback(
    (value: number) => setInputs((prev) => ({ ...prev, pmi: value })),
    []
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Mortgage Calculator
          </CardTitle>
          <CardDescription>
            Calculate your monthly mortgage payment including principal,
            interest, taxes, and insurance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <CalculatorInput
              label="Loan Amount"
              name="loanAmount"
              value={inputs.loanAmount}
              onChange={handleLoanAmountChange}
              type="currency"
              prefix="$"
              required
              error={errors.loanAmount}
            />
            <CalculatorInput
              label="Interest Rate"
              name="interestRate"
              value={inputs.interestRate}
              onChange={handleInterestRateChange}
              type="percentage"
              suffix="%"
              required
              min={0}
              max={100}
              error={errors.interestRate}
            />
            <CalculatorInput
              label="Loan Term"
              name="loanTerm"
              value={inputs.loanTerm}
              onChange={handleLoanTermChange}
              suffix="years"
              required
              min={1}
              max={50}
              error={errors.loanTerm}
            />
            <CalculatorInput
              label="Down Payment"
              name="downPayment"
              value={inputs.downPayment || 0}
              onChange={handleDownPaymentChange}
              type="currency"
              prefix="$"
              min={0}
            />
            <CalculatorInput
              label="Annual Property Tax"
              name="propertyTax"
              value={inputs.propertyTax || 0}
              onChange={handlePropertyTaxChange}
              type="currency"
              prefix="$"
              min={0}
            />
            <CalculatorInput
              label="Annual Home Insurance"
              name="homeInsurance"
              value={inputs.homeInsurance || 0}
              onChange={(value) =>
                setInputs({ ...inputs, homeInsurance: value })
              }
              type="currency"
              prefix="$"
              min={0}
            />
            <CalculatorInput
              label="Annual PMI"
              name="pmi"
              value={inputs.pmi || 0}
              onChange={handlePmiChange}
              type="currency"
              prefix="$"
              min={0}
            />
          </div>

          {calcError && (
            <Alert variant="destructive">
              <AlertDescription>{calcError}</AlertDescription>
            </Alert>
          )}

          {usageLimitReached && role && (
            <Alert>
              <AlertDescription>
                You have reached your monthly calculation limit. Please upgrade
                your plan to continue.
              </AlertDescription>
            </Alert>
          )}

          <Button
            onClick={handleCalculate}
            disabled={isLoading || usageLimitReached}
            className="w-full"
            size="lg"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Calculating...
              </>
            ) : (
              "Calculate Mortgage Payment"
            )}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>Calculation Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground">Monthly Payment</p>
                <p className="text-2xl font-bold">
                  $
                  {result.monthlyPayment.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Principal & Interest
                </p>
                <p className="text-xl font-semibold">
                  $
                  {result.monthlyPrincipalAndInterest.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Total Payment (30 years)
                </p>
                <p className="text-xl font-semibold">
                  $
                  {result.totalPayment.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Interest</p>
                <p className="text-xl font-semibold">
                  $
                  {result.totalInterest.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>

            {showAmortization && (
              <div className="mt-6">
                <h3 className="mb-4 text-lg font-semibold">
                  Amortization Schedule (First 12 Months)
                </h3>
                <div className="max-h-96 overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Month</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead>Principal</TableHead>
                        <TableHead>Interest</TableHead>
                        <TableHead>Remaining Balance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {amortizationPreview.map((entry) => (
                        <TableRow key={entry.month}>
                          <TableCell>{entry.month}</TableCell>
                          <TableCell>
                            $
                            {entry.payment.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                            })}
                          </TableCell>
                          <TableCell>
                            $
                            {entry.principal.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                            })}
                          </TableCell>
                          <TableCell>
                            $
                            {entry.interest.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                            })}
                          </TableCell>
                          <TableCell>
                            $
                            {entry.remainingBalance.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                            })}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

