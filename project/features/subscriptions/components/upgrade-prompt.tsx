/**
 * UpgradePrompt Component
 *
 * Standardized upgrade prompt card for FeatureGate fallbacks.
 */

import Link from "next/link";
import { ArrowRight, LucideIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import {
  SubscriptionTier,
  getTierDescription,
} from "@/shared/constants/subscription.constants";
import { useTranslations } from "next-intl";

export interface UpgradePromptProps {
  /**
   * Required tier for the feature (null for free features - returns null)
   */
  requiredTier: SubscriptionTier | null;
  /**
   * Feature name
   */
  featureName: string;
  /**
   * Feature description
   */
  featureDescription?: string;
  /**
   * Icon for the feature
   */
  icon?: LucideIcon;
  /**
   * Custom className
   */
  className?: string;
}

export function UpgradePrompt({
  requiredTier,
  featureName,
  featureDescription,
  icon: Icon,
  className,
}: UpgradePromptProps) {
  // If no tier requirement, return null (free feature doesn't need upgrade prompt)
  if (requiredTier === null) {
    return null;
  }

  const t = useTranslations();
  const tierName = requiredTier.charAt(0).toUpperCase() + requiredTier.slice(1);
  const tierDescription = getTierDescription(requiredTier);

  return (
    <Card
      className={`border-2 bg-gradient-to-br from-primary/5 to-purple-500/5 ${className || ""}`}
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {Icon && <Icon className="h-5 w-5 text-primary" />}
          {t("subscription_upgrade_feature", { tier: tierName })}
        </CardTitle>
        <CardDescription>
          {t("subscription_available_in", { featureName, tierDescription })}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {featureDescription && (
          <p className="text-sm text-muted-foreground">{featureDescription}</p>
        )}
        <Button asChild className="w-full sm:w-auto">
          <Link href="/pricing">
            {t("subscription_upgrade_to", { tier: tierName })}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
