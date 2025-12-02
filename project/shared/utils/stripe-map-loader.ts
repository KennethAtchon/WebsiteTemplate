/**
 * Stripe Map Loader
 * 
 * Utility to load and access Stripe product and price mappings from stripe-map.json
 */

import stripeMapData from '@/shared/constants/stripe-map.json';

export interface StripePriceConfig {
  priceId: string;
  amount: number;
}

export interface StripeTierConfig {
  productId: string;
  productName: string;
  gamma_hyperlink: string;
  prices: {
    monthly: StripePriceConfig;
    annual: StripePriceConfig;
  };
}

export interface StripeMap {
  tiers: {
    basic: StripeTierConfig;
    pro: StripeTierConfig;
    enterprise: StripeTierConfig;
  };
}

/**
 * Get the Stripe map data
 */
export function getStripeMap(): StripeMap {
  return stripeMapData as StripeMap;
}

/**
 * Get Stripe configuration for a specific tier
 */
export function getStripeTierConfig(tier: 'basic' | 'pro' | 'enterprise'): StripeTierConfig {
  const map = getStripeMap();
  return map.tiers[tier];
}

/**
 * Get price ID for a tier and billing cycle
 */
export function getStripePriceId(
  tier: 'basic' | 'pro' | 'enterprise',
  billingCycle: 'monthly' | 'annual'
): string {
  const tierConfig = getStripeTierConfig(tier);
  return tierConfig.prices[billingCycle].priceId;
}

/**
 * Get price amount for a tier and billing cycle
 */
export function getStripePriceAmount(
  tier: 'basic' | 'pro' | 'enterprise',
  billingCycle: 'monthly' | 'annual'
): number {
  const tierConfig = getStripeTierConfig(tier);
  return tierConfig.prices[billingCycle].amount;
}

