/**
 * Checkout Page
 * 
 * Subscription checkout page with tier selection and Stripe integration.
 */

"use client";

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Alert, AlertDescription } from '@/shared/components/ui/alert';
import { CreditCard, ArrowLeft, Check, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/features/auth/components/firebase-provider';
import { SUBSCRIPTION_TIER_CONFIG, SUBSCRIPTION_TIERS, SubscriptionTier } from '@/shared/constants/subscription.constants';
import { authenticatedFetchJson } from '@/shared/services/api/authenticated-fetch';
import { createCheckoutSession } from '@/features/payments/services/stripe-checkout';

export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [tier, setTier] = useState<SubscriptionTier | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      router.push('/sign-in?redirect=/checkout');
      return;
    }

    const tierParam = searchParams.get('tier') as SubscriptionTier;
    if (tierParam && Object.values(SUBSCRIPTION_TIERS).includes(tierParam)) {
      setTier(tierParam);
    } else {
      // Redirect to pricing if no tier specified
      router.push('/pricing');
    }
  }, [searchParams, user, router]);

  const handleCheckout = async () => {
    if (!tier || !user) {
      setError('Invalid subscription tier or user not authenticated');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      // Create subscription checkout session via API
      const response = await authenticatedFetchJson<{ url: string }>('/api/subscriptions/checkout', {
        method: 'POST',
        body: JSON.stringify({
          tier,
        }),
      });

      if (response.url) {
        // Redirect to Stripe checkout
        window.location.href = response.url;
      } else {
        setError('Failed to create checkout session');
        setIsProcessing(false);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred during checkout';
      setError(errorMessage);
      setIsProcessing(false);
    }
  };

  if (!tier) {
    return (
      <div className="flex min-h-screen flex-col">
        <NavBar />
        <main className="flex-1">
          <div className="container mx-auto flex items-center justify-center px-4 py-16">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </main>
        <FooterCustom />
      </div>
    );
  }

  const tierConfig = SUBSCRIPTION_TIER_CONFIG[tier];
  const trialDays = parseInt(process.env.NEXT_PUBLIC_SUBSCRIPTION_TRIAL_DAYS || '14');

  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-16">
          <div className="mx-auto max-w-4xl">
            <div className="mb-8">
              <Button variant="ghost" asChild>
                <Link href="/pricing">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Pricing
                </Link>
              </Button>
            </div>

            <h1 className="mb-8 text-3xl font-bold">Checkout</h1>

            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              {/* Order Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Subscription Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Plan</span>
                      <span className="text-lg font-semibold">{tierConfig.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Billing Cycle</span>
                      <span className="capitalize">{tierConfig.billingCycle}</span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t pt-4">
                    <div className="flex items-center justify-between">
                      <span>Monthly Price</span>
                      <span className="text-xl font-bold">${tierConfig.price.toFixed(2)}</span>
                    </div>
                    {trialDays > 0 && (
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <Check className="h-4 w-4" />
                        <span>{trialDays}-day free trial</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 border-t pt-4">
                    <p className="text-sm font-medium">What's included:</p>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary" />
                        {tierConfig.features.maxCalculationsPerMonth === -1 
                          ? 'Unlimited calculations' 
                          : `${tierConfig.features.maxCalculationsPerMonth.toLocaleString()} calculations/month`}
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary" />
                        {tierConfig.features.calculationTypes.length} calculator types
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary" />
                        Export to {tierConfig.features.exportFormats.join(', ').toUpperCase()}
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary" />
                        {tierConfig.features.supportLevel} support
                      </li>
                      {tierConfig.features.apiAccess && (
                        <li className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-primary" />
                          API Access
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between font-bold text-lg">
                      <span>Total</span>
                      <span>
                        {trialDays > 0 ? (
                          <>
                            <span className="text-muted-foreground line-through">${tierConfig.price.toFixed(2)}</span>
                            <span className="ml-2">$0.00</span>
                            <span className="ml-2 text-sm font-normal text-green-600">(first {trialDays} days)</span>
                          </>
                        ) : (
                          `$${tierConfig.price.toFixed(2)}`
                        )}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Payment Information</CardTitle>
                  <CardDescription>
                    Secure payment processing powered by Stripe
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Alert>
                    <AlertDescription>
                      {trialDays > 0 ? (
                        <>
                          You'll start with a <strong>{trialDays}-day free trial</strong>. Your card will be charged ${tierConfig.price.toFixed(2)}/month after the trial ends. You can cancel anytime.
                        </>
                      ) : (
                        <>
                          You'll be charged ${tierConfig.price.toFixed(2)}/month. You can cancel anytime.
                        </>
                      )}
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      By clicking "Subscribe", you agree to our Terms of Service and Privacy Policy.
                    </p>
                  </div>

                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleCheckout}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CreditCard className="mr-2 h-4 w-4" />
                        Subscribe to {tierConfig.name}
                      </>
                    )}
                  </Button>

                  <p className="text-center text-xs text-muted-foreground">
                    🔒 Secure checkout powered by Stripe
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
