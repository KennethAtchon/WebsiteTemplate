/**
 * Calculator Permissions Utility
 * 
 * Centralized permission checking for calculator access.
 * This ensures consistent permission enforcement across the entire application.
 * 
 * DESIGN PATTERN: Single Source of Truth for Permissions
 * - All calculator access rules defined in one place (calculator.constants.ts)
 * - Used by both frontend and backend
 * - Prevents permission inconsistencies
 * - If a calculator has null tier requirement, it's free (not gated)
 */

import { SubscriptionTier } from '@/shared/constants/subscription.constants';
import { getTierConfig } from '@/shared/constants/subscription.constants';
import {
  CALCULATOR_TIER_REQUIREMENTS,
  type CalculationType,
  isCalculatorFree as isCalculatorFreeFromConfig,
  getCalculatorsForTier,
} from '@/features/calculator/constants/calculator.constants';

// Re-export for backward compatibility
export { CALCULATOR_TIER_REQUIREMENTS };
export type { CalculationType as CalculatorType };

/**
 * Get the required tier for a calculator type
 * Returns null if the calculator is free (not gated)
 */
export function getRequiredTierForCalculator(
  calculatorType: CalculationType
): SubscriptionTier | null {
  return CALCULATOR_TIER_REQUIREMENTS[calculatorType];
}

/**
 * Check if a calculator is free (not gated)
 */
export function isCalculatorFree(calculatorType: CalculationType): boolean {
  return isCalculatorFreeFromConfig(calculatorType);
}

/**
 * Check if a user tier has access to a calculator type
 * This is the authoritative permission check function
 */
export function hasCalculatorAccess(
  userTier: SubscriptionTier | null | undefined,
  calculatorType: CalculationType
): boolean {
  const requiredTier = CALCULATOR_TIER_REQUIREMENTS[calculatorType];
  
  // If no tier requirement (null), calculator is free
  if (requiredTier === null) {
    return true;
  }

  // If calculator is gated but user has no tier, no access
  if (!userTier) {
    return false;
  }

  // Check if user's tier meets the requirement using tier hierarchy
  return hasTierAccess(userTier, requiredTier);
}

/**
 * Check if user has access to a specific tier level
 * Uses tier hierarchy: Enterprise > Pro > Basic
 */
export function hasTierAccess(
  userTier: SubscriptionTier | null | undefined,
  requiredTier: SubscriptionTier
): boolean {
  if (!userTier) {
    return false;
  }

  const tierHierarchy: Record<SubscriptionTier, number> = {
    basic: 1,
    pro: 2,
    enterprise: 3,
  };

  const userLevel = tierHierarchy[userTier];
  const requiredLevel = tierHierarchy[requiredTier];

  return userLevel >= requiredLevel;
}

/**
 * Get all calculators accessible to a user tier
 */
export function getAccessibleCalculators(
  userTier: SubscriptionTier | null | undefined
): CalculationType[] {
  if (!userTier) {
    // Return only free calculators
    return (Object.keys(CALCULATOR_TIER_REQUIREMENTS) as CalculationType[]).filter(
      (calc) => isCalculatorFree(calc)
    );
  }
  
  return getCalculatorsForTier(userTier);
}

