/**
 * Subscription Management Component
 *
 * Component for managing user subscriptions including viewing current tier,
 * usage statistics, upgrade/downgrade options, and cancellation.
 */

"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Progress } from "@/shared/components/ui/progress";
import { useApp } from "@/shared/contexts/app-context";
import { useSubscription } from "@/features/subscriptions/hooks/use-subscription";
import { getTierConfig } from "@/shared/constants/subscription.constants";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { useAsyncData } from "@/shared/hooks/use-async-data";
import { ErrorAlert } from "@/shared/components/custom-ui/error-alert";
import { ManageSubscriptionButton } from "@/features/subscriptions/components/manage-subscription-button";
import Link from "next/link";
import { TrendingUp, CheckCircle2 } from "lucide-react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface UsageStats {
  currentUsage: number;
  usageLimit: number | null;
  percentageUsed: number;
  limitReached?: boolean;
  resetDate?: string;
}

export function SubscriptionManagement() {
  const t = useTranslations();
  const { user } = useApp();
  const { role, isLoading: subscriptionLoading } = useSubscription();

  const {
    data: usageStats,
    loading,
    error,
  } = useAsyncData<UsageStats>(
    async () => {
      if (!user) {
        throw new Error("User not authenticated");
      }
      return authenticatedFetchJson<UsageStats>("/api/calculator/usage");
    },
    [user],
    {
      immediate: !!user,
      serviceName: "subscription-management",
      formatError: (err) =>
        err instanceof Error ? err.message : "Failed to load usage data",
    }
  );

  if (loading || subscriptionLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!role) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("account.subscription.no.active")}</CardTitle>
          <CardDescription>
            {t("account.subscription.subscribe.to.access")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/pricing">{t("common.view.pricing.plans")}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const tierConfig = getTierConfig(role);

  return (
    <div className="space-y-6">
      <ErrorAlert error={error} />

      {/* Current Subscription */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                {t("account.subscription.current.plan")}
                <Badge variant="default">
                  {t("account.subscription.active")}
                </Badge>
              </CardTitle>
              <CardDescription>
                {t("account.subscription.plan.price", {
                  name: tierConfig.name,
                  price: tierConfig.price,
                  billingCycle: tierConfig.billingCycle,
                })}
              </CardDescription>
            </div>
            <Button variant="outline" asChild>
              <Link href="/pricing">
                {t("account.subscription.change.plan")}
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">
                {t("account.subscription.billing.cycle")}
              </p>
              <p className="text-lg font-semibold capitalize">
                {tierConfig.billingCycle}
              </p>
            </div>
            {usageStats?.resetDate && (
              <div>
                <p className="text-sm text-muted-foreground">
                  {t("account.subscription.next.billing.date")}
                </p>
                <p className="text-lg font-semibold">
                  {new Date(usageStats.resetDate).toLocaleDateString()}
                </p>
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
              {t("account.subscription.usage.this.month")}
            </CardTitle>
            <CardDescription>
              {usageStats.usageLimit === null
                ? t("account.subscription.unlimited.calculations")
                : t("account.subscription.calculations.used", {
                    current: usageStats.currentUsage,
                    limit: usageStats.usageLimit,
                  })}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {usageStats.usageLimit !== null && (
              <>
                <Progress value={usageStats.percentageUsed} className="h-2" />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {t("account.subscription.percent.used", {
                      percentage: usageStats.percentageUsed,
                    })}
                  </span>
                  {usageStats.resetDate && (
                    <span className="text-muted-foreground">
                      {t("account.subscription.resets.on")}{" "}
                      {new Date(usageStats.resetDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </>
            )}

            {usageStats &&
              (usageStats.limitReached || usageStats.percentageUsed >= 100) && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {t("account.subscription.reached.limit.upgrade")}
                  </AlertDescription>
                </Alert>
              )}
          </CardContent>
        </Card>
      )}

      {/* Plan Features */}
      <Card>
        <CardHeader>
          <CardTitle>{t("account.subscription.plan.features")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <span className="text-sm">
                {tierConfig.features.maxCalculationsPerMonth === -1
                  ? t("account.subscription.unlimited.calculations.feature")
                  : t("account.subscription.calculations.per.month", {
                      count:
                        tierConfig.features.maxCalculationsPerMonth.toLocaleString(),
                    })}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <span className="text-sm">
                {t("account.subscription.calculator.types", {
                  count: tierConfig.features.calculationTypes.length,
                })}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <span className="text-sm">
                {t("account.subscription.export.to", {
                  formats: tierConfig.features.exportFormats
                    .join(", ")
                    .toUpperCase(),
                })}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <span className="text-sm">
                {t("account.subscription.support.level", {
                  level: tierConfig.features.supportLevel,
                })}
              </span>
            </li>
            {tierConfig.features.apiAccess && (
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span className="text-sm">
                  {t("account.subscription.api.access")}
                </span>
              </li>
            )}
          </ul>
        </CardContent>
      </Card>

      {/* Billing Actions */}
      <Card>
        <CardHeader>
          <CardTitle>
            {t("account.subscription.billing.subscription")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" asChild className="flex-1">
              <Link href="/pricing">
                {t("account.subscription.upgrade.plan")}
              </Link>
            </Button>
            <ManageSubscriptionButton className="flex-1">
              {t("account.subscription.manage.subscription")}
            </ManageSubscriptionButton>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("account.subscription.manage.stripe.portal")}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
