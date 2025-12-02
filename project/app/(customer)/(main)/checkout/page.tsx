/**
 * Checkout Page - Modern SaaS Design
 *
 * Subscription checkout page with modern SaaS styling and clear tier selection.
 */

"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Badge } from "@/shared/components/ui/badge";
import {
  CreditCard,
  ArrowLeft,
  Check,
  Loader2,
  Shield,
  Sparkles,
  Zap,
  ArrowRight,
  Lock,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/features/auth/components/firebase-provider";
import {
  getTierConfig,
  SUBSCRIPTION_TIERS,
  SubscriptionTier,
} from "@/shared/constants/subscription.constants";
import { createSubscriptionCheckout } from "@/features/payments/services/stripe-checkout";

export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [tier, setTier] = useState<SubscriptionTier | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      router.push("/sign-in?redirect=/checkout");
      return;
    }

    const tierParam = searchParams.get("tier") as SubscriptionTier;
    const billingParam = searchParams.get("billing") as 'monthly' | 'annual';
    
    if (tierParam && Object.values(SUBSCRIPTION_TIERS).includes(tierParam)) {
      setTier(tierParam);
      if (billingParam === 'monthly' || billingParam === 'annual') {
        setBillingCycle(billingParam);
      }
    } else {
      router.push("/pricing");
    }
  }, [searchParams, user, router]);

  const handleCheckout = async () => {
    if (!tier || !user) {
      setError("Invalid subscription tier or user not authenticated");
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const tierConfig = getTierConfig(tier, billingCycle);
      if (!tierConfig.stripePriceId) {
        setError("Subscription tier is not properly configured.");
        setIsProcessing(false);
        return;
      }
      
      // Call the API route with tier and billing cycle
      const response = await fetch('/api/subscriptions/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tier,
          billingCycle,
        }),
      });

      const data = await response.json();
      
      if (response.ok && data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "Failed to create checkout session");
        setIsProcessing(false);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "An error occurred during checkout";
      setError(errorMessage);
      setIsProcessing(false);
    }
  };

  if (!tier) {
    return (
      <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
        <NavBar />
        <main className="flex-1">
          <div className="container mx-auto flex items-center justify-center px-4 py-24">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </main>
        <FooterCustom />
      </div>
    );
  }

  const tierConfig = getTierConfig(tier, billingCycle);
  const monthlyConfig = getTierConfig(tier, 'monthly');
  const annualConfig = getTierConfig(tier, 'annual');
  const trialDays = parseInt(
    process.env.NEXT_PUBLIC_SUBSCRIPTION_TRIAL_DAYS || "14"
  );
  
  // Calculate annual savings percentage
  const monthlyTotal = monthlyConfig.price * 12;
  const annualSavings = monthlyTotal - annualConfig.price;
  const savingsPercentage = Math.round((annualSavings / monthlyTotal) * 100);

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-6xl">
          {/* Header */}
          <div className="mb-8">
            <Button variant="ghost" asChild className="mb-6">
              <Link href="/pricing">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Pricing
              </Link>
            </Button>
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                Complete Your Subscription
              </h1>
              <p className="text-lg text-muted-foreground">
                You're just one step away from accessing all features
              </p>
            </div>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-6 border-2">
              <AlertDescription className="font-medium">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Main Checkout Card */}
            <div className="lg:col-span-2 space-y-6">
              {/* Billing Cycle Toggle */}
              <Card className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-medium">Billing Cycle</span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant={billingCycle === 'monthly' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setBillingCycle('monthly')}
                      >
                        Monthly
                      </Button>
                      <Button
                        variant={billingCycle === 'annual' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setBillingCycle('annual')}
                      >
                        Annual
                        {savingsPercentage > 0 && (
                          <Badge variant="secondary" className="ml-2 bg-green-500/10 text-green-700">
                            Save {savingsPercentage}%
                          </Badge>
                        )}
                      </Button>
                    </div>
                  </div>
                  {billingCycle === 'annual' && savingsPercentage > 0 && (
                    <p className="text-sm text-muted-foreground">
                      Save ${annualSavings.toFixed(2)} per year with annual billing
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Selected Plan */}
              <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl mb-2">
                        {tierConfig.name} Plan
                      </CardTitle>
                      <CardDescription className="text-base">
                        {tierConfig.billingCycle === "monthly"
                          ? "Billed monthly"
                          : "Billed annually"}
                      </CardDescription>
                    </div>
                    <Badge className="bg-primary text-primary-foreground px-4 py-1.5 text-sm">
                      Selected
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Price Display */}
                  <div className="flex items-baseline gap-3">
                    <span className="text-5xl font-bold">
                      ${tierConfig.price.toFixed(2)}
                    </span>
                    <span className="text-xl text-muted-foreground">
                      {billingCycle === 'monthly' ? '/month' : '/year'}
                    </span>
                    {billingCycle === 'annual' && (
                      <span className="text-sm text-muted-foreground">
                        (${(tierConfig.price / 12).toFixed(2)}/month)
                      </span>
                    )}
                    {trialDays > 0 && (
                      <Badge variant="secondary" className="ml-auto">
                        <Sparkles className="h-3 w-3 mr-1" />
                        {trialDays}-day trial
                      </Badge>
                    )}
                  </div>

                  {/* Features List */}
                  <div className="space-y-3 pt-4 border-t">
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                      What's Included
                    </p>
                    <ul className="space-y-3">
                      <li className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                          <Check className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <span className="text-sm">
                          <span className="font-semibold">
                            {tierConfig.features.maxCalculationsPerMonth === -1
                              ? "Unlimited"
                              : tierConfig.features.maxCalculationsPerMonth.toLocaleString()}
                          </span>{" "}
                          calculations per month
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                          <Check className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <span className="text-sm">
                          <span className="font-semibold">
                            {tierConfig.features.calculationTypes.length}
                          </span>{" "}
                          calculator types
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                          <Check className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <span className="text-sm">
                          Export to{" "}
                          <span className="font-semibold">
                            {tierConfig.features.exportFormats
                              .join(", ")
                              .toUpperCase()}
                          </span>
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                          <Check className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <span className="text-sm">
                          <span className="font-semibold capitalize">
                            {tierConfig.features.supportLevel}
                          </span>{" "}
                          support
                        </span>
                      </li>
                      {tierConfig.features.apiAccess && (
                        <li className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                            <Check className="h-3.5 w-3.5 text-primary" />
                          </div>
                          <span className="text-sm">
                            <span className="font-semibold">API Access</span>{" "}
                            included
                          </span>
                        </li>
                      )}
                      {tierConfig.features.customBranding && (
                        <li className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                            <Check className="h-3.5 w-3.5 text-primary" />
                          </div>
                          <span className="text-sm">
                            <span className="font-semibold">
                              Custom Branding
                            </span>{" "}
                            available
                          </span>
                        </li>
                      )}
                    </ul>
                  </div>
                </CardContent>
              </Card>

              {/* Security & Trust */}
              <Card className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10">
                      <Shield className="h-6 w-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold">Secure Payment Processing</p>
                      <p className="text-sm text-muted-foreground">
                        Your payment is processed securely by Stripe. We never
                        store your card details.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Order Summary Sidebar */}
            <div className="lg:col-span-1">
              <Card className="sticky top-24 border-2">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Pricing Breakdown */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Plan</span>
                      <span className="font-medium">{tierConfig.name}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Billing</span>
                      <span className="font-medium capitalize">
                        {billingCycle}
                      </span>
                    </div>
                    {billingCycle === 'annual' && savingsPercentage > 0 && (
                      <div className="flex items-center justify-between text-sm pt-2 border-t">
                        <span className="text-muted-foreground">Annual Savings</span>
                        <Badge variant="secondary" className="bg-green-500/10 text-green-700">
                          Save ${annualSavings.toFixed(2)}
                        </Badge>
                      </div>
                    )}
                    {trialDays > 0 && (
                      <div className="flex items-center justify-between text-sm pt-2 border-t">
                        <span className="text-muted-foreground">
                          Trial Period
                        </span>
                        <Badge
                          variant="secondary"
                          className="bg-green-500/10 text-green-700"
                        >
                          {trialDays} days free
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* Total */}
                  <div className="space-y-2 border-t pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-semibold">Total</span>
                      <div className="text-right">
                        {trialDays > 0 ? (
                          <div className="space-y-1">
                            <div className="text-2xl font-bold">$0.00</div>
                            <div className="text-sm text-muted-foreground line-through">
                              ${tierConfig.price.toFixed(2)}{billingCycle === 'monthly' ? '/month' : '/year'}
                            </div>
                            <div className="text-xs text-green-600 font-medium">
                              First {trialDays} days free
                            </div>
                          </div>
                        ) : (
                          <div className="text-2xl font-bold">
                            ${tierConfig.price.toFixed(2)}
                            <span className="text-sm text-muted-foreground font-normal">
                              {billingCycle === 'monthly' ? '/month' : '/year'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    {trialDays > 0 && (
                      <p className="text-xs text-muted-foreground">
                        After trial: ${tierConfig.price.toFixed(2)}{billingCycle === 'monthly' ? '/month' : '/year'}
                      </p>
                    )}
                  </div>

                  {/* CTA Button */}
                  <Button
                    className="w-full h-12 text-base font-semibold shadow-lg hover:shadow-xl transition-all"
                    onClick={handleCheckout}
                    disabled={isProcessing}
                    size="lg"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Lock className="mr-2 h-5 w-5" />
                        Subscribe Securely
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </>
                    )}
                  </Button>

                  {/* Trust Indicators */}
                  <div className="space-y-3 pt-4 border-t">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="h-4 w-4 text-green-600" />
                      <span>Cancel anytime</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="h-4 w-4 text-green-600" />
                      <span>14-day money-back guarantee</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="h-4 w-4 text-green-600" />
                      <span>No hidden fees</span>
                    </div>
                  </div>

                  {/* Payment Methods */}
                  <div className="pt-4 border-t">
                    <p className="text-xs text-muted-foreground mb-2">
                      Accepted payment methods:
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-xs">
                        Visa
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        Mastercard
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        Amex
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        Stripe
                      </Badge>
                    </div>
                  </div>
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
