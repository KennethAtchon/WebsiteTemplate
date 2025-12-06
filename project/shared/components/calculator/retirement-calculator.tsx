/**
 * Retirement Calculator Component
 *
 * Calculator for retirement readiness and planning.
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
import { useCalculator } from "@/features/calculator/hooks/use-calculator";
import { useSubscription } from "@/features/subscriptions/hooks/use-subscription";
import {
  RetirementInputs,
  RetirementResult,
} from "@/features/calculator/types/calculator.types";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Loader2, Target } from "lucide-react";
import { CheckCircle2, XCircle, AlertCircle } from "lucide-react";

export function RetirementCalculator() {
  const { role } = useSubscription();
  const {
    calculate,
    isLoading,
    error: calcError,
    usageLimitReached,
  } = useCalculator();
  const [inputs, setInputs] = useState<RetirementInputs>({
    currentAge: 0,
    retirementAge: 0,
    currentSavings: 0,
    monthlyContribution: 0,
    annualReturnRate: 0,
    expectedRetirementSpending: 0,
    lifeExpectancy: 85,
  });
  const [result, setResult] = useState<RetirementResult | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Memoize validation function
  const validateInputs = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (inputs.currentAge <= 0 || inputs.currentAge >= 100) {
      newErrors.currentAge = "Current age must be between 1 and 99";
    }
    if (inputs.retirementAge <= inputs.currentAge) {
      newErrors.retirementAge =
        "Retirement age must be greater than current age";
    }
    if (inputs.currentSavings < 0) {
      newErrors.currentSavings = "Current savings cannot be negative";
    }
    if (inputs.monthlyContribution < 0) {
      newErrors.monthlyContribution = "Monthly contribution cannot be negative";
    }
    if (inputs.annualReturnRate < 0 || inputs.annualReturnRate > 100) {
      newErrors.annualReturnRate = "Return rate must be between 0 and 100";
    }
    if (inputs.expectedRetirementSpending <= 0) {
      newErrors.expectedRetirementSpending =
        "Expected retirement spending must be greater than 0";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [inputs]);

  // Memoize calculate handler
  const handleCalculate = useCallback(async () => {
    if (!validateInputs()) {
      return;
    }

    const calculationResult = await calculate("retirement", inputs);
    if (calculationResult) {
      setResult(calculationResult.results as RetirementResult);
    }
  }, [inputs, validateInputs, calculate]);

  // Memoize recommendations list
  const recommendations = useMemo(
    () => result?.recommendations || [],
    [result?.recommendations]
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Retirement Calculator
          </CardTitle>
          <CardDescription>
            Calculate your retirement readiness and plan for your future
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <CalculatorInput
              label="Current Age"
              name="currentAge"
              value={inputs.currentAge}
              onChange={(value) => setInputs({ ...inputs, currentAge: value })}
              suffix="years"
              required
              min={1}
              max={99}
              error={errors.currentAge}
            />
            <CalculatorInput
              label="Retirement Age"
              name="retirementAge"
              value={inputs.retirementAge}
              onChange={(value) =>
                setInputs({ ...inputs, retirementAge: value })
              }
              suffix="years"
              required
              min={inputs.currentAge + 1}
              error={errors.retirementAge}
            />
            <CalculatorInput
              label="Current Savings"
              name="currentSavings"
              value={inputs.currentSavings}
              onChange={(value) =>
                setInputs({ ...inputs, currentSavings: value })
              }
              type="currency"
              prefix="$"
              min={0}
              error={errors.currentSavings}
            />
            <CalculatorInput
              label="Monthly Contribution"
              name="monthlyContribution"
              value={inputs.monthlyContribution}
              onChange={(value) =>
                setInputs({ ...inputs, monthlyContribution: value })
              }
              type="currency"
              prefix="$"
              required
              min={0}
              error={errors.monthlyContribution}
            />
            <CalculatorInput
              label="Expected Annual Return Rate"
              name="annualReturnRate"
              value={inputs.annualReturnRate}
              onChange={(value) =>
                setInputs({ ...inputs, annualReturnRate: value })
              }
              type="percentage"
              suffix="%"
              required
              min={0}
              max={100}
              error={errors.annualReturnRate}
            />
            <CalculatorInput
              label="Expected Monthly Retirement Spending"
              name="expectedRetirementSpending"
              value={inputs.expectedRetirementSpending}
              onChange={(value) =>
                setInputs({ ...inputs, expectedRetirementSpending: value })
              }
              type="currency"
              prefix="$"
              required
              min={1}
              error={errors.expectedRetirementSpending}
            />
            <CalculatorInput
              label="Life Expectancy"
              name="lifeExpectancy"
              value={inputs.lifeExpectancy || 85}
              onChange={(value) =>
                setInputs({ ...inputs, lifeExpectancy: value })
              }
              suffix="years"
              min={inputs.retirementAge + 1}
              max={120}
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
              "Calculate Retirement Readiness"
            )}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>Retirement Analysis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant={result.isOnTrack ? "default" : "destructive"}>
              <div className="flex items-center gap-2">
                {result.isOnTrack ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5" />
                )}
                <AlertDescription className="font-semibold">
                  {result.isOnTrack
                    ? "You are on track for retirement!"
                    : "You may need to adjust your retirement plan"}
                </AlertDescription>
              </div>
            </Alert>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground">
                  Retirement Savings at Retirement Age
                </p>
                <p className="text-2xl font-bold">
                  $
                  {result.retirementSavings.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Years in Retirement
                </p>
                <p className="text-xl font-semibold">
                  {result.yearsInRetirement} years
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Monthly Retirement Income
                </p>
                <p className="text-xl font-semibold">
                  $
                  {result.monthlyRetirementIncome.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
              {result.shortfall && (
                <div>
                  <p className="text-sm text-muted-foreground">Shortfall</p>
                  <p className="text-xl font-semibold text-destructive">
                    $
                    {result.shortfall.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                    })}
                  </p>
                </div>
              )}
              {result.surplus && (
                <div>
                  <p className="text-sm text-muted-foreground">Surplus</p>
                  <p className="text-xl font-semibold text-green-600">
                    $
                    {result.surplus.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                    })}
                  </p>
                </div>
              )}
            </div>

            {result.recommendations && result.recommendations.length > 0 && (
              <div className="mt-6">
                <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                  <AlertCircle className="h-5 w-5" />
                  Recommendations
                </h3>
                <ul className="space-y-2">
                  {recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary" />
                      <span className="text-sm">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
