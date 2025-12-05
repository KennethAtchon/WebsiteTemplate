/**
 * Calculator Page - Modern SaaS Design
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
import { Calculator, Home, TrendingUp, Target, CreditCard, AlertCircle, ArrowRight, Zap } from 'lucide-react';
import { FeatureGate } from '@/shared/components/subscriptions/FeatureGate';
import { SUBSCRIPTION_TIERS } from '@/shared/constants/subscription.constants';
import { CALCULATOR_TIER_REQUIREMENTS } from '@/shared/utils/permissions/calculator-permissions';
import { UsageMeter } from '@/shared/components/saas/UsageMeter';

export default function CalculatorPage() {
  const { user } = useAuth();
  const { usageStats, usageLimitReached } = useCalculator();
  const [selectedCalculator, setSelectedCalculator] = useState<string>('mortgage');

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
        <NavBar />
        <main className="flex-1">
          <div className="container mx-auto px-4 py-16 md:py-24">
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
          </div>
        </main>
        <FooterCustom />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-7xl">
          {/* Header Section */}
          <div className="mb-8 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Calculator className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                  Financial Calculators
                </h1>
                <p className="text-lg text-muted-foreground mt-1">
                  Professional calculation tools for mortgages, loans, investments, and retirement planning
                </p>
              </div>
            </div>
          </div>

          {/* Usage Stats Card */}
          {usageStats && (
            <Card className="mb-6 border-2 bg-gradient-to-r from-primary/5 to-purple-500/5">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">Monthly Usage</p>
                    <p className="text-2xl font-bold">
                      {usageStats.currentUsage} / {usageStats.usageLimit === null ? '∞' : usageStats.usageLimit.toLocaleString()}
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
                      <span className="text-sm font-medium text-green-600">Unlimited</span>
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
              <Tabs value={selectedCalculator} onValueChange={setSelectedCalculator} className="space-y-6">
                <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto p-1 bg-muted/50">
                  <TabsTrigger 
                    value="mortgage" 
                    className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                  >
                    <Home className="h-4 w-4" />
                    <span className="hidden sm:inline">Mortgage</span>
                    <span className="sm:hidden">Home</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="loan" 
                    className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                  >
                    <CreditCard className="h-4 w-4" />
                    Loan
                  </TabsTrigger>
                  <TabsTrigger 
                    value="investment" 
                    className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                  >
                    <TrendingUp className="h-4 w-4" />
                    <span className="hidden sm:inline">Investment</span>
                    <span className="sm:hidden">Invest</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="retirement" 
                    className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                  >
                    <Target className="h-4 w-4" />
                    <span className="hidden sm:inline">Retirement</span>
                    <span className="sm:hidden">Retire</span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="mortgage" className="mt-6">
                  <MortgageCalculator />
                </TabsContent>

                <TabsContent value="loan" className="mt-6">
                  <LoanCalculator />
                </TabsContent>

                <TabsContent value="investment" className="mt-6">
                  <FeatureGate
                    requiredTier={CALCULATOR_TIER_REQUIREMENTS.investment!}
                    fallback={
                      <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-primary" />
                            Pro Feature
                          </CardTitle>
                          <CardDescription>
                            Investment calculator is available in Pro and Enterprise plans
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <p className="text-sm text-muted-foreground">
                            Upgrade to unlock advanced investment calculations with detailed projections and analysis.
                          </p>
                          <Button asChild className="w-full sm:w-auto">
                            <Link href="/pricing">
                              Upgrade to Pro
                              <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                          </Button>
                        </CardContent>
                      </Card>
                    }
                  >
                    <InvestmentCalculator />
                  </FeatureGate>
                </TabsContent>

                <TabsContent value="retirement" className="mt-6">
                  <FeatureGate
                    requiredTier={CALCULATOR_TIER_REQUIREMENTS.retirement!}
                    fallback={
                      <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Target className="h-5 w-5 text-primary" />
                            Enterprise Feature
                          </CardTitle>
                          <CardDescription>
                            Retirement calculator is available in Enterprise plans only
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <p className="text-sm text-muted-foreground">
                            Upgrade to Enterprise to unlock comprehensive retirement planning tools with detailed savings analysis.
                          </p>
                          <Button asChild className="w-full sm:w-auto">
                            <Link href="/pricing">
                              Upgrade to Enterprise
                              <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                          </Button>
                        </CardContent>
                      </Card>
                    }
                  >
                    <RetirementCalculator />
                  </FeatureGate>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
