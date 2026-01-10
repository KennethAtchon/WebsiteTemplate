/**
 * Calculator Hook
 *
 * React hook for managing calculator state, performing calculations,
 * and tracking usage with subscription validation.
 */

// External packages
import { useState, useCallback, useEffect, startTransition, useMemo } from "react";
import useSWR from "swr";
import { mutate } from "swr";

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
import { useSWRFetcher } from "@/shared/hooks/use-swr-fetcher";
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
  const fetcher = useSWRFetcher();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { role, isLoading: subscriptionLoading } = useSubscription();
  const [canUseCalculator, setCanUseCalculator] = useState(false);
  const [usageLimitReached, setUsageLimitReached] = useState(false);

  // Fetch usage stats with SWR - automatic caching and background revalidation
  const {
    data: usageStatsData,
    error: usageStatsError,
    mutate: mutateUsageStats,
  } = useSWR<{
    currentUsage: number;
    usageLimit: number | null;
    percentageUsed: number;
  }>(
    user && !subscriptionLoading && role ? "/api/calculator/usage" : null,
    fetcher as (url: string) => Promise<{
      currentUsage: number;
      usageLimit: number | null;
      percentageUsed: number;
    }>,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      // Don't automatically revalidate - we'll invalidate manually after calculations
      revalidateIfStale: false,
    }
  );

  // Extract usage stats from SWR response
  const usageStats = useMemo(() => {
    if (!usageStatsData) return null;
    return {
      currentUsage: usageStatsData.currentUsage,
      usageLimit: usageStatsData.usageLimit,
      percentageUsed: usageStatsData.percentageUsed,
    };
  }, [usageStatsData]);

  // Update access state based on usage stats
  useEffect(() => {
    if (!user || subscriptionLoading) {
      setCanUseCalculator(false);
      setUsageLimitReached(false);
      return;
    }

    if (!role) {
      setCanUseCalculator(false);
      setUsageLimitReached(false);
      return;
    }

    if (usageStatsError) {
      debugLog.error(
        "Error fetching calculator usage stats",
        {
          service: "use-calculator",
          operation: "fetchUsageStats",
        },
        usageStatsError
      );
      // Allow usage if stats check fails
      setCanUseCalculator(true);
      setUsageLimitReached(false);
      return;
    }

    if (usageStatsData) {
      const limitReached = usageStatsData.percentageUsed >= 100;
      setCanUseCalculator(true);
      setUsageLimitReached(limitReached);
    }
  }, [user, role, subscriptionLoading, usageStatsData, usageStatsError]);

  // Check access function for programmatic access checks
  const checkAccess = useCallback(async (): Promise<{
    canUse: boolean;
    limitReached: boolean;
  }> => {
    if (!user || subscriptionLoading) {
      return { canUse: false, limitReached: false };
    }

    if (!role) {
      return { canUse: false, limitReached: false };
    }

    // Revalidate usage stats to get latest data
    await mutateUsageStats();

    if (usageStatsData) {
      const limitReached = usageStatsData.percentageUsed >= 100;
      return { canUse: true, limitReached };
    }

    return { canUse: true, limitReached: false };
  }, [user, role, subscriptionLoading, usageStatsData, mutateUsageStats]);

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

        // Invalidate SWR cache for usage stats and history after calculation
        // This ensures all components showing usage data get updated
        mutate("/api/calculator/usage");
        mutate(
          (key) =>
            typeof key === "string" && key.includes("/api/calculator/history")
        );

        // Also trigger local revalidation
        await mutateUsageStats();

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
