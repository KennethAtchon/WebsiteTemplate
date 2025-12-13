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
import Link from "next/link";
import { SubscriptionTierConfig } from "@/shared/constants/subscription.constants";
import { cn } from "@/shared/utils/helpers/utils";

interface PricingCardProps {
  tier: SubscriptionTierConfig;
  tierKey: string;
  isPopular?: boolean;
  currentTier?: string | null;
  currentBillingCycle?: "monthly" | "annual" | null;
  onSelect?: (tierKey: string) => void;
}

export function PricingCard({
  tier,
  tierKey,
  isPopular = false,
  currentTier,
  currentBillingCycle,
  onSelect,
}: PricingCardProps) {
  const isCurrentTier = currentTier === tierKey;
  const isCurrentBillingCycle = currentBillingCycle === tier.billingCycle;
  const isCurrentPlan = isCurrentTier && isCurrentBillingCycle;

  // Determine action type
  const getActionType = ():
    | "current"
    | "upgrade"
    | "downgrade"
    | "switch-billing"
    | "subscribe" => {
    if (isCurrentPlan) return "current";
    if (!currentTier) return "subscribe";

    const tierOrder = { basic: 1, pro: 2, enterprise: 3 };
    const currentTierOrder =
      tierOrder[currentTier as keyof typeof tierOrder] || 0;
    const targetTierOrder = tierOrder[tierKey as keyof typeof tierOrder] || 0;

    if (isCurrentTier && !isCurrentBillingCycle) {
      return "switch-billing";
    }

    if (targetTierOrder > currentTierOrder) {
      return "upgrade";
    }

    if (targetTierOrder < currentTierOrder) {
      return "downgrade";
    }

    return "subscribe";
  };

  const actionType = getActionType();

  const getButtonText = (): string => {
    switch (actionType) {
      case "current":
        return "Current Plan";
      case "upgrade":
        return "Upgrade";
      case "downgrade":
        return "Downgrade";
      case "switch-billing":
        return tier.billingCycle === "annual"
          ? "Switch to Annual"
          : "Switch to Monthly";
      default:
        return "Get Started";
    }
  };

  const getButtonVariant = (): "default" | "outline" => {
    if (actionType === "current" || actionType === "downgrade") {
      return "outline";
    }
    return "default";
  };

  return (
    <Card
      className={cn(
        "relative flex flex-col transition-all duration-300",
        isCurrentPlan
          ? "border-2 border-muted bg-muted/30 opacity-70 shadow-none"
          : isPopular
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
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-2xl font-bold">{tier.name}</CardTitle>
          {isCurrentPlan && (
            <Badge variant="secondary" className="whitespace-nowrap">
              Current
            </Badge>
          )}
        </div>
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
        {actionType === "current" ? (
          <Button
            variant="outline"
            className="w-full h-12 font-semibold"
            disabled
          >
            {getButtonText()}
          </Button>
        ) : (
          <Button
            className={cn(
              "w-full h-12 text-base font-semibold transition-all hover:scale-105",
              isPopular &&
                actionType !== "downgrade" &&
                "bg-gradient-to-r from-primary to-purple-600 hover:shadow-lg"
            )}
            variant={getButtonVariant()}
            onClick={() => onSelect?.(tierKey)}
            asChild
          >
            <Link
              href={`/checkout?tier=${tierKey}&billing=${tier.billingCycle}`}
              className="flex items-center justify-center gap-2"
            >
              {getButtonText()}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
