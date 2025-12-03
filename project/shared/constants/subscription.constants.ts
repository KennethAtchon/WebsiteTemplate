/**
 * Subscription Tier Constants and Configuration
 * 
 * Defines the three subscription tiers (Basic, Pro, Enterprise) with their
 * features, pricing, and Stripe price IDs.
 */

import { getStripePriceId, getStripePriceAmount } from '@/shared/utils/stripe-map-loader';

export const SUBSCRIPTION_TIERS = {
  BASIC: 'basic',
  PRO: 'pro',
  ENTERPRISE: 'enterprise',
} as const;

export type SubscriptionTier = typeof SUBSCRIPTION_TIERS[keyof typeof SUBSCRIPTION_TIERS];

export type SubscriptionStatus = 
  | 'active' 
  | 'canceled' 
  | 'past_due' 
  | 'trialing' 
  | 'incomplete' 
  | 'incomplete_expired';

export interface SubscriptionTierFeatures {
  maxCalculationsPerMonth: number; // -1 means unlimited
  calculationTypes: string[];
  exportFormats: string[];
  supportLevel: 'email' | 'priority' | 'dedicated';
  apiAccess: boolean;
  customBranding: boolean;
}

export interface SubscriptionTierConfig {
  name: string;
  price: number;
  billingCycle: 'monthly' | 'annual';
  features: SubscriptionTierFeatures;
  stripePriceId: string;
}

// Base tier configurations with features (pricing comes from stripe.constants.ts)
const BASE_TIER_FEATURES: Record<SubscriptionTier, SubscriptionTierFeatures> = {
  [SUBSCRIPTION_TIERS.BASIC]: {
    maxCalculationsPerMonth: 50,
    calculationTypes: ['mortgage', 'loan'],
    exportFormats: ['pdf'],
    supportLevel: 'email',
    apiAccess: false,
    customBranding: false,
  },
  [SUBSCRIPTION_TIERS.PRO]: {
    maxCalculationsPerMonth: 500,
    calculationTypes: ['mortgage', 'loan', 'investment', 'retirement'],
    exportFormats: ['pdf', 'excel', 'csv'],
    supportLevel: 'priority',
    apiAccess: true,
    customBranding: false,
  },
  [SUBSCRIPTION_TIERS.ENTERPRISE]: {
    maxCalculationsPerMonth: -1, // unlimited
    calculationTypes: ['mortgage', 'loan', 'investment', 'retirement', 'custom'],
    exportFormats: ['pdf', 'excel', 'csv', 'api'],
    supportLevel: 'dedicated',
    apiAccess: true,
    customBranding: true,
  },
};

// Tier names
const TIER_NAMES: Record<SubscriptionTier, string> = {
  [SUBSCRIPTION_TIERS.BASIC]: 'Basic',
  [SUBSCRIPTION_TIERS.PRO]: 'Pro',
  [SUBSCRIPTION_TIERS.ENTERPRISE]: 'Enterprise',
};

/**
 * Get subscription tier configuration for a specific billing cycle
 */
export function getTierConfig(
  tier: SubscriptionTier,
  billingCycle: 'monthly' | 'annual' = 'monthly'
): SubscriptionTierConfig {
  return {
    name: TIER_NAMES[tier],
    price: getStripePriceAmount(tier, billingCycle),
    billingCycle,
    features: BASE_TIER_FEATURES[tier],
    stripePriceId: getStripePriceId(tier, billingCycle),
  };
}

/**
 * Get subscription tier configuration (defaults to monthly for backward compatibility)
 * @deprecated Use getTierConfig(tier, billingCycle) instead
 */
export const SUBSCRIPTION_TIER_CONFIG: Record<SubscriptionTier, SubscriptionTierConfig> = {
  [SUBSCRIPTION_TIERS.BASIC]: getTierConfig(SUBSCRIPTION_TIERS.BASIC, 'monthly'),
  [SUBSCRIPTION_TIERS.PRO]: getTierConfig(SUBSCRIPTION_TIERS.PRO, 'monthly'),
  [SUBSCRIPTION_TIERS.ENTERPRISE]: getTierConfig(SUBSCRIPTION_TIERS.ENTERPRISE, 'monthly'),
} as const;

/**
 * Get subscription tier configuration
 */
export function getTierConfig(tier: SubscriptionTier): SubscriptionTierConfig {
  return SUBSCRIPTION_TIER_CONFIG[tier];
}

/**
 * Check if a tier has access to a specific calculation type
 */
export function tierHasCalculationType(tier: SubscriptionTier, calculationType: string): boolean {
  const config = getTierConfig(tier);
  return config.features.calculationTypes.includes(calculationType);
}

/**
 * Check if a tier has access to a specific export format
 */
export function tierHasExportFormat(tier: SubscriptionTier, format: string): boolean {
  const config = getTierConfig(tier);
  return config.features.exportFormats.includes(format);
}

/**
 * Check if usage limit is reached
 */
export function isUsageLimitReached(
  usageCount: number,
  usageLimit: number | null
): boolean {
  if (usageLimit === null || usageLimit === -1) {
    return false; // Unlimited
  }
  return usageCount >= usageLimit;
}

