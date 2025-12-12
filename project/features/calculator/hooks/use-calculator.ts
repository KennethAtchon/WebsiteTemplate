/**
 * Calculator Hook
 *
 * React hook for managing calculator state, performing calculations,
 * and tracking usage with subscription validation.
 */

// External packages
import { useState, useCallback, useEffect, startTransition } from "react";

// Features (domain logic)
import { useApp } from "@/shared/contexts/app-context";
import { useSubscription } from "@/features/subscriptions/hooks/use-subscription";
import {
  CalculationType,
  MortgageInputs,
  LoanInputs,
  InvestmentInputs,
  RetirementInputs,
  CalculationResponse,
} from "../types/calculator.types";
import { hasCalculatorAccess } from "@/shared/utils/permissions/calculator-permissions";

// Shared (reusable code)
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { getCalculatorUsageAction } from "@/app/(customer)/(main)/calculator/actions";
import { debugLog } from "@/shared/utils/debug";

interface UseCalculatorResult {
  calculate: (
    type: CalculationType,
    inputs: MortgageInputs | LoanInputs | InvestmentInputs | RetirementInputs
  ) => Promise<CalculationResponse | null>;
  isLoading: boolean;
  error: string | null;
  canUseCalculator: boolean;
  usageLimitReached: boolean;
  usageStats: {
    currentUsage: number;
    usageLimit: number | null;
    percentageUsed: number;
  } | null;
}

export function useCalculator(): UseCalculatorResult {
  const { user } = useApp();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usageStats, setUsageStats] = useState<{
    currentUsage: number;
    usageLimit: number | null;
    percentageUsed: number;
  } | null>(null);

  const { role, isLoading: subscriptionLoading } = useSubscription();
  const [canUseCalculator, setCanUseCalculator] = useState(false);
  const [usageLimitReached, setUsageLimitReached] = useState(false);

  // Check subscription and usage limits
  const checkAccess = useCallback(async (): Promise<{
    canUse: boolean;
    limitReached: boolean;
  }> => {
    if (!user || subscriptionLoading) {
      setCanUseCalculator(false);
      setUsageLimitReached(false);
      return { canUse: false, limitReached: false };
    }

    if (!role) {
      setCanUseCalculator(false);
      setUsageLimitReached(false);
      return { canUse: false, limitReached: false };
    }

    try {
      // Get usage stats from server action
      const result = await getCalculatorUsageAction();

      if (!result.success || !result.data) {
        setCanUseCalculator(true);
        setUsageLimitReached(false);
        return { canUse: true, limitReached: false };
      }

      const statsResponse = result.data;
      setUsageStats({
        currentUsage: statsResponse.currentUsage,
        usageLimit: statsResponse.usageLimit,
        percentageUsed: statsResponse.percentageUsed,
      });

      const limitReached = statsResponse.percentageUsed >= 100;
      setCanUseCalculator(true);
      setUsageLimitReached(limitReached);
      return { canUse: true, limitReached };
    } catch (err) {
      debugLog.error(
        "Error checking calculator access",
        {
          service: "use-calculator",
          operation: "checkAccess",
        },
        err
      );
      // Allow usage if stats check fails
      setCanUseCalculator(true);
      setUsageLimitReached(false);
      return { canUse: true, limitReached: false };
    }
  }, [user, role, subscriptionLoading]);

  // Check access on mount and when user/role changes
  useEffect(() => {
    if (user && !subscriptionLoading) {
      // checkAccess is a callback that sets state, wrap in startTransition
      startTransition(() => {
        checkAccess();
      });
    } else {
      startTransition(() => {
        setCanUseCalculator(false);
        setUsageLimitReached(false);
      });
    }
  }, [user, role, subscriptionLoading, checkAccess]);

  // Perform calculation
  const calculate = useCallback(
    async (
      type: CalculationType,
      inputs: MortgageInputs | LoanInputs | InvestmentInputs | RetirementInputs
    ): Promise<CalculationResponse | null> => {
      if (!user) {
        setError("You must be logged in to use the calculator");
        return null;
      }

      setIsLoading(true);
      setError(null);

      try {
        // Check calculator access using centralized permission system
        if (!hasCalculatorAccess(role, type)) {
          if (!role) {
            setError("You need an active subscription to use this calculator");
            setIsLoading(false);
            return null;
          }

          setError(
            `This calculation type is not available in your ${role} plan. Please upgrade to access this feature.`
          );
          setIsLoading(false);
          return null;
        }

        // Check access and usage limits using checkAccess function
        const accessCheck = await checkAccess();
        if (!accessCheck.canUse) {
          setError("You do not have access to use the calculator");
          setIsLoading(false);
          return null;
        }

        if (accessCheck.limitReached && role) {
          setError(
            "You have reached your monthly calculation limit. Please upgrade your plan or wait for the next billing cycle."
          );
          setIsLoading(false);
          return null;
        }

        // Perform calculation via API (single source of truth)
        const result = await authenticatedFetchJson<CalculationResponse>(
          "/api/calculator/calculate",
          {
            method: "POST",
            body: JSON.stringify({
              type,
              inputs,
            }),
          }
        );

        if (!result) {
          setError("Failed to perform calculation");
          setIsLoading(false);
          return null;
        }

        // Update local usage stats after calculation
        await checkAccess();

        setIsLoading(false);
        return result;
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "An error occurred during calculation";
        setError(errorMessage);
        setIsLoading(false);
        debugLog.error(
          "Error performing calculation",
          {
            service: "use-calculator",
            operation: "calculate",
          },
          err
        );
        return null;
      }
    },
    [user, role, checkAccess]
  );

  return {
    calculate,
    isLoading,
    error,
    canUseCalculator,
    usageLimitReached,
    usageStats,
  };
}
