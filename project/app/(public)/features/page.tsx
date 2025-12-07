/**
 * Features Page - Modern SaaS Design
 *
 * Comprehensive overview of calculator features, capabilities, and use cases.
 */

import Link from "next/link";
import { Button } from "@/shared/components/ui/button";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { HeroSection } from "@/shared/components/layout/hero-section";
import { Section } from "@/shared/components/custom-ui/section";
import { FeatureCard } from "@/shared/components/custom-ui/feature-card";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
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
import { getTranslations } from "next-intl/server";

const { metadata } = createPageMetadata({
  title: "Features - Professional Calculator Suite",
  description:
    "Discover powerful calculator features including mortgage, loan, investment, and retirement planning tools. Export to multiple formats and access via API.",
  path: "/features",
});

export const revalidate = 3600;
export { metadata };

export default async function FeaturesPage() {
  const t = await getTranslations();

  const CALCULATOR_FEATURES = [
    {
      icon: Calculator,
      title: t("features.mortgage.title"),
      description: t("features.mortgage.description"),
      features: [
        t("features.mortgage.feature.1"),
        t("features.mortgage.feature.2"),
        t("features.mortgage.feature.3"),
        t("features.mortgage.feature.4"),
        t("features.mortgage.feature.5"),
      ],
      availableIn: ["basic", "pro", "enterprise"],
    },
    {
      icon: TrendingUp,
      title: t("features.loan.title"),
      description: t("features.loan.description"),
      features: [
        t("features.loan.feature.1"),
        t("features.loan.feature.2"),
        t("features.loan.feature.3"),
        t("features.loan.feature.4"),
        t("features.loan.feature.5"),
      ],
      availableIn: ["basic", "pro", "enterprise"],
    },
    {
      icon: BarChart3,
      title: t("features.investment.title"),
      description: t("features.investment.description"),
      features: [
        t("features.investment.feature.1"),
        t("features.investment.feature.2"),
        t("features.investment.feature.3"),
        t("features.investment.feature.4"),
        t("features.investment.feature.5"),
      ],
      availableIn: ["pro", "enterprise"],
    },
    {
      icon: Shield,
      title: t("features.retirement.title"),
      description: t("features.retirement.description"),
      features: [
        t("features.retirement.feature.1"),
        t("features.retirement.feature.2"),
        t("features.retirement.feature.3"),
        t("features.retirement.feature.4"),
        t("features.retirement.feature.5"),
      ],
      availableIn: ["pro", "enterprise"],
    },
  ];

  const PLATFORM_FEATURES = [
    {
      icon: Download,
      title: t("features.export.title"),
      description: t("features.export.description"),
      tiers: {
        basic: "PDF",
        pro: "PDF, Excel, CSV",
        enterprise: "PDF, Excel, CSV, API",
      },
    },
    {
      icon: Lock,
      title: t("features.secure.title"),
      description: t("features.secure.description"),
      tiers: {
        basic: "Standard security",
        pro: "Enhanced security",
        enterprise: "Enterprise-grade security",
      },
    },
    {
      icon: Globe,
      title: t("features.access.title"),
      description: t("features.access.description"),
      tiers: {
        basic: "Web access",
        pro: "Web + mobile optimized",
        enterprise: "Web + mobile + API access",
      },
    },
    {
      icon: FileText,
      title: t("features.history.title"),
      description: t("features.history.description"),
      tiers: {
        basic: "30 days history",
        pro: "1 year history",
        enterprise: "Unlimited history",
      },
    },
  ];

  const USE_CASES = [
    {
      title: t("features.real.estate"),
      description: t("features.real.estate.description"),
      icon: Calculator,
    },
    {
      title: t("features.financial.advisors"),
      description: t("features.financial.advisors.description"),
      icon: TrendingUp,
    },
    {
      title: t("features.small.business"),
      description: t("features.small.business.description"),
      icon: BarChart3,
    },
    {
      title: t("features.personal.finance"),
      description: t("features.personal.finance.description"),
      icon: Shield,
    },
  ];

  const titleParts = t("features.title").split(" ");
  const titleFirst = titleParts.slice(0, 3).join(" ");
  const titleSecond = titleParts.slice(3).join(" ");

  return (
    <PageLayout variant="public">
      <HeroSection
        badge={{ icon: Sparkles, text: t("features.badge") }}
        title={
          <>
            {titleFirst}{" "}
            <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
              {titleSecond}
            </span>
          </>
        }
        description={t("features.description")}
      />

      {/* Calculator Features */}
      <Section>
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            {t("features.calculator.types")}
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            {t("features.calculator.types.description")}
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
                      <li key={idx} className="flex items-start gap-2 text-sm">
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
      </Section>

      {/* Platform Features */}
      <Section variant="muted" padding="default">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            {t("features.platform.title")}
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            {t("features.platform.description")}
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
                      {t("features.available.in")}
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm">
                        <span className="font-medium">
                          {t("subscription.basic")}:
                        </span>{" "}
                        {feature.tiers.basic}
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">
                          {t("subscription.pro")}:
                        </span>{" "}
                        {feature.tiers.pro}
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">
                          {t("subscription.enterprise")}:
                        </span>{" "}
                        {feature.tiers.enterprise}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </Section>

      {/* Use Cases */}
      <Section>
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            {t("features.perfect.for")}
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            {t("features.perfect.for.description")}
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {USE_CASES.map((useCase, index) => {
            const Icon = useCase.icon;
            return (
              <FeatureCard
                key={index}
                icon={Icon}
                title={useCase.title}
                description={useCase.description}
                hoverable
              />
            );
          })}
        </div>
      </Section>

      {/* CTA Section */}
      <Section variant="gradient" maxWidth="2xl">
        <div className="text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            {t("features.ready.to.start")}
          </h2>
          <p className="mb-8 text-lg text-muted-foreground">
            {t("features.ready.description")}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="saas-button">
              <Link href="/pricing">
                {t("features.view.pricing")}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="saas-button">
              <Link href="/sign-up">{t("common.start.free.trial")}</Link>
            </Button>
          </div>
        </div>
      </Section>
    </PageLayout>
  );
}
