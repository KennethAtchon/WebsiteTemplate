/**
 * Subscription Tier Constants and Configuration
 * 
 * Defines the three subscription tiers (Basic, Pro, Enterprise) with their
 * features, pricing, and Stripe price IDs.
 */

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

export const SUBSCRIPTION_TIER_CONFIG: Record<SubscriptionTier, SubscriptionTierConfig> = {
  [SUBSCRIPTION_TIERS.BASIC]: {
    name: 'Basic',
    price: 9.99,
    billingCycle: 'monthly',
    features: {
      maxCalculationsPerMonth: 50,
      calculationTypes: ['mortgage', 'loan'],
      exportFormats: ['pdf'],
      supportLevel: 'email',
      apiAccess: false,
      customBranding: false,
    },
    stripePriceId: '', // TODO: Replace with actual price ID from Stripe Dashboard (e.g., 'price_1ABC123...')
  },
  [SUBSCRIPTION_TIERS.PRO]: {
    name: 'Pro',
    price: 29.99,
    billingCycle: 'monthly',
    features: {
      maxCalculationsPerMonth: 500,
      calculationTypes: ['mortgage', 'loan', 'investment', 'retirement'],
      exportFormats: ['pdf', 'excel', 'csv'],
      supportLevel: 'priority',
      apiAccess: true,
      customBranding: false,
    },
    stripePriceId: '', // TODO: Replace with actual price ID from Stripe Dashboard (e.g., 'price_1XYZ789...')
  },
  [SUBSCRIPTION_TIERS.ENTERPRISE]: {
    name: 'Enterprise',
    price: 99.99,
    billingCycle: 'monthly',
    features: {
      maxCalculationsPerMonth: -1, // unlimited
      calculationTypes: ['mortgage', 'loan', 'investment', 'retirement', 'custom'],
      exportFormats: ['pdf', 'excel', 'csv', 'api'],
      supportLevel: 'dedicated',
      apiAccess: true,
      customBranding: true,
    },
    stripePriceId: '', // TODO: Replace with actual price ID from Stripe Dashboard (e.g., 'price_1DEF456...')
  },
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

