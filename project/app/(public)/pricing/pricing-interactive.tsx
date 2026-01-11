/**
 * Pricing Interactive Component - Client Component
 *
 * Handles interactive parts of pricing page: billing cycle toggle and subscription fetching
 */

"use client";

import { useState, useEffect, startTransition } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { PricingCard } from "@/shared/components/saas/PricingCard";
import {
  getTierConfig,
  SUBSCRIPTION_TIERS,
} from "@/shared/constants/subscription.constants";
import { useApp } from "@/shared/contexts/app-context";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Card, CardContent } from "@/shared/components/ui/card";
import useSWR from "swr";
import { useSWRFetcher } from "@/shared/hooks/use-swr-fetcher";

// Dynamically import FeatureComparison to reduce initial bundle size
const FeatureComparison = dynamic(
  () =>
    import("@/shared/components/saas/FeatureComparison").then((mod) => ({
      default: mod.FeatureComparison,
    })),
  {
    loading: () => (
      <div className="flex items-center justify-center p-8">
        <div className="animate-pulse text-muted-foreground">
          Loading comparison table...
        </div>
      </div>
    ),
    ssr: false,
  }
);

interface PricingInteractiveProps {
  initialBillingCycle?: "monthly" | "annual";
  initialTier?: string | null;
  initialCurrentBillingCycle?: "monthly" | "annual" | null;
}

// Calculate savings for annual billing
function getAnnualSavings(
  tier: (typeof SUBSCRIPTION_TIERS)[keyof typeof SUBSCRIPTION_TIERS]
) {
  const monthlyConfig = getTierConfig(tier, "monthly");
  const annualConfig = getTierConfig(tier, "annual");
  const monthlyTotal = monthlyConfig.price * 12;
  const savings = monthlyTotal - annualConfig.price;
  const percentage = Math.round((savings / monthlyTotal) * 100);
  return { savings, percentage };
}

// Billing Cycle Toggle Component
export function PricingToggle({
  billingCycle,
  onBillingCycleChange,
}: {
  billingCycle: "monthly" | "annual";
  onBillingCycleChange: (cycle: "monthly" | "annual") => void;
}) {
  const basicSavings = getAnnualSavings(SUBSCRIPTION_TIERS.BASIC);
  const proSavings = getAnnualSavings(SUBSCRIPTION_TIERS.PRO);
  const enterpriseSavings = getAnnualSavings(SUBSCRIPTION_TIERS.ENTERPRISE);

  return (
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
          onBillingCycleChange(
            billingCycle === "monthly" ? "annual" : "monthly"
          )
        }
        className="relative w-14 h-7 rounded-full"
        aria-label={`Switch to ${billingCycle === "monthly" ? "annual" : "monthly"} billing`}
        aria-pressed={billingCycle === "annual"}
      >
        <span
          className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-primary transition-transform ${
            billingCycle === "annual" ? "translate-x-7" : "translate-x-0"
          }`}
          aria-hidden="true"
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
            aria-label={`Save up to ${Math.max(
              basicSavings.percentage,
              proSavings.percentage,
              enterpriseSavings.percentage
            )}% with annual billing`}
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
  );
}

// Pricing Cards Component
export function PricingCards({
  billingCycle,
  currentTier,
  currentBillingCycle,
}: {
  billingCycle: "monthly" | "annual";
  currentTier: string | null;
  currentBillingCycle: "monthly" | "annual" | null;
}) {
  return (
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
  );
}

// Feature Comparison Component
export function PricingFeatureComparison() {
  return (
    <section className="border-y py-16 md:py-24">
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
  );
}

// Main component that manages state and renders everything
export function PricingInteractive({
  initialBillingCycle = "monthly",
  initialTier = null,
  initialCurrentBillingCycle = null,
}: PricingInteractiveProps) {
  const t = useTranslations();
  const { user } = useApp();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">(
    initialBillingCycle
  );
  const [currentTier, setCurrentTier] = useState<string | null>(initialTier);
  const [currentBillingCycle, setCurrentBillingCycle] = useState<
    "monthly" | "annual" | null
  >(initialCurrentBillingCycle);

  const fetcher = useSWRFetcher<{
    tier: string | null;
    billingCycle: "monthly" | "annual" | null;
  }>();

  // Use SWR for current subscription - automatic caching and deduplication
  const { data: subscriptionData } = useSWR<{
    tier: string | null;
    billingCycle: "monthly" | "annual" | null;
  }>(
    initialTier === undefined && user ? "/api/subscriptions/current" : null,
    fetcher,
    {
      // Don't throw on error - user might not have a subscription
      onError: (error) => {
        console.debug(
          t("common_no_subscription_found_or_error_fetching_subscripti"),
          error
        );
      },
    }
  );

  // Update state when subscription data loads
  useEffect(() => {
    if (initialTier !== undefined || !subscriptionData) {
      return;
    }

    // Use startTransition to batch state updates and avoid cascading renders
    startTransition(() => {
      setCurrentTier(subscriptionData.tier);
      setCurrentBillingCycle(subscriptionData.billingCycle);

      // Set billing cycle toggle to match current subscription if available
      if (subscriptionData.billingCycle) {
        setBillingCycle(subscriptionData.billingCycle);
      }
    });
  }, [subscriptionData, initialTier]);

  return (
    <>
      {/* Billing Cycle Toggle */}
      <div className="container">
        <div className="mx-auto max-w-4xl">
          <PricingToggle
            billingCycle={billingCycle}
            onBillingCycleChange={setBillingCycle}
          />
        </div>
      </div>

      {/* Cards Section - Full Width */}
      <section className="container py-16 md:py-24">
        <PricingCards
          billingCycle={billingCycle}
          currentTier={currentTier}
          currentBillingCycle={currentBillingCycle}
        />
      </section>

      {/* Feature Comparison */}
      <PricingFeatureComparison />
    </>
  );
}
