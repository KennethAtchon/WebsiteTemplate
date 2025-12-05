/**
 * Calculator Permissions Utility
 * 
 * Centralized permission checking for calculator access.
 * This ensures consistent permission enforcement across the entire application.
 * 
 * DESIGN PATTERN: Single Source of Truth for Permissions
 * - All calculator access rules defined in one place
 * - Used by both frontend and backend
 * - Prevents permission inconsistencies
 * - If a calculator has null tier requirement, it's free (not gated)
 */

import { SubscriptionTier } from '@/shared/constants/subscription.constants';
import { getTierConfig } from '@/shared/constants/subscription.constants';

/**
 * Calculator tier requirements
 * This is the SINGLE SOURCE OF TRUTH for calculator access
 * null = free (not gated), otherwise requires that tier or higher
 */
export const CALCULATOR_TIER_REQUIREMENTS = {
  mortgage: null, // FREE - no subscription required
  loan: 'basic' as SubscriptionTier,
  investment: 'pro' as SubscriptionTier,
  retirement: 'enterprise' as SubscriptionTier,
} as const;

export type CalculatorType = keyof typeof CALCULATOR_TIER_REQUIREMENTS;

/**
 * Get the required tier for a calculator type
 * Returns null if the calculator is free (not gated)
 */
export function getRequiredTierForCalculator(
  calculatorType: CalculatorType
): SubscriptionTier | null {
  return CALCULATOR_TIER_REQUIREMENTS[calculatorType];
}

/**
 * Check if a calculator is free (not gated)
 */
export function isCalculatorFree(calculatorType: CalculatorType): boolean {
  return CALCULATOR_TIER_REQUIREMENTS[calculatorType] === null;
}

/**
 * Check if a user tier has access to a calculator type
 * This is the authoritative permission check function
 */
export function hasCalculatorAccess(
  userTier: SubscriptionTier | null | undefined,
  calculatorType: CalculatorType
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
): CalculatorType[] {
  const calculators: CalculatorType[] = [];

  // Check all calculator types
  (Object.keys(CALCULATOR_TIER_REQUIREMENTS) as CalculatorType[]).forEach((calc) => {
    if (hasCalculatorAccess(userTier, calc)) {
      calculators.push(calc);
    }
  });

  return calculators;
}

