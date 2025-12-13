/**
 * Pricing Interactive Component - Client Component
 *
 * Handles interactive parts of pricing page: billing cycle toggle and subscription fetching
 */

"use client";

import {
  useState,
  useEffect,
  startTransition,
  useCallback,
  useRef,
} from "react";
import dynamic from "next/dynamic";
import { PricingCard } from "@/shared/components/saas/PricingCard";
import {
  getTierConfig,
  SUBSCRIPTION_TIERS,
} from "@/shared/constants/subscription.constants";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Card, CardContent } from "@/shared/components/ui/card";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { getAuth } from "firebase/auth";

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
  /**
   * Current subscription data fetched in Server Component.
   */
  currentSubscription?: {
    tier: string | null;
    billingCycle: "monthly" | "annual" | null;
  } | null;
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
  currentSubscription,
}: PricingInteractiveProps) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">(
    initialBillingCycle
  );
  const [currentTier, setCurrentTier] = useState<string | null>(initialTier);
  const [currentBillingCycle, setCurrentBillingCycle] = useState<
    "monthly" | "annual" | null
  >(initialCurrentBillingCycle);

  // Update state when subscription data is available from Server Component
  useEffect(() => {
    if (currentSubscription) {
      startTransition(() => {
        setCurrentTier(currentSubscription.tier);
        setCurrentBillingCycle(currentSubscription.billingCycle);

        // Set billing cycle toggle to match current subscription if available
        if (currentSubscription.billingCycle) {
          setBillingCycle(currentSubscription.billingCycle);
        }
      });
    }
  }, [currentSubscription]);

  /**
   * Public pages (like /pricing) won't have an Authorization header on first render,
   * so Server Components can't reliably detect the logged-in user.
   *
   * As a fallback, fetch the current subscription client-side once Firebase Auth is ready.
   */
  const fetchSubscriptionFromApi = useCallback(async () => {
    // Only attempt when the user is authenticated client-side
    const auth = getAuth();
    if (!auth.currentUser) return;

    const data = await authenticatedFetchJson<{
      tier: string | null;
      billingCycle: "monthly" | "annual" | null;
    }>("/api/subscriptions/current");

    startTransition(() => {
      setCurrentTier(data.tier);
      setCurrentBillingCycle(data.billingCycle);
      if (data.billingCycle) {
        setBillingCycle(data.billingCycle);
      }
    });
  }, []);

  const isClientFetchInFlight = useRef(false);

  useEffect(() => {
    // If the server already provided subscription context, no need for client fallback.
    if (currentSubscription) return;

    const auth = getAuth();

    const attempt = async () => {
      if (isClientFetchInFlight.current) return;
      isClientFetchInFlight.current = true;
      try {
        await fetchSubscriptionFromApi();
      } catch {
        // If the user is not authenticated (or API fails), keep the pricing page usable.
      } finally {
        isClientFetchInFlight.current = false;
      }
    };

    // Attempt immediately (covers cases where auth.currentUser is already set)
    void attempt();

    // Also attempt when auth state changes (covers sign-in while on /pricing)
    const unsubscribe = auth.onAuthStateChanged(() => {
      void attempt();
    });

    return () => unsubscribe();
  }, [currentSubscription, fetchSubscriptionFromApi]);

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
