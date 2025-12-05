/**
 * Calculator Hook
 * 
 * React hook for managing calculator state, performing calculations,
 * and tracking usage with subscription validation.
 */

import { useState, useCallback } from 'react';
import { useAuth } from '@/features/auth/components/firebase-provider';
import { CalculatorService } from '../services/calculator-service';
import {
  CalculationType,
  MortgageInputs,
  LoanInputs,
  InvestmentInputs,
  RetirementInputs,
  CalculationResponse,
} from '../types/calculator.types';
import { useSubscription } from '@/features/subscriptions/hooks/use-subscription';
import { tierHasCalculationType } from '@/shared/constants/subscription.constants';
import { authenticatedFetchJson } from '@/shared/services/api/authenticated-fetch';
import { debugLog } from '@/shared/utils/debug';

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
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usageStats, setUsageStats] = useState<{
    currentUsage: number;
    usageLimit: number | null;
    percentageUsed: number;
  } | null>(null);

  const { role, isLoading: subscriptionLoading } = useSubscription();

  // Check subscription and usage limits
  const checkAccess = useCallback(async (): Promise<{
    canUse: boolean;
    limitReached: boolean;
  }> => {
    if (!user || subscriptionLoading) {
      return { canUse: false, limitReached: true };
    }

    if (!role) {
      return { canUse: false, limitReached: true };
    }

    try {
      // Get usage stats from API
      const statsResponse = await authenticatedFetchJson<{
        currentUsage: number;
        usageLimit: number | null;
        percentageUsed: number;
      }>('/api/calculator/usage');

      if (statsResponse) {
        setUsageStats({
          currentUsage: statsResponse.currentUsage,
          usageLimit: statsResponse.usageLimit,
          percentageUsed: statsResponse.percentageUsed,
        });

        const limitReached = statsResponse.percentageUsed >= 100;
        return { canUse: true, limitReached };
      }

      return { canUse: true, limitReached: false };
    } catch (err) {
      debugLog.error('Error checking calculator access', {
        service: 'use-calculator',
        operation: 'checkAccess',
      }, err);
      return { canUse: true, limitReached: false }; // Allow usage if stats check fails
    }
  }, [user, role, subscriptionLoading]);

  // Perform calculation
  const calculate = useCallback(
    async (
      type: CalculationType,
      inputs: MortgageInputs | LoanInputs | InvestmentInputs | RetirementInputs
    ): Promise<CalculationResponse | null> => {
      if (!user) {
        setError('You must be logged in to use the calculator');
        return null;
      }

      setIsLoading(true);
      setError(null);

      try {
        // Mortgage calculator is FREE (no subscription required)
        if (type !== 'mortgage') {
          // Other calculators require subscription
          if (!role) {
            setError('You need an active subscription to use this calculator');
            setIsLoading(false);
            return null;
          }

          // Check if tier has access to this calculation type
          if (!tierHasCalculationType(role, type)) {
            setError(`This calculation type is not available in your ${role} plan. Please upgrade to access this feature.`);
            setIsLoading(false);
            return null;
          }
        }

        // Check usage limit via API
        try {
          const limitCheck = await authenticatedFetchJson<{ limitReached: boolean }>('/api/calculator/usage');
          if (limitCheck?.limitReached) {
            setError('You have reached your monthly calculation limit. Please upgrade your plan or wait for the next billing cycle.');
            setIsLoading(false);
            return null;
          }
        } catch (limitError) {
          // If limit check fails, allow calculation to proceed
          debugLog.warn('Could not check usage limit', {
            service: 'use-calculator',
            operation: 'calculate',
          }, limitError);
        }

        // Perform calculation
        const startTime = Date.now();
        const result = CalculatorService.performCalculation(type, inputs);
        const calculationTime = Date.now() - startTime;

        // Track usage via API
        try {
          await authenticatedFetchJson('/api/calculator/calculate', {
            method: 'POST',
            body: JSON.stringify({
              type,
              inputs,
              results: result.results,
              calculationTime,
            }),
          });

          // Update local usage stats
          try {
            const stats = await authenticatedFetchJson<{
              currentUsage: number;
              usageLimit: number | null;
              percentageUsed: number;
            }>('/api/calculator/usage');
            if (stats) {
              setUsageStats({
                currentUsage: stats.currentUsage,
                usageLimit: stats.usageLimit,
                percentageUsed: stats.percentageUsed,
              });
            }
          } catch (statsError) {
            // Don't fail if stats update fails
            debugLog.warn('Could not update usage stats', {
              service: 'use-calculator',
              operation: 'calculate',
            }, statsError);
          }
        } catch (trackError) {
          debugLog.error('Error tracking calculation usage', {
            service: 'use-calculator',
            operation: 'calculate',
          }, trackError);
          // Don't fail the calculation if tracking fails
        }

        setIsLoading(false);
        return result;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An error occurred during calculation';
        setError(errorMessage);
        setIsLoading(false);
        debugLog.error('Error performing calculation', {
          service: 'use-calculator',
          operation: 'calculate',
        }, err);
        return null;
      }
    },
    [user]
  );

  // Check access on mount and when user changes
  const canUseCalculator = user !== null;
  const usageLimitReached = usageStats?.percentageUsed === 100 || false;

  return {
    calculate,
    isLoading,
    error,
    canUseCalculator,
    usageLimitReached,
    usageStats,
  };
}

