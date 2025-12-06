/**
 * About Page - Modern SaaS Design
 *
 * Company mission, team information, and calculator expertise.
 */

import Link from "next/link";
import { Metadata } from "next";
import { Button } from "@/shared/components/ui/button";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";
import { Card, CardContent } from "@/shared/components/ui/card";
import {
  Target,
  Users,
  Award,
  ArrowRight,
  Sparkles,
  Calculator,
  TrendingUp,
  Shield,
} from "lucide-react";

export const metadata: Metadata = generateBusinessMetadata({
  title: "About Us - CalcPro Calculator Suite",
  description:
    "Learn about CalcPro, our mission to provide professional financial calculation tools, and our commitment to accuracy and reliability.",
  canonical: process.env.NEXT_PUBLIC_BASE_URL
    ? `${process.env.NEXT_PUBLIC_BASE_URL}/about`
    : "/about",
});

// Enable static generation with revalidation
export const revalidate = 3600; // Revalidate every hour

const VALUES = [
  {
    icon: Target,
    title: "Accuracy First",
    description:
      "We use industry-standard formulas and rigorous testing to ensure every calculation is precise and reliable.",
  },
  {
    icon: Shield,
    title: "Security & Privacy",
    description:
      "Your financial data is encrypted and secure. We never share your calculations with third parties.",
  },
  {
    icon: TrendingUp,
    title: "Continuous Improvement",
    description:
      "We regularly update our calculators with new features and improvements based on user feedback.",
  },
  {
    icon: Users,
    title: "User-Centric",
    description:
      "Every feature is designed with our users in mind. We prioritize ease of use and professional results.",
  },
];

const TEAM_HIGHLIGHTS = [
  {
    title: "Financial Experts",
    description:
      "Our team includes certified financial planners and software engineers with decades of combined experience.",
  },
  {
    title: "Technology Leaders",
    description:
      "Built with modern technology and best practices to ensure reliability, security, and performance.",
  },
  {
    title: "Customer Focused",
    description:
      "We listen to our users and continuously improve based on feedback and real-world usage patterns.",
  },
];

export default function AboutPage() {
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
                <span className="text-muted-foreground">Our Story</span>
              </div>
              <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
                About{" "}
                <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
                  CalcPro
                </span>
              </h1>
              <p className="text-xl text-muted-foreground md:text-2xl max-w-2xl mx-auto">
                Professional financial calculation tools built for accuracy,
                reliability, and ease of use.
              </p>
            </div>
          </div>
        </section>

        {/* Mission Section */}
        <section className="container py-16 md:py-24">
          <div className="mx-auto max-w-4xl">
            <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
              <CardContent className="p-8 md:p-12">
                <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                  <Target className="h-8 w-8 text-primary" />
                </div>
                <h2 className="mb-4 text-3xl font-bold tracking-tight">
                  Our Mission
                </h2>
                <p className="mb-4 text-lg text-muted-foreground leading-relaxed">
                  At CalcPro, we believe that everyone deserves access to
                  professional-grade financial calculation tools. Whether you're
                  planning a mortgage, analyzing an investment, or preparing for
                  retirement, our calculators provide the accuracy and
                  reliability you need to make informed financial decisions.
                </p>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  We combine industry-standard formulas with modern technology
                  to deliver a seamless experience that professionals trust and
                  individuals can rely on. Our commitment to accuracy, security,
                  and user experience drives everything we do.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Values Section */}
        <section className="border-y bg-muted/30 py-16 md:py-24">
          <div className="container">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                Our Values
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                The principles that guide everything we do
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {VALUES.map((value, index) => {
                const Icon = value.icon;
                return (
                  <Card
                    key={index}
                    className="border-2 hover:shadow-lg transition-shadow"
                  >
                    <CardContent className="p-6">
                      <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                        <Icon className="h-6 w-6 text-primary" />
                      </div>
                      <h3 className="mb-2 text-xl font-semibold">
                        {value.title}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {value.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Expertise Section */}
        <section className="container py-16 md:py-24">
          <div className="mx-auto max-w-4xl">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                Why Choose CalcPro?
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Built by experts, trusted by professionals
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {TEAM_HIGHLIGHTS.map((highlight, index) => (
                <Card
                  key={index}
                  className="border-2 text-center hover:shadow-lg transition-shadow"
                >
                  <CardContent className="p-6">
                    <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                      <Award className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="mb-2 text-lg font-semibold">
                      {highlight.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {highlight.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Calculator Expertise */}
        <section className="border-y bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
          <div className="container">
            <div className="mx-auto max-w-4xl">
              <Card className="border-2">
                <CardContent className="p-8 md:p-12">
                  <div className="mb-6 flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                      <Calculator className="h-8 w-8 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold tracking-tight">
                        Calculator Expertise
                      </h2>
                      <p className="text-muted-foreground">
                        Industry-standard formulas, rigorously tested
                      </p>
                    </div>
                  </div>
                  <div className="space-y-4 text-lg text-muted-foreground">
                    <p>
                      Our calculators are built using industry-standard formulas
                      and best practices from financial planning, real estate,
                      and investment management. Every calculation is tested for
                      accuracy and validated against known benchmarks.
                    </p>
                    <p>
                      We understand that financial decisions require precision.
                      That's why we've invested in creating calculators that
                      professionals trust and individuals can rely on. From
                      mortgage amortization to retirement planning, our tools
                      provide the detailed analysis you need.
                    </p>
                    <p>
                      Whether you're a financial advisor helping clients, a real
                      estate professional analyzing properties, or an individual
                      planning your financial future, CalcPro provides the
                      accuracy and reliability you need to make informed
                      decisions.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="container py-16 md:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
              Ready to Experience CalcPro?
            </h2>
            <p className="mb-8 text-lg text-muted-foreground">
              Join thousands of professionals who trust CalcPro for their
              financial calculations.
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
                <Link href="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <FooterCustom />
    </div>
  );
}
