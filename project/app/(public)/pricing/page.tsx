/**
 * Pricing Page - Modern SaaS Design
 *
 * Display all subscription tiers with features and pricing in a modern SaaS layout.
 */

"use client";

import { useState, useEffect } from "react";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { PricingCard } from "@/shared/components/saas/PricingCard";
import { FeatureComparison } from "@/shared/components/saas/FeatureComparison";
import { Card, CardContent } from "@/shared/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import {
  getTierConfig,
  SUBSCRIPTION_TIERS,
} from "@/shared/constants/subscription.constants";
import { CheckCircle2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/features/auth/components/firebase-provider";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";

const pricingFAQs = [
  {
    question: "Can I change my plan later?",
    answer:
      "Yes! You can upgrade or downgrade your plan at any time. Changes will be reflected in your next billing cycle.",
  },
  {
    question: "What happens if I exceed my calculation limit?",
    answer:
      "If you exceed your monthly calculation limit, you'll need to wait until the next billing cycle or upgrade to a higher tier. Enterprise plans have unlimited calculations.",
  },
  {
    question: "Do you offer refunds?",
    answer:
      "We offer a 14-day money-back guarantee. If you're not satisfied, contact us within 14 days of your purchase for a full refund.",
  },
  {
    question: "Can I cancel anytime?",
    answer:
      "Yes, you can cancel your subscription at any time. Your access will continue until the end of your current billing period.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "We accept all major credit cards, debit cards, and ACH transfers through our secure payment processor.",
  },
  {
    question: "Is there a free trial?",
    answer:
      "Yes! All plans come with a 14-day free trial. No credit card required to start your trial.",
  },
];

export default function PricingPage() {
  const { user } = useAuth();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">(
    "monthly"
  );
  const [currentTier, setCurrentTier] = useState<string | null>(null);
  const [currentBillingCycle, setCurrentBillingCycle] = useState<
    "monthly" | "annual" | null
  >(null);

  // Fetch user's current subscription
  useEffect(() => {
    const fetchSubscription = async () => {
      if (!user) {
        return;
      }

      try {
        const subscriptionData = await authenticatedFetchJson<{
          tier: string | null;
          billingCycle: "monthly" | "annual" | null;
        }>("/api/subscriptions/current");

        setCurrentTier(subscriptionData.tier);
        setCurrentBillingCycle(subscriptionData.billingCycle);

        // Set billing cycle toggle to match current subscription if available
        if (subscriptionData.billingCycle) {
          setBillingCycle(subscriptionData.billingCycle);
        }
      } catch (error) {
        // User might not have a subscription, which is fine
        console.debug(
          "No subscription found or error fetching subscription:",
          error
        );
        setCurrentTier(null);
        setCurrentBillingCycle(null);
      }
    };

    fetchSubscription();
  }, [user]);

  // Calculate savings for annual billing
  const getAnnualSavings = (
    tier: (typeof SUBSCRIPTION_TIERS)[keyof typeof SUBSCRIPTION_TIERS]
  ) => {
    const monthlyConfig = getTierConfig(tier, "monthly");
    const annualConfig = getTierConfig(tier, "annual");
    const monthlyTotal = monthlyConfig.price * 12;
    const savings = monthlyTotal - annualConfig.price;
    const percentage = Math.round((savings / monthlyTotal) * 100);
    return { savings, percentage };
  };

  const basicSavings = getAnnualSavings(SUBSCRIPTION_TIERS.BASIC);
  const proSavings = getAnnualSavings(SUBSCRIPTION_TIERS.PRO);
  const enterpriseSavings = getAnnualSavings(SUBSCRIPTION_TIERS.ENTERPRISE);

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-purple-500/5 to-blue-500/5" />
          <div className="container relative py-20 md:py-28">
            <div className="mx-auto max-w-4xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/80 px-4 py-2 text-sm backdrop-blur-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span className="text-muted-foreground">
                  14-day free trial • No credit card required
                </span>
              </div>
              <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
                <span>Simple, Transparent</span>
                <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
                  Pricing
                </span>
              </h1>
              <p className="mb-8 text-xl text-muted-foreground md:text-2xl max-w-2xl mx-auto">
                Choose the plan that's right for you. All plans include a 14-day
                free trial with full access.
              </p>

              {/* Billing Cycle Toggle */}
              <div className="flex items-center justify-center gap-4 mt-8">
                <span
                  className={`text-sm font-medium ${billingCycle === "monthly" ? "text-foreground" : "text-muted-foreground"}`}
                >
                  Monthly
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setBillingCycle(
                      billingCycle === "monthly" ? "annual" : "monthly"
                    )
                  }
                  className="relative w-14 h-7 rounded-full"
                >
                  <span
                    className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-primary transition-transform ${
                      billingCycle === "annual"
                        ? "translate-x-7"
                        : "translate-x-0"
                    }`}
                  />
                </Button>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-medium ${billingCycle === "annual" ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    Annual
                  </span>
                  {(basicSavings.percentage > 0 ||
                    proSavings.percentage > 0 ||
                    enterpriseSavings.percentage > 0) && (
                    <Badge
                      variant="secondary"
                      className="bg-green-500/10 text-green-700"
                    >
                      Save up to{" "}
                      {Math.max(
                        basicSavings.percentage,
                        proSavings.percentage,
                        enterpriseSavings.percentage
                      )}
                      %
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Cards */}
        <section className="container py-16 md:py-24">
          <div className="grid gap-8 md:grid-cols-3 lg:gap-10">
            <PricingCard
              tier={getTierConfig(SUBSCRIPTION_TIERS.BASIC, billingCycle)}
              tierKey={SUBSCRIPTION_TIERS.BASIC}
              currentTier={currentTier}
              currentBillingCycle={currentBillingCycle}
            />
            <PricingCard
              tier={getTierConfig(SUBSCRIPTION_TIERS.PRO, billingCycle)}
              tierKey={SUBSCRIPTION_TIERS.PRO}
              isPopular
              currentTier={currentTier}
              currentBillingCycle={currentBillingCycle}
            />
            <PricingCard
              tier={getTierConfig(SUBSCRIPTION_TIERS.ENTERPRISE, billingCycle)}
              tierKey={SUBSCRIPTION_TIERS.ENTERPRISE}
              currentTier={currentTier}
              currentBillingCycle={currentBillingCycle}
            />
          </div>
        </section>

        {/* Feature Comparison */}
        <section className="border-y bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
          <div className="container">
            <div className="mx-auto max-w-5xl">
              <div className="mb-12 text-center">
                <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                  Compare Plans
                </h2>
                <p className="text-lg text-muted-foreground">
                  See what's included in each plan
                </p>
              </div>
              <Card className="border-2 shadow-lg">
                <CardContent className="p-6 md:p-8">
                  <FeatureComparison />
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="container py-16 md:py-24">
          <div className="mx-auto max-w-3xl">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                Frequently Asked Questions
              </h2>
              <p className="text-lg text-muted-foreground">
                Everything you need to know about our pricing
              </p>
            </div>
            <Card className="border-2">
              <CardContent className="p-6">
                <Accordion type="single" collapsible className="w-full">
                  {pricingFAQs.map((faq, index) => (
                    <AccordionItem
                      key={index}
                      value={`item-${index}`}
                      className="border-b"
                    >
                      <AccordionTrigger className="text-left font-semibold hover:no-underline">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-t bg-gradient-to-b from-background to-muted/50 py-16 md:py-24">
          <div className="container">
            <Card className="mx-auto max-w-3xl border-2 bg-gradient-to-br from-primary/5 via-purple-500/5 to-blue-500/5">
              <CardContent className="p-12 text-center">
                <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                  Ready to get started?
                </h2>
                <p className="mb-8 text-lg text-muted-foreground">
                  Start your 14-day free trial today. No credit card required.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button
                    asChild
                    size="lg"
                    className="text-lg px-8 h-12 shadow-lg"
                  >
                    <Link
                      href={`/checkout?tier=${SUBSCRIPTION_TIERS.PRO}&billing=${billingCycle}`}
                    >
                      Start Free Trial
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="text-lg px-8 h-12 border-2"
                  >
                    <Link href="/contact">Contact Sales</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
      <FooterCustom />
    </div>
  );
}
