/**
 * Calculator Interface Component
 *
 * Main calculator interface integrated into the account page.
 */

"use client";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { FeatureGate } from "@/shared/components/subscriptions/FeatureGate";
import { CALCULATOR_TIER_REQUIREMENTS } from "@/shared/utils/permissions/calculator-permissions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import Link from "next/link";
import { Home, CreditCard, TrendingUp, Target } from "lucide-react";
import { getCalculatorComponent } from "@/shared/components/calculator/calculator-component-map";

// Use the centralized calculator component map for consistency
const MortgageCalculator = getCalculatorComponent("mortgage");
const LoanCalculator = getCalculatorComponent("loan");
const InvestmentCalculator = getCalculatorComponent("investment");
const RetirementCalculator = getCalculatorComponent("retirement");

export function CalculatorInterface() {
  return (
    <div className="space-y-6">
      <Tabs defaultValue="mortgage" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
          <TabsTrigger value="mortgage" className="flex items-center gap-2">
            <Home className="h-4 w-4" />
            Mortgage
          </TabsTrigger>
          <TabsTrigger value="loan" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Loan
          </TabsTrigger>
          <TabsTrigger value="investment" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Investment
          </TabsTrigger>
          <TabsTrigger value="retirement" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Retirement
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mortgage">
          <MortgageCalculator />
        </TabsContent>

        <TabsContent value="loan">
          <LoanCalculator />
        </TabsContent>

        <TabsContent value="investment">
          <FeatureGate
            requiredTier={CALCULATOR_TIER_REQUIREMENTS.investment!}
            fallback={
              <Card>
                <CardHeader>
                  <CardTitle>Pro Feature</CardTitle>
                  <CardDescription>
                    Investment calculator is available in Pro and Enterprise
                    plans
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild>
                    <Link href="/pricing">Upgrade to Pro</Link>
                  </Button>
                </CardContent>
              </Card>
            }
          >
            <InvestmentCalculator />
          </FeatureGate>
        </TabsContent>

        <TabsContent value="retirement">
          <FeatureGate
            requiredTier={CALCULATOR_TIER_REQUIREMENTS.retirement!}
            fallback={
              <Card>
                <CardHeader>
                  <CardTitle>Enterprise Feature</CardTitle>
                  <CardDescription>
                    Retirement calculator is available in Enterprise plans only
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild>
                    <Link href="/pricing">Upgrade to Enterprise</Link>
                  </Button>
                </CardContent>
              </Card>
            }
          >
            <RetirementCalculator />
          </FeatureGate>
        </TabsContent>
      </Tabs>
    </div>
  );
}
