/**
 * Pricing Card Component - Modern SaaS Design
 *
 * Reusable pricing card component for displaying subscription tiers with modern SaaS styling.
 */

"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Check, Sparkles, ArrowRight } from "lucide-react";
import { SubscriptionTierConfig } from "@/shared/constants/subscription.constants";
import { cn } from "@/shared/utils/helpers/utils";
import { useSubscription } from "@/features/subscriptions/hooks/use-subscription";
import { usePortalLink } from "@/shared/hooks/use-portal-link";

interface PricingCardProps {
  tier: SubscriptionTierConfig;
  tierKey: string;
  isPopular?: boolean;
}

export function PricingCard({
  tier,
  tierKey,
  isPopular = false,
}: PricingCardProps) {
  const { role } = useSubscription();
  const { portalUrl, isLoading: portalLoading } = usePortalLink();
  const hasSubscription = !!role;

  const handleButtonClick = () => {
    if (hasSubscription && portalUrl) {
      // User has subscription - redirect to portal
      window.location.href = portalUrl;
    } else if (!hasSubscription) {
      // User doesn't have subscription - go to checkout for new subscription
      window.location.href = `/checkout?tier=${tierKey}&billing=${tier.billingCycle}`;
    }
  };

  const buttonText = hasSubscription ? "Manage Subscription" : "Get Started";
  const isButtonDisabled = hasSubscription && (!portalUrl || portalLoading);

  return (
    <Card
      className={cn(
        "relative flex flex-col transition-all duration-300",
        isPopular
          ? "border-2 border-primary shadow-xl scale-105 bg-gradient-to-br from-primary/5 to-purple-500/5"
          : "border-2 hover:border-primary/50 hover:shadow-lg"
      )}
    >
      {isPopular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
          <Badge className="bg-gradient-to-r from-primary to-purple-600 text-white px-4 py-1.5 text-sm font-semibold shadow-lg">
            <Sparkles className="h-3 w-3 mr-1.5" />
            Most Popular
          </Badge>
        </div>
      )}

      <CardHeader className="pb-6">
        <CardTitle className="text-2xl font-bold mb-2">{tier.name}</CardTitle>
        <CardDescription className="space-y-1">
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-bold text-foreground">
              ${tier.price.toFixed(2)}
            </span>
            <span className="text-muted-foreground text-lg">
              {tier.billingCycle === "monthly" ? "/month" : "/year"}
            </span>
          </div>
          {tier.billingCycle === "annual" && (
            <p className="text-sm text-muted-foreground">
              (${(tier.price / 12).toFixed(2)}/month)
            </p>
          )}
          <p className="text-sm text-muted-foreground pt-1">
            14-day free trial included
          </p>
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-4 pb-6">
        <ul className="space-y-3.5">
          <li className="flex items-start gap-3">
            <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Check className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-sm leading-relaxed">
              {tier.features.maxCalculationsPerMonth === -1 ? (
                <span className="font-semibold">Unlimited</span>
              ) : (
                <span className="font-semibold">
                  {tier.features.maxCalculationsPerMonth.toLocaleString()}
                </span>
              )}{" "}
              calculations/month
            </span>
          </li>
          <li className="flex items-start gap-3">
            <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Check className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-sm leading-relaxed">
              <span className="font-semibold">
                {tier.features.calculationTypes.length}
              </span>{" "}
              calculator types
            </span>
          </li>
          <li className="flex items-start gap-3">
            <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Check className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-sm leading-relaxed">
              Export to{" "}
              <span className="font-semibold">
                {tier.features.exportFormats.join(", ").toUpperCase()}
              </span>
            </span>
          </li>
          <li className="flex items-start gap-3">
            <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Check className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-sm leading-relaxed">
              <span className="font-semibold capitalize">
                {tier.features.supportLevel}
              </span>{" "}
              support
            </span>
          </li>
          {tier.features.apiAccess && (
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Check className="h-3.5 w-3.5 text-primary" />
              </div>
              <span className="text-sm leading-relaxed">
                <span className="font-semibold">API Access</span> included
              </span>
            </li>
          )}
          {tier.features.customBranding && (
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Check className="h-3.5 w-3.5 text-primary" />
              </div>
              <span className="text-sm leading-relaxed">
                <span className="font-semibold">Custom Branding</span> available
              </span>
            </li>
          )}
        </ul>
      </CardContent>

      <CardFooter className="pt-6">
        <Button
          className={cn(
            "w-full h-12 text-base font-semibold transition-all hover:scale-105",
            isPopular &&
              !hasSubscription &&
              "bg-gradient-to-r from-primary to-purple-600 hover:shadow-lg"
          )}
          variant="default"
          onClick={handleButtonClick}
          disabled={isButtonDisabled}
        >
          <span className="flex items-center justify-center gap-2">
            {portalLoading && hasSubscription ? "Loading..." : buttonText}
            {!portalLoading && <ArrowRight className="h-4 w-4" />}
          </span>
        </Button>
      </CardFooter>
    </Card>
  );
}
