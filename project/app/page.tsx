/**
 * Homepage - Modern SaaS Design
 *
 * Modern SaaS landing page with hero section, features, and CTA.
 */

import Link from "next/link";
import { Metadata } from "next";
import { Button } from "@/shared/components/ui/button";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";
import { Card, CardContent } from "@/shared/components/ui/card";
import {
  Calculator,
  TrendingUp,
  Shield,
  Zap,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  BarChart3,
} from "lucide-react";

export const metadata: Metadata = generateBusinessMetadata({
  title:
    "Professional Calculator Suite - Financial Calculators for Your Business",
  description:
    "Calculate mortgages, loans, investments, and retirement planning with our professional calculator suite. Start your free trial today.",
  canonical: process.env.NEXT_PUBLIC_BASE_URL || "[BASE_URL]",
});

// Enable static generation with revalidation
export const revalidate = 3600; // Revalidate every hour

const REDIRECT_PATH = "/pricing";

export default async function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        {/* Hero Section - Modern SaaS Style */}
        <section className="relative overflow-hidden border-b">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-purple-500/5 to-blue-500/5" />
          <div className="container relative py-24 md:py-32 lg:py-40">
            <div className="mx-auto max-w-5xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/80 px-4 py-2 text-sm backdrop-blur-sm">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">
                  14-day free trial • No credit card required
                </span>
              </div>
              <h1 className="mb-6 text-5xl font-bold tracking-tight md:text-6xl lg:text-7xl">
                Financial Calculators
                <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
                  Built for Professionals
                </span>
              </h1>
              <p className="mb-10 text-xl text-muted-foreground md:text-2xl max-w-3xl mx-auto leading-relaxed">
                Powerful, accurate calculations for mortgages, loans,
                investments, and retirement planning. Trusted by thousands of
                professionals worldwide.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Button
                  asChild
                  size="lg"
                  className="text-lg px-8 h-12 shadow-lg hover:shadow-xl transition-all saas-button"
                >
                  <Link href={`/sign-up?redirect_url=${REDIRECT_PATH}`}>
                    Start Free Trial
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="text-lg px-8 h-12 border-2 saas-button"
                >
                  <Link href="/pricing">View Pricing</Link>
                </Button>
              </div>
              <p className="mt-6 text-sm text-muted-foreground">
                ✨ No credit card required • Cancel anytime • 14-day money-back
                guarantee
              </p>
            </div>
          </div>
        </section>

        {/* Trust Indicators */}
        <section className="border-b bg-muted/30 py-8">
          <div className="container">
            <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span>10,000+ Active Users</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span>99.9% Uptime</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span>Bank-Level Security</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span>24/7 Support</span>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section - Modern Grid */}
        <section className="container py-20 md:py-28">
          <div className="text-center mb-16">
            <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl lg:text-5xl">
              Everything You Need
            </h2>
            <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
              Professional-grade calculators with industry-standard formulas and
              detailed reporting
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="group border-2 transition-all hover:border-primary/50 hover:shadow-lg">
              <CardContent className="p-6">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-110">
                  <Calculator className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-xl font-semibold">
                  Mortgage Calculator
                </h3>
                <p className="text-sm text-muted-foreground">
                  Calculate monthly payments, total interest, and complete
                  amortization schedules with precision.
                </p>
              </CardContent>
            </Card>
            <Card className="group border-2 transition-all hover:border-primary/50 hover:shadow-lg">
              <CardContent className="p-6">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 transition-transform group-hover:scale-110">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-xl font-semibold">
                  Investment Calculator
                </h3>
                <p className="text-sm text-muted-foreground">
                  Plan your investments with compound interest calculations and
                  growth projections over time.
                </p>
              </CardContent>
            </Card>
            <Card className="group border-2 transition-all hover:border-primary/50 hover:shadow-lg">
              <CardContent className="p-6">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 transition-transform group-hover:scale-110">
                  <Shield className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-xl font-semibold">Loan Calculator</h3>
                <p className="text-sm text-muted-foreground">
                  Calculate loan payments, interest rates, and detailed
                  repayment schedules instantly.
                </p>
              </CardContent>
            </Card>
            <Card className="group border-2 transition-all hover:border-primary/50 hover:shadow-lg">
              <CardContent className="p-6">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 transition-transform group-hover:scale-110">
                  <Zap className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-xl font-semibold">
                  Retirement Planner
                </h3>
                <p className="text-sm text-muted-foreground">
                  Plan for retirement with comprehensive savings analysis and
                  income projections.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Benefits Section - Modern Layout */}
        <section className="border-y bg-gradient-to-b from-muted/50 to-background py-20 md:py-28">
          <div className="container">
            <div className="mx-auto max-w-4xl">
              <div className="mb-12 text-center">
                <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                  Why Professionals Choose CalcPro
                </h2>
              </div>
              <div className="grid gap-8 md:grid-cols-3">
                <div className="text-center">
                  <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                    <BarChart3 className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="mb-2 text-xl font-semibold">
                    Accurate Calculations
                  </h3>
                  <p className="text-muted-foreground">
                    Industry-standard formulas ensure precise results for all
                    your financial calculations
                  </p>
                </div>
                <div className="text-center">
                  <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-500/10">
                    <Shield className="h-8 w-8 text-purple-600" />
                  </div>
                  <h3 className="mb-2 text-xl font-semibold">Export & Share</h3>
                  <p className="text-muted-foreground">
                    Export results to PDF, Excel, or CSV. Share calculations
                    with your team or clients seamlessly
                  </p>
                </div>
                <div className="text-center">
                  <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10">
                    <Zap className="h-8 w-8 text-blue-600" />
                  </div>
                  <h3 className="mb-2 text-xl font-semibold">
                    Secure & Private
                  </h3>
                  <p className="text-muted-foreground">
                    Your data is encrypted and secure. We never share your
                    calculations with third parties
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section - Modern Design */}
        <section className="container py-20 md:py-28">
          <Card className="border-2 bg-gradient-to-br from-primary/5 via-purple-500/5 to-blue-500/5">
            <CardContent className="p-12 text-center">
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                Ready to Get Started?
              </h2>
              <p className="mb-8 mx-auto max-w-2xl text-lg text-muted-foreground">
                Join thousands of professionals who trust CalcPro for their
                financial planning needs. Start your free trial today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button
                  asChild
                  size="lg"
                  className="text-lg px-8 h-12 shadow-lg"
                >
                  <Link href="/pricing">
                    View Pricing Plans
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="text-lg px-8 h-12 border-2"
                >
                  <Link href="/contact">Contact Sales</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
      <FooterCustom />
    </div>
  );
}
