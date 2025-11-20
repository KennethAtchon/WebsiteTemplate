/**
 * Subscription Service
 * 
 * Service for managing user subscriptions, including creation, updates,
 * cancellations, and usage tracking.
 */

import { prisma } from '@/shared/services/db/prisma';
import { debugLog } from '@/shared/utils/debug';
import { 
  SubscriptionTier, 
  getTierConfig, 
  isUsageLimitReached 
} from '@/shared/constants/subscription.constants';
import { 
  Subscription, 
  CreateSubscriptionRequest, 
  UpdateSubscriptionRequest,
  SubscriptionUsageStats,
  SubscriptionBillingInfo 
} from '../types/subscription.types';

const SERVICE_NAME = 'subscription-service';

export class SubscriptionService {
  /**
   * Get user's active subscription
   */
  static async getActiveSubscription(userId: string): Promise<Subscription | null> {
    try {
      const subscription = await prisma.subscription.findFirst({
        where: {
          userId,
          status: {
            in: ['active', 'trialing']
          },
          isDeleted: false,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return subscription ? this.mapToSubscription(subscription) : null;
    } catch (error) {
      debugLog.error('Error fetching active subscription', {
        service: SERVICE_NAME,
        operation: 'getActiveSubscription',
      }, error);
      throw error;
    }
  }

  /**
   * Get subscription by ID
   */
  static async getSubscriptionById(subscriptionId: string): Promise<Subscription | null> {
    try {
      const subscription = await prisma.subscription.findUnique({
        where: { id: subscriptionId },
      });

      return subscription ? this.mapToSubscription(subscription) : null;
    } catch (error) {
      debugLog.error('Error fetching subscription by ID', {
        service: SERVICE_NAME,
        operation: 'getSubscriptionById',
      }, error);
      throw error;
    }
  }

  /**
   * Create a new subscription
   */
  static async createSubscription(
    userId: string,
    request: CreateSubscriptionRequest
  ): Promise<Subscription> {
    try {
      const tierConfig = getTierConfig(request.tier);
      const trialDays = request.trialDays || parseInt(process.env.SUBSCRIPTION_TRIAL_DAYS || '14');

      const now = new Date();
      const trialEnd = trialDays > 0 ? new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000) : null;

      // Check if user already has an active subscription
      const existingSubscription = await this.getActiveSubscription(userId);
      if (existingSubscription) {
        throw new Error('User already has an active subscription');
      }

      const subscription = await prisma.subscription.create({
        data: {
          userId,
          tier: request.tier,
          status: trialDays > 0 ? 'trialing' : 'active',
          stripePriceId: tierConfig.stripePriceId,
          usageLimit: tierConfig.features.maxCalculationsPerMonth === -1 
            ? null 
            : tierConfig.features.maxCalculationsPerMonth,
          trialStart: trialDays > 0 ? now : null,
          trialEnd,
          currentPeriodStart: now,
          currentPeriodEnd: trialEnd || new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // Default 30 days
        },
      });

      debugLog.info('Subscription created', {
        service: SERVICE_NAME,
        operation: 'createSubscription',
      }, {
        subscriptionId: subscription.id,
        userId,
        tier: request.tier,
      });

      return this.mapToSubscription(subscription);
    } catch (error) {
      debugLog.error('Error creating subscription', {
        service: SERVICE_NAME,
        operation: 'createSubscription',
      }, error);
      throw error;
    }
  }

  /**
   * Update subscription tier
   */
  static async updateSubscriptionTier(
    subscriptionId: string,
    newTier: SubscriptionTier
  ): Promise<Subscription> {
    try {
      const subscription = await prisma.subscription.findUnique({
        where: { id: subscriptionId },
      });

      if (!subscription) {
        throw new Error('Subscription not found');
      }

      const tierConfig = getTierConfig(newTier);

      const updated = await prisma.subscription.update({
        where: { id: subscriptionId },
        data: {
          tier: newTier,
          stripePriceId: tierConfig.stripePriceId,
          usageLimit: tierConfig.features.maxCalculationsPerMonth === -1 
            ? null 
            : tierConfig.features.maxCalculationsPerMonth,
          // Reset usage count when upgrading (optional - you may want to keep it)
          // usageCount: 0,
        },
      });

      debugLog.info('Subscription tier updated', {
        service: SERVICE_NAME,
        operation: 'updateSubscriptionTier',
      }, {
        subscriptionId,
        oldTier: subscription.tier,
        newTier,
      });

      return this.mapToSubscription(updated);
    } catch (error) {
      debugLog.error('Error updating subscription tier', {
        service: SERVICE_NAME,
        operation: 'updateSubscriptionTier',
      }, error);
      throw error;
    }
  }

  /**
   * Cancel subscription
   */
  static async cancelSubscription(
    subscriptionId: string,
    cancelAtPeriodEnd: boolean = true
  ): Promise<Subscription> {
    try {
      const subscription = await prisma.subscription.update({
        where: { id: subscriptionId },
        data: {
          cancelAtPeriodEnd,
          canceledAt: cancelAtPeriodEnd ? null : new Date(),
          status: cancelAtPeriodEnd ? undefined : 'canceled',
        },
      });

      debugLog.info('Subscription canceled', {
        service: SERVICE_NAME,
        operation: 'cancelSubscription',
      }, {
        subscriptionId,
        cancelAtPeriodEnd,
      });

      return this.mapToSubscription(subscription);
    } catch (error) {
      debugLog.error('Error canceling subscription', {
        service: SERVICE_NAME,
        operation: 'cancelSubscription',
      }, error);
      throw error;
    }
  }

  /**
   * Check if user has reached usage limit
   */
  static async checkUsageLimit(userId: string): Promise<boolean> {
    try {
      const subscription = await this.getActiveSubscription(userId);
      
      if (!subscription) {
        return true; // No subscription = limit reached
      }

      return isUsageLimitReached(subscription.usageCount, subscription.usageLimit);
    } catch (error) {
      debugLog.error('Error checking usage limit', {
        service: SERVICE_NAME,
        operation: 'checkUsageLimit',
      }, error);
      return true; // Fail closed - assume limit reached on error
    }
  }

  /**
   * Increment usage count
   */
  static async incrementUsage(
    userId: string,
    subscriptionId?: string
  ): Promise<Subscription> {
    try {
      let subId = subscriptionId;
      
      if (!subId) {
        const subscription = await this.getActiveSubscription(userId);
        if (!subscription) {
          throw new Error('No active subscription found');
        }
        subId = subscription.id;
      }

      const subscription = await prisma.subscription.update({
        where: { id: subId },
        data: {
          usageCount: {
            increment: 1,
          },
        },
      });

      return this.mapToSubscription(subscription);
    } catch (error) {
      debugLog.error('Error incrementing usage', {
        service: SERVICE_NAME,
        operation: 'incrementUsage',
      }, error);
      throw error;
    }
  }

  /**
   * Get usage statistics
   */
  static async getUsageStats(userId: string): Promise<SubscriptionUsageStats | null> {
    try {
      const subscription = await this.getActiveSubscription(userId);
      
      if (!subscription) {
        return null;
      }

      const percentageUsed = subscription.usageLimit 
        ? Math.round((subscription.usageCount / subscription.usageLimit) * 100)
        : 0;

      return {
        currentUsage: subscription.usageCount,
        usageLimit: subscription.usageLimit,
        resetDate: subscription.currentPeriodEnd,
        percentageUsed,
        isLimitReached: isUsageLimitReached(subscription.usageCount, subscription.usageLimit),
      };
    } catch (error) {
      debugLog.error('Error getting usage stats', {
        service: SERVICE_NAME,
        operation: 'getUsageStats',
      }, error);
      throw error;
    }
  }

  /**
   * Get billing information
   */
  static async getBillingInfo(userId: string): Promise<SubscriptionBillingInfo | null> {
    try {
      const subscription = await this.getActiveSubscription(userId);
      
      if (!subscription) {
        return null;
      }

      const tierConfig = getTierConfig(subscription.tier);

      return {
        currentPeriodStart: subscription.currentPeriodStart,
        currentPeriodEnd: subscription.currentPeriodEnd,
        nextBillingDate: subscription.currentPeriodEnd,
        amount: tierConfig.price,
        currency: 'USD',
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      };
    } catch (error) {
      debugLog.error('Error getting billing info', {
        service: SERVICE_NAME,
        operation: 'getBillingInfo',
      }, error);
      throw error;
    }
  }

  /**
   * Update subscription from Stripe webhook
   */
  static async updateFromStripeWebhook(
    stripeSubscriptionId: string,
    data: {
      status?: string;
      currentPeriodStart?: Date;
      currentPeriodEnd?: Date;
      cancelAtPeriodEnd?: boolean;
      canceledAt?: Date;
      stripeCustomerId?: string;
    }
  ): Promise<Subscription> {
    try {
      const subscription = await prisma.subscription.findUnique({
        where: { stripeSubscriptionId },
      });

      if (!subscription) {
        throw new Error(`Subscription not found for Stripe ID: ${stripeSubscriptionId}`);
      }

      const updated = await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: data.status || undefined,
          currentPeriodStart: data.currentPeriodStart || undefined,
          currentPeriodEnd: data.currentPeriodEnd || undefined,
          cancelAtPeriodEnd: data.cancelAtPeriodEnd !== undefined ? data.cancelAtPeriodEnd : undefined,
          canceledAt: data.canceledAt || undefined,
          stripeCustomerId: data.stripeCustomerId || undefined,
        },
      });

      debugLog.info('Subscription updated from Stripe webhook', {
        service: SERVICE_NAME,
        operation: 'updateFromStripeWebhook',
      }, {
        subscriptionId: updated.id,
        stripeSubscriptionId,
      });

      return this.mapToSubscription(updated);
    } catch (error) {
      debugLog.error('Error updating subscription from webhook', {
        service: SERVICE_NAME,
        operation: 'updateFromStripeWebhook',
      }, error);
      throw error;
    }
  }

  /**
   * Map Prisma model to Subscription type
   */
  private static mapToSubscription(prismaSubscription: any): Subscription {
    return {
      id: prismaSubscription.id,
      userId: prismaSubscription.userId,
      tier: prismaSubscription.tier as SubscriptionTier,
      status: prismaSubscription.status as any,
      stripeCustomerId: prismaSubscription.stripeCustomerId,
      stripeSubscriptionId: prismaSubscription.stripeSubscriptionId,
      stripePriceId: prismaSubscription.stripePriceId,
      currentPeriodStart: prismaSubscription.currentPeriodStart,
      currentPeriodEnd: prismaSubscription.currentPeriodEnd,
      cancelAtPeriodEnd: prismaSubscription.cancelAtPeriodEnd,
      canceledAt: prismaSubscription.canceledAt,
      trialStart: prismaSubscription.trialStart,
      trialEnd: prismaSubscription.trialEnd,
      usageCount: prismaSubscription.usageCount,
      usageLimit: prismaSubscription.usageLimit,
      isDeleted: prismaSubscription.isDeleted,
      deletedAt: prismaSubscription.deletedAt,
      createdAt: prismaSubscription.createdAt,
      updatedAt: prismaSubscription.updatedAt,
    };
  }
}

