/**
 * Stripe Webhook Handler
 * 
 * Handles Stripe webhook events for subscription lifecycle management.
 */

import { NextRequest, NextResponse } from 'next/server';
import { SubscriptionService } from '@/features/subscriptions/services/subscription-service';
import { prisma } from '@/shared/services/db/prisma';
import { debugLog } from '@/shared/utils/debug';
import { STRIPE_WEBHOOK_SECRET } from '@/shared/utils/config/envUtil';

// Stripe webhook signature verification would go here
// For now, we'll implement basic webhook handling
// In production, use Stripe's webhook signature verification

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    // TODO: Verify webhook signature in production
    // const event = stripe.webhooks.constructEvent(body, signature, STRIPE_WEBHOOK_SECRET);

    // For now, parse JSON directly (not secure for production)
    const event = JSON.parse(body);

    debugLog.info('Stripe webhook received', {
      service: 'stripe-webhook',
      operation: 'POST',
    }, {
      type: event.type,
      id: event.id,
    });

    switch (event.type) {
      case 'customer.subscription.created':
        await handleSubscriptionCreated(event.data.object);
        break;

      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;

      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event.data.object);
        break;

      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object);
        break;

      case 'customer.subscription.trial_will_end':
        await handleTrialWillEnd(event.data.object);
        break;

      default:
        debugLog.info('Unhandled webhook event type', {
          service: 'stripe-webhook',
          operation: 'POST',
        }, { type: event.type });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    debugLog.error('Error processing Stripe webhook', {
      service: 'stripe-webhook',
      operation: 'POST',
    }, error);

    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}

/**
 * Handle subscription created event
 */
async function handleSubscriptionCreated(subscription: any) {
  try {
    const userId = subscription.metadata?.userId;
    if (!userId) {
      debugLog.warn('Subscription created without userId in metadata', {
        service: 'stripe-webhook',
        operation: 'handleSubscriptionCreated',
      });
      return;
    }

    // Find existing subscription or create new one
    const existingSubscription = await prisma.subscription.findFirst({
      where: {
        userId,
        stripeSubscriptionId: subscription.id,
      },
    });

    if (existingSubscription) {
      // Update existing subscription
      await SubscriptionService.updateFromStripeWebhook(subscription.id, {
        status: mapStripeStatus(subscription.status),
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        stripeCustomerId: subscription.customer,
      });
    } else {
      // Create new subscription
      // Note: We need the tier from metadata or price lookup
      const tier = subscription.metadata?.tier || 'basic';
      
      await SubscriptionService.createSubscription(userId, {
        tier: tier as any,
      });

      // Update with Stripe IDs
      await SubscriptionService.updateFromStripeWebhook(subscription.id, {
        status: mapStripeStatus(subscription.status),
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        stripeCustomerId: subscription.customer,
        stripeSubscriptionId: subscription.id,
      });
    }

    debugLog.info('Subscription created/updated from webhook', {
      service: 'stripe-webhook',
      operation: 'handleSubscriptionCreated',
    }, {
      subscriptionId: subscription.id,
      userId,
    });
  } catch (error) {
    debugLog.error('Error handling subscription created', {
      service: 'stripe-webhook',
      operation: 'handleSubscriptionCreated',
    }, error);
    throw error;
  }
}

/**
 * Handle subscription updated event
 */
async function handleSubscriptionUpdated(subscription: any) {
  try {
    await SubscriptionService.updateFromStripeWebhook(subscription.id, {
      status: mapStripeStatus(subscription.status),
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      canceledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : undefined,
    });

    debugLog.info('Subscription updated from webhook', {
      service: 'stripe-webhook',
      operation: 'handleSubscriptionUpdated',
    }, {
      subscriptionId: subscription.id,
    });
  } catch (error) {
    debugLog.error('Error handling subscription updated', {
      service: 'stripe-webhook',
      operation: 'handleSubscriptionUpdated',
    }, error);
    throw error;
  }
}

/**
 * Handle subscription deleted event
 */
async function handleSubscriptionDeleted(subscription: any) {
  try {
    const dbSubscription = await prisma.subscription.findUnique({
      where: { stripeSubscriptionId: subscription.id },
    });

    if (dbSubscription) {
      await SubscriptionService.cancelSubscription(dbSubscription.id, false);
    }

    debugLog.info('Subscription deleted from webhook', {
      service: 'stripe-webhook',
      operation: 'handleSubscriptionDeleted',
    }, {
      subscriptionId: subscription.id,
    });
  } catch (error) {
    debugLog.error('Error handling subscription deleted', {
      service: 'stripe-webhook',
      operation: 'handleSubscriptionDeleted',
    }, error);
    throw error;
  }
}

/**
 * Handle invoice payment succeeded
 */
async function handleInvoicePaymentSucceeded(invoice: any) {
  try {
    const subscriptionId = invoice.subscription;
    if (!subscriptionId) {
      return;
    }

    // Update subscription status to active if it was past_due
    const dbSubscription = await prisma.subscription.findUnique({
      where: { stripeSubscriptionId: subscriptionId },
    });

    if (dbSubscription && dbSubscription.status === 'past_due') {
      await SubscriptionService.updateFromStripeWebhook(subscriptionId, {
        status: 'active',
      });
    }

    debugLog.info('Invoice payment succeeded', {
      service: 'stripe-webhook',
      operation: 'handleInvoicePaymentSucceeded',
    }, {
      invoiceId: invoice.id,
      subscriptionId,
    });
  } catch (error) {
    debugLog.error('Error handling invoice payment succeeded', {
      service: 'stripe-webhook',
      operation: 'handleInvoicePaymentSucceeded',
    }, error);
    throw error;
  }
}

/**
 * Handle invoice payment failed
 */
async function handleInvoicePaymentFailed(invoice: any) {
  try {
    const subscriptionId = invoice.subscription;
    if (!subscriptionId) {
      return;
    }

    // Update subscription status to past_due
    await SubscriptionService.updateFromStripeWebhook(subscriptionId, {
      status: 'past_due',
    });

    debugLog.info('Invoice payment failed', {
      service: 'stripe-webhook',
      operation: 'handleInvoicePaymentFailed',
    }, {
      invoiceId: invoice.id,
      subscriptionId,
    });
  } catch (error) {
    debugLog.error('Error handling invoice payment failed', {
      service: 'stripe-webhook',
      operation: 'handleInvoicePaymentFailed',
    }, error);
    throw error;
  }
}

/**
 * Handle trial will end
 */
async function handleTrialWillEnd(subscription: any) {
  try {
    debugLog.info('Trial will end soon', {
      service: 'stripe-webhook',
      operation: 'handleTrialWillEnd',
    }, {
      subscriptionId: subscription.id,
    });

    // TODO: Send notification email to user
  } catch (error) {
    debugLog.error('Error handling trial will end', {
      service: 'stripe-webhook',
      operation: 'handleTrialWillEnd',
    }, error);
    throw error;
  }
}

/**
 * Map Stripe subscription status to our status
 */
function mapStripeStatus(stripeStatus: string): string {
  const statusMap: Record<string, string> = {
    active: 'active',
    canceled: 'canceled',
    incomplete: 'incomplete',
    incomplete_expired: 'incomplete_expired',
    past_due: 'past_due',
    trialing: 'trialing',
    unpaid: 'past_due',
  };

  return statusMap[stripeStatus] || stripeStatus;
}

