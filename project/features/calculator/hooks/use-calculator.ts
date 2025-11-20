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
import { SubscriptionService } from '@/features/subscriptions/services/subscription-service';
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

  // Check subscription and usage limits
  const checkAccess = useCallback(async (): Promise<{
    canUse: boolean;
    limitReached: boolean;
  }> => {
    if (!user) {
      return { canUse: false, limitReached: true };
    }

    try {
      const subscription = await SubscriptionService.getActiveSubscription(user.uid);
      
      if (!subscription) {
        return { canUse: false, limitReached: true };
      }

      const stats = await SubscriptionService.getUsageStats(user.uid);
      if (stats) {
        setUsageStats({
          currentUsage: stats.currentUsage,
          usageLimit: stats.usageLimit,
          percentageUsed: stats.percentageUsed,
        });
      }

      const limitReached = stats?.isLimitReached ?? false;
      return { canUse: true, limitReached };
    } catch (err) {
      debugLog.error('Error checking calculator access', {
        service: 'use-calculator',
        operation: 'checkAccess',
      }, err);
      return { canUse: false, limitReached: true };
    }
  }, [user]);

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
        // Check subscription access
        const subscription = await SubscriptionService.getActiveSubscription(user.uid);
        if (!subscription) {
          setError('You need an active subscription to use the calculator');
          setIsLoading(false);
          return null;
        }

        // Check if tier has access to this calculation type
        if (!tierHasCalculationType(subscription.tier, type)) {
          setError(`This calculation type is not available in your ${subscription.tier} plan. Please upgrade to access this feature.`);
          setIsLoading(false);
          return null;
        }

        // Check usage limit
        const limitReached = await SubscriptionService.checkUsageLimit(user.uid);
        if (limitReached) {
          setError('You have reached your monthly calculation limit. Please upgrade your plan or wait for the next billing cycle.');
          setIsLoading(false);
          return null;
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
          const stats = await SubscriptionService.getUsageStats(user.uid);
          if (stats) {
            setUsageStats({
              currentUsage: stats.currentUsage,
              usageLimit: stats.usageLimit,
              percentageUsed: stats.percentageUsed,
            });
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

