/**
 * Calculator Page
 * 
 * Main calculator page with calculator type selection and usage tracking.
 */

'use client';

import { useState } from 'react';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';
import {
  MortgageCalculator,
  LoanCalculator,
  InvestmentCalculator,
  RetirementCalculator,
} from '@/shared/components/calculator';
import { useAuth } from '@/features/auth/components/firebase-provider';
import { useCalculator } from '@/features/calculator/hooks/use-calculator';
import { Alert, AlertDescription } from '@/shared/components/ui/alert';
import { Button } from '@/shared/components/ui/button';
import Link from 'next/link';
import { Calculator, Home, TrendingUp, Target, CreditCard } from 'lucide-react';
import { FeatureGate } from '@/shared/components/saas/FeatureGate';
import { SUBSCRIPTION_TIERS } from '@/shared/constants/subscription.constants';

export default function CalculatorPage() {
  const { user } = useAuth();
  const { usageStats, usageLimitReached } = useCalculator();
  const [selectedCalculator, setSelectedCalculator] = useState<string>('mortgage');

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col">
        <NavBar />
        <main className="flex-1">
          <div className="container mx-auto px-4 py-16">
            <Card>
              <CardHeader>
                <CardTitle>Access Required</CardTitle>
                <CardDescription>
                  Please sign in to access the calculator
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild>
                  <Link href="/sign-in">Sign In</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
        <FooterCustom />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-6 space-y-2">
            <h1 className="text-3xl font-bold">Financial Calculators</h1>
            <p className="text-muted-foreground">
              Professional calculation tools for mortgages, loans, investments, and retirement planning
            </p>
          </div>

          {/* Usage Stats */}
          {usageStats && (
            <Alert className="mb-6">
              <AlertDescription className="flex items-center justify-between">
                <span>
                  Usage: {usageStats.currentUsage} / {usageStats.usageLimit === null ? '∞' : usageStats.usageLimit} calculations this month
                </span>
                {usageStats.usageLimit !== null && (
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-32 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${Math.min(usageStats.percentageUsed, 100)}%` }}
                      />
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {usageStats.percentageUsed}%
                    </span>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}

          {usageLimitReached && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>
                You have reached your monthly calculation limit. Please upgrade your plan to continue using the calculators.
              </AlertDescription>
            </Alert>
          )}

          <Tabs value={selectedCalculator} onValueChange={setSelectedCalculator} className="space-y-6">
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
                requiredTier={SUBSCRIPTION_TIERS.PRO}
                fallback={
                  <Card>
                    <CardHeader>
                      <CardTitle>Pro Feature</CardTitle>
                      <CardDescription>
                        Investment calculator is available in Pro and Enterprise plans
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
                requiredTier={SUBSCRIPTION_TIERS.PRO}
                fallback={
                  <Card>
                    <CardHeader>
                      <CardTitle>Pro Feature</CardTitle>
                      <CardDescription>
                        Retirement calculator is available in Pro and Enterprise plans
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
                <RetirementCalculator />
              </FeatureGate>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}

