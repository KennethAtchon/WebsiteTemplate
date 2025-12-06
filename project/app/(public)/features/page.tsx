/**
 * Features Page - Modern SaaS Design
 *
 * Comprehensive overview of calculator features, capabilities, and use cases.
 */

import Link from "next/link";
import { Metadata } from "next";
import { Button } from "@/shared/components/ui/button";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  Calculator,
  TrendingUp,
  Shield,
  BarChart3,
  FileText,
  Download,
  Lock,
  Globe,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";

export const metadata: Metadata = generateBusinessMetadata({
  title: "Features - Professional Calculator Suite",
  description:
    "Discover powerful calculator features including mortgage, loan, investment, and retirement planning tools. Export to multiple formats and access via API.",
  canonical: process.env.NEXT_PUBLIC_BASE_URL
    ? `${process.env.NEXT_PUBLIC_BASE_URL}/features`
    : "/features",
});

// Enable static generation with revalidation
export const revalidate = 3600; // Revalidate every hour

const CALCULATOR_FEATURES = [
  {
    icon: Calculator,
    title: "Mortgage Calculator",
    description:
      "Calculate monthly mortgage payments, total interest, and complete amortization schedules. Perfect for homebuyers and real estate professionals.",
    features: [
      "Principal and interest calculations",
      "Property tax and insurance estimates",
      "Complete amortization schedules",
      "PMI calculations",
      "Refinancing analysis",
    ],
    availableIn: ["basic", "pro", "enterprise"],
  },
  {
    icon: TrendingUp,
    title: "Loan Calculator",
    description:
      "Calculate loan payments, interest rates, and repayment schedules for personal loans, auto loans, and more.",
    features: [
      "Fixed and variable rate calculations",
      "Payment amount optimization",
      "Interest rate analysis",
      "Loan term comparisons",
      "Early payoff calculations",
    ],
    availableIn: ["basic", "pro", "enterprise"],
  },
  {
    icon: BarChart3,
    title: "Investment Calculator",
    description:
      "Plan your investments with compound interest calculations, growth projections, and portfolio analysis tools.",
    features: [
      "Compound interest calculations",
      "Future value projections",
      "Contribution planning",
      "ROI analysis",
      "Multiple investment scenarios",
    ],
    availableIn: ["pro", "enterprise"],
  },
  {
    icon: Shield,
    title: "Retirement Planner",
    description:
      "Comprehensive retirement planning with savings analysis, income projections, and retirement readiness assessments.",
    features: [
      "Retirement savings goals",
      "Income projections",
      "Social Security estimates",
      "Withdrawal strategies",
      "Retirement readiness score",
    ],
    availableIn: ["pro", "enterprise"],
  },
];

const PLATFORM_FEATURES = [
  {
    icon: Download,
    title: "Multiple Export Formats",
    description:
      "Export your calculations in PDF, Excel, CSV, or via API. Choose the format that works best for your workflow.",
    tiers: {
      basic: "PDF",
      pro: "PDF, Excel, CSV",
      enterprise: "PDF, Excel, CSV, API",
    },
  },
  {
    icon: Lock,
    title: "Secure & Private",
    description:
      "Bank-level encryption ensures your financial data remains secure. We never share your calculations with third parties.",
    tiers: {
      basic: "Standard security",
      pro: "Enhanced security",
      enterprise: "Enterprise-grade security",
    },
  },
  {
    icon: Globe,
    title: "Access Anywhere",
    description:
      "Use CalcPro on any device - desktop, tablet, or mobile. All calculations sync across your devices automatically.",
    tiers: {
      basic: "Web access",
      pro: "Web + mobile optimized",
      enterprise: "Web + mobile + API access",
    },
  },
  {
    icon: FileText,
    title: "Calculation History",
    description:
      "Access your complete calculation history. Review past calculations, export reports, and track your financial planning over time.",
    tiers: {
      basic: "30 days history",
      pro: "1 year history",
      enterprise: "Unlimited history",
    },
  },
];

const USE_CASES = [
  {
    title: "Real Estate Professionals",
    description:
      "Help clients understand mortgage options, calculate payments, and analyze refinancing opportunities.",
    icon: Calculator,
  },
  {
    title: "Financial Advisors",
    description:
      "Create detailed investment projections and retirement plans for your clients with professional-grade calculations.",
    icon: TrendingUp,
  },
  {
    title: "Small Business Owners",
    description:
      "Plan business loans, analyze investment opportunities, and make informed financial decisions.",
    icon: BarChart3,
  },
  {
    title: "Personal Finance",
    description:
      "Plan your financial future with accurate calculations for mortgages, loans, investments, and retirement.",
    icon: Shield,
  },
];

export default function FeaturesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-purple-500/5 to-blue-500/5" />
          <div className="container relative py-16 md:py-24">
            <div className="mx-auto max-w-4xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/80 px-4 py-2 text-sm backdrop-blur-sm">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">Powerful Features</span>
              </div>
              <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
                Everything You Need to{" "}
                <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
                  Calculate with Confidence
                </span>
              </h1>
              <p className="text-xl text-muted-foreground md:text-2xl max-w-2xl mx-auto">
                Professional-grade calculators with industry-standard formulas,
                detailed reporting, and flexible export options.
              </p>
            </div>
          </div>
        </section>

        {/* Calculator Features */}
        <section className="container py-16 md:py-24">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
              Calculator Types
            </h2>
            <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
              Four powerful calculators designed for different financial
              planning needs
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-2">
            {CALCULATOR_FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={index}
                  className="border-2 hover:shadow-lg transition-shadow"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                        <Icon className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex gap-1">
                        {feature.availableIn.map((tier) => (
                          <Badge
                            key={tier}
                            variant="outline"
                            className="text-xs capitalize"
                          >
                            {tier}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <CardTitle className="text-2xl">{feature.title}</CardTitle>
                    <CardDescription className="text-base mt-2">
                      {feature.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {feature.features.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-sm"
                        >
                          <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Platform Features */}
        <section className="border-y bg-muted/30 py-16 md:py-24">
          <div className="container">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                Platform Features
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Powerful tools and capabilities that make CalcPro the best
                choice for financial calculations
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {PLATFORM_FEATURES.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <Card
                    key={index}
                    className="border-2 hover:shadow-lg transition-shadow"
                  >
                    <CardHeader>
                      <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                        <Icon className="h-6 w-6 text-primary" />
                      </div>
                      <CardTitle className="text-xl">{feature.title}</CardTitle>
                      <CardDescription className="mt-2">
                        {feature.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 pt-4 border-t">
                        <div className="text-xs font-semibold text-muted-foreground uppercase">
                          Available In:
                        </div>
                        <div className="space-y-1">
                          <div className="text-sm">
                            <span className="font-medium">Basic:</span>{" "}
                            {feature.tiers.basic}
                          </div>
                          <div className="text-sm">
                            <span className="font-medium">Pro:</span>{" "}
                            {feature.tiers.pro}
                          </div>
                          <div className="text-sm">
                            <span className="font-medium">Enterprise:</span>{" "}
                            {feature.tiers.enterprise}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Use Cases */}
        <section className="container py-16 md:py-24">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
              Perfect For
            </h2>
            <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
              Whether you're a professional or planning your personal finances,
              CalcPro has you covered
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {USE_CASES.map((useCase, index) => {
              const Icon = useCase.icon;
              return (
                <Card
                  key={index}
                  className="border-2 text-center hover:shadow-lg transition-shadow"
                >
                  <CardContent className="p-6">
                    <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="mb-2 text-lg font-semibold">
                      {useCase.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {useCase.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-t bg-gradient-to-b from-background to-muted/50 py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                Ready to Get Started?
              </h2>
              <p className="mb-8 text-lg text-muted-foreground">
                Start your 14-day free trial and experience all these features
                today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" className="saas-button">
                  <Link href="/pricing">
                    View Pricing Plans
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="saas-button"
                >
                  <Link href="/sign-up">Start Free Trial</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>
      <FooterCustom />
    </div>
  );
}
