/**
 * Calculator Interactive Component - Client Component
 *
 * Handles interactive parts of calculator page: calculator selection, usage stats, and calculator components
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import { Calculator, AlertCircle, ArrowRight, Zap } from "lucide-react";
import { useAuth } from "@/features/auth/components/firebase-provider";
import { useCalculator } from "@/features/calculator/hooks/use-calculator";
import type { CalculationType } from "@/features/calculator/types/calculator.types";
import {
  getAllCalculatorConfigs,
  getCalculatorIcon,
} from "@/features/calculator/constants/calculator.constants";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import { getCalculatorComponent } from "@/shared/components/calculator/calculator-component-map";
import { FeatureGate } from "@/shared/components/subscriptions/FeatureGate";
import { UsageMeter } from "@/shared/components/saas/UsageMeter";

export function CalculatorInteractive() {
  const { user } = useAuth();
  const { usageStats, usageLimitReached } = useCalculator();
  const [selectedCalculator, setSelectedCalculator] =
    useState<CalculationType>("mortgage");

  if (!user) {
    return (
      <Card className="mx-auto max-w-md border-2">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Calculator className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Access Required</CardTitle>
          <CardDescription>
            Please sign in to access our professional calculator suite
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button asChild className="w-full h-11">
            <Link href="/sign-in">Sign In</Link>
          </Button>
          <Button asChild variant="outline" className="w-full h-11">
            <Link href="/pricing">View Pricing</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* Usage Stats Card */}
      {usageStats && (
        <Card className="mb-6 border-2 bg-gradient-to-r from-primary/5 to-purple-500/5">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Monthly Usage
                </p>
                <p className="text-2xl font-bold">
                  {usageStats.currentUsage} /{" "}
                  {usageStats.usageLimit === null
                    ? "∞"
                    : usageStats.usageLimit.toLocaleString()}
                </p>
              </div>
              {usageStats.usageLimit !== null && (
                <div className="flex-1 max-w-md">
                  <UsageMeter
                    currentUsage={usageStats.currentUsage}
                    usageLimit={usageStats.usageLimit}
                  />
                </div>
              )}
              {usageStats.usageLimit === null && (
                <div className="flex items-center gap-2 rounded-lg bg-green-500/10 px-3 py-1.5">
                  <Zap className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-600">
                    Unlimited
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Usage Limit Alert */}
      {usageLimitReached && (
        <Alert variant="destructive" className="mb-6 border-2">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span className="font-medium">
              You've reached your monthly calculation limit
            </span>
            <Button asChild variant="outline" size="sm" className="ml-4">
              <Link href="/pricing">
                Upgrade Plan
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Calculator Tabs */}
      <Card className="border-2">
        <CardContent className="p-6">
          <Tabs
            value={selectedCalculator}
            onValueChange={(value) =>
              setSelectedCalculator(value as CalculationType)
            }
            className="space-y-6"
          >
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto p-1 bg-muted/50">
              {getAllCalculatorConfigs().map((config) => {
                const Icon = getCalculatorIcon(config.id);
                return (
                  <TabsTrigger
                    key={config.id}
                    value={config.id}
                    className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">
                      {config.shortName}
                    </span>
                    <span className="sm:hidden">{config.mobileLabel}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {getAllCalculatorConfigs().map((config) => {
              const CalculatorComponent = getCalculatorComponent(config.id);
              const requiredTier = config.tierRequirement;
              const tierName = requiredTier
                ? requiredTier.charAt(0).toUpperCase() +
                  requiredTier.slice(1)
                : null;
              const Icon = getCalculatorIcon(config.id);
              const tierDescription =
                requiredTier === "basic"
                  ? "Basic and higher"
                  : requiredTier === "pro"
                    ? "Pro and Enterprise"
                    : requiredTier === "enterprise"
                      ? "Enterprise"
                      : "";

              return (
                <TabsContent
                  key={config.id}
                  value={config.id}
                  className="mt-6"
                >
                  {requiredTier ? (
                    <FeatureGate
                      requiredTier={requiredTier}
                      fallback={
                        <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <Icon className="h-5 w-5 text-primary" />
                              {tierName} Feature
                            </CardTitle>
                            <CardDescription>
                              {config.name} is available in{" "}
                              {tierDescription} plans
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <p className="text-sm text-muted-foreground">
                              {config.longDescription}
                            </p>
                            <Button asChild className="w-full sm:w-auto">
                              <Link href="/pricing">
                                Upgrade to {tierName}
                                <ArrowRight className="ml-2 h-4 w-4" />
                              </Link>
                            </Button>
                          </CardContent>
                        </Card>
                      }
                    >
                      <CalculatorComponent />
                    </FeatureGate>
                  ) : (
                    <CalculatorComponent />
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </CardContent>
      </Card>
    </>
  );
}
