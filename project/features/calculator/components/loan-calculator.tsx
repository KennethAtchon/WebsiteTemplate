/**
 * Loan Calculator Component
 *
 * Calculator for loan payments and amortization.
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
  LoanInputs,
  LoanResult,
  AmortizationScheduleEntry,
} from "../types/calculator.types";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Loader2, Calculator } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";

export function LoanCalculator() {
  const t = useTranslations();
  const { role } = useSubscription();
  const {
    calculate,
    isLoading,
    error: calcError,
    usageLimitReached,
  } = useCalculator();
  const [inputs, setInputs] = useState<LoanInputs>({
    principal: 0,
    interestRate: 0,
    term: 0,
  });
  const [result, setResult] = useState<LoanResult | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Memoize validation function
  const validateInputs = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (inputs.principal <= 0) {
      newErrors.principal = t("calculator.loan.error.principal");
    }
    if (inputs.interestRate <= 0 || inputs.interestRate > 100) {
      newErrors.interestRate = t("calculator.loan.error.interest.rate");
    }
    if (inputs.term <= 0) {
      newErrors.term = t("calculator.loan.error.term");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [inputs, t]);

  // Memoize calculate handler
  const handleCalculate = useCallback(async () => {
    if (!validateInputs()) {
      return;
    }

    const calculationResult = await calculate("loan", inputs);
    if (calculationResult) {
      setResult(calculationResult.results as LoanResult);
    }
  }, [inputs, validateInputs, calculate]);

  // Memoize input change handlers
  const handlePrincipalChange = useCallback(
    (value: number) => setInputs((prev) => ({ ...prev, principal: value })),
    []
  );

  const handleInterestRateChange = useCallback(
    (value: number) => setInputs((prev) => ({ ...prev, interestRate: value })),
    []
  );

  const handleTermChange = useCallback(
    (value: number) => setInputs((prev) => ({ ...prev, term: value })),
    []
  );

  // Memoize payment schedule preview
  const paymentSchedulePreview = useMemo(
    () => result?.amortizationSchedule?.slice(0, 12) || [],
    [result?.amortizationSchedule]
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            {t("calculator.loan.title")}
          </CardTitle>
          <CardDescription>{t("calculator.loan.description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <CalculatorInput
              label={t("calculator.loan.principal")}
              name="principal"
              value={inputs.principal}
              onChange={handlePrincipalChange}
              type="currency"
              prefix="$"
              required
              error={errors.principal}
            />
            <CalculatorInput
              label={t("calculator.mortgage.interest.rate")}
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
              label={t("calculator.loan.term")}
              name="term"
              value={inputs.term}
              onChange={handleTermChange}
              suffix={t("calculator.months")}
              required
              min={1}
              error={errors.term}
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
                {t(
                  "common.you.have.reached.your.monthly.calculation.limit.please.upgra"
                )}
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
                {t("calculator.mortgage.calculating")}
              </>
            ) : (
              t("calculator.loan.calculate")
            )}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>{t("calculator.mortgage.results")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <p className="text-sm text-muted-foreground">
                  {t("calculator.loan.monthly.payment")}
                </p>
                <p className="text-2xl font-bold">
                  $
                  {result.monthlyPayment.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  {t("calculator.loan.total.payment")}
                </p>
                <p className="text-xl font-semibold">
                  $
                  {result.totalPayment.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  {t("calculator.mortgage.total.interest")}
                </p>
                <p className="text-xl font-semibold">
                  $
                  {result.totalInterest.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>

            {result.amortizationSchedule &&
              result.amortizationSchedule.length > 0 && (
                <div className="mt-6">
                  <h3 className="mb-4 text-lg font-semibold">
                    {t("calculator.loan.amortization.schedule")}
                  </h3>
                  <div className="max-h-96 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>
                            {t("calculator.mortgage.amortization.month")}
                          </TableHead>
                          <TableHead>
                            {t("calculator.mortgage.amortization.payment")}
                          </TableHead>
                          <TableHead>
                            {t("calculator.mortgage.amortization.principal")}
                          </TableHead>
                          <TableHead>
                            {t("calculator.mortgage.amortization.interest")}
                          </TableHead>
                          <TableHead>
                            {t("calculator.mortgage.amortization.balance")}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paymentSchedulePreview.map(
                          (entry: AmortizationScheduleEntry) => (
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
                                {entry.remainingBalance.toLocaleString(
                                  "en-US",
                                  {
                                    minimumFractionDigits: 2,
                                  }
                                )}
                              </TableCell>
                            </TableRow>
                          )
                        )}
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
