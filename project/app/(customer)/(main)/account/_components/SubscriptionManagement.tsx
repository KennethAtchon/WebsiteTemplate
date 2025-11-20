/**
 * Subscription Management Component
 * 
 * Component for managing user subscriptions including viewing current tier,
 * usage statistics, upgrade/downgrade options, and cancellation.
 */

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { Badge } from '@/shared/components/ui/badge';
import { Alert, AlertDescription } from '@/shared/components/ui/alert';
import { Progress } from '@/shared/components/ui/progress';
import { useAuth } from '@/features/auth/components/firebase-provider';
import { SubscriptionService } from '@/features/subscriptions/services/subscription-service';
import { Subscription, SubscriptionUsageStats, SubscriptionBillingInfo } from '@/features/subscriptions/types/subscription.types';
import { SUBSCRIPTION_TIER_CONFIG, SUBSCRIPTION_TIERS } from '@/shared/constants/subscription.constants';
import { authenticatedFetchJson } from '@/shared/services/api/authenticated-fetch';
import Link from 'next/link';
import { CreditCard, Calendar, TrendingUp, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Loader2 } from 'lucide-react';

export function SubscriptionManagement() {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [usageStats, setUsageStats] = useState<SubscriptionUsageStats | null>(null);
  const [billingInfo, setBillingInfo] = useState<SubscriptionBillingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);

  useEffect(() => {
    if (!user) return;

    loadSubscriptionData();
  }, [user]);

  const loadSubscriptionData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      const [sub, usage, billing] = await Promise.all([
        SubscriptionService.getActiveSubscription(user.uid),
        SubscriptionService.getUsageStats(user.uid),
        SubscriptionService.getBillingInfo(user.uid),
      ]);

      setSubscription(sub);
      setUsageStats(usage);
      setBillingInfo(billing);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load subscription data');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!subscription || !confirm('Are you sure you want to cancel your subscription? You will lose access at the end of your billing period.')) {
      return;
    }

    try {
      setIsCanceling(true);
      await authenticatedFetchJson(`/api/subscriptions/${subscription.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ cancelAtPeriodEnd: true }),
      });

      await loadSubscriptionData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel subscription');
    } finally {
      setIsCanceling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!subscription) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Active Subscription</CardTitle>
          <CardDescription>
            Subscribe to a plan to access the calculator features
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/pricing">View Pricing Plans</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const tierConfig = SUBSCRIPTION_TIER_CONFIG[subscription.tier];
  const isTrialing = subscription.status === 'trialing';
  const isCanceled = subscription.cancelAtPeriodEnd || subscription.status === 'canceled';

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Current Subscription */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                Current Plan
                <Badge variant={subscription.status === 'active' ? 'default' : 'secondary'}>
                  {subscription.status === 'trialing' ? 'Trial' : subscription.status}
                </Badge>
              </CardTitle>
              <CardDescription>
                {tierConfig.name} Plan - ${tierConfig.price}/{tierConfig.billingCycle}
              </CardDescription>
            </div>
            {!isCanceled && (
              <Button variant="outline" asChild>
                <Link href="/pricing">Change Plan</Link>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {isCanceled && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Your subscription will be canceled at the end of the current billing period ({billingInfo?.currentPeriodEnd?.toLocaleDateString()}).
              </AlertDescription>
            </Alert>
          )}

          {isTrialing && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                You are currently on a free trial. Your subscription will begin on {subscription.trialEnd?.toLocaleDateString()}.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">Billing Cycle</p>
              <p className="text-lg font-semibold capitalize">{tierConfig.billingCycle}</p>
            </div>
            {billingInfo?.nextBillingDate && (
              <div>
                <p className="text-sm text-muted-foreground">Next Billing Date</p>
                <p className="text-lg font-semibold">{billingInfo.nextBillingDate.toLocaleDateString()}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Usage Statistics */}
      {usageStats && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Usage This Month
            </CardTitle>
            <CardDescription>
              {usageStats.usageLimit === null 
                ? 'Unlimited calculations' 
                : `${usageStats.currentUsage} of ${usageStats.usageLimit} calculations used`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {usageStats.usageLimit !== null && (
              <>
                <Progress value={usageStats.percentageUsed} className="h-2" />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {usageStats.percentageUsed}% used
                  </span>
                  {usageStats.resetDate && (
                    <span className="text-muted-foreground">
                      Resets on {usageStats.resetDate.toLocaleDateString()}
                    </span>
                  )}
                </div>
              </>
            )}

            {usageStats.isLimitReached && (
              <Alert variant="destructive">
                <AlertDescription>
                  You have reached your monthly calculation limit. Upgrade your plan to continue using the calculators.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Plan Features */}
      <Card>
        <CardHeader>
          <CardTitle>Plan Features</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <span className="text-sm">
                {tierConfig.features.maxCalculationsPerMonth === -1 
                  ? 'Unlimited calculations' 
                  : `${tierConfig.features.maxCalculationsPerMonth.toLocaleString()} calculations/month`}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <span className="text-sm">
                {tierConfig.features.calculationTypes.length} calculator types
              </span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <span className="text-sm">
                Export to {tierConfig.features.exportFormats.join(', ').toUpperCase()}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <span className="text-sm">
                {tierConfig.features.supportLevel} support
              </span>
            </li>
            {tierConfig.features.apiAccess && (
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span className="text-sm">API Access</span>
              </li>
            )}
          </ul>
        </CardContent>
      </Card>

      {/* Billing Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Billing & Subscription</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" asChild className="flex-1">
              <Link href="/pricing">
                Upgrade Plan
              </Link>
            </Button>
            {!isCanceled && (
              <Button
                variant="destructive"
                onClick={handleCancelSubscription}
                disabled={isCanceling}
                className="flex-1"
              >
                {isCanceling ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Canceling...
                  </>
                ) : (
                  'Cancel Subscription'
                )}
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Need help? Contact our support team for assistance with your subscription.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

