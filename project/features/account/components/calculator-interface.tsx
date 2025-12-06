/**
 * Calculator Interface Component
 *
 * Main calculator interface integrated into the account page.
 * Uses the same dynamic pattern as calculator-interactive.tsx for consistency.
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { FeatureGate } from "@/shared/components/subscriptions/FeatureGate";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import {
  getAllCalculatorConfigs,
  getCalculatorIcon,
} from "@/features/calculator/constants/calculator.constants";
import { getCalculatorComponent } from "@/shared/components/calculator/calculator-component-map";
import type { CalculationType } from "@/features/calculator/types/calculator.types";

export function CalculatorInterface() {
  const [selectedCalculator, setSelectedCalculator] =
    useState<CalculationType>("mortgage");

  return (
    <div className="space-y-6">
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
                <span className="hidden sm:inline">{config.shortName}</span>
                <span className="sm:hidden">{config.mobileLabel}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {getAllCalculatorConfigs().map((config) => {
          const CalculatorComponent = getCalculatorComponent(config.id);
          const requiredTier = config.tierRequirement;
          const tierName = requiredTier
            ? requiredTier.charAt(0).toUpperCase() + requiredTier.slice(1)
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
            <TabsContent key={config.id} value={config.id} className="mt-6">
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
                          {config.name} is available in {tierDescription} plans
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
    </div>
  );
}
