/**
 * About Page - Modern SaaS Design
 *
 * Company mission, team information, and calculator expertise.
 */

import Link from "next/link";
import { Button } from "@/shared/components/ui/button";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { HeroSection } from "@/shared/components/layout/hero-section";
import { Section } from "@/shared/components/custom-ui/section";
import { FeatureCard } from "@/shared/components/custom-ui/feature-card";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import { Card, CardContent } from "@/shared/components/ui/card";
import { useTranslations } from "next-intl";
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

const { metadata } = createPageMetadata({
  title: "About Us - CalcPro Calculator Suite",
  description:
    "Learn about CalcPro, our mission to provide professional financial calculation tools, and our commitment to accuracy and reliability.",
  path: "/about",
});

export const revalidate = 3600;
export { metadata };

export default function AboutPage() {
  const t = useTranslations();

  const VALUES = [
    {
      icon: Target,
      title: t("about.accuracy.first"),
      description: t("about.accuracy.first.description"),
    },
    {
      icon: Shield,
      title: t("about.security.privacy"),
      description: t("about.security.privacy.description"),
    },
    {
      icon: TrendingUp,
      title: t("about.continuous.improvement"),
      description: t("about.continuous.improvement.description"),
    },
    {
      icon: Users,
      title: t("about.user.centric"),
      description: t("about.user.centric.description"),
    },
  ];

  const TEAM_HIGHLIGHTS = [
    {
      title: t("about.financial.experts"),
      description: t("about.financial.experts.description"),
    },
    {
      title: t("about.technology.leaders"),
      description: t("about.technology.leaders.description"),
    },
    {
      title: t("about.customer.focused"),
      description: t("about.customer.focused.description"),
    },
  ];
  return (
    <PageLayout variant="public">
      <HeroSection
        badge={{ icon: Sparkles, text: t("about.our.story") }}
        title={
          <>
            {t("about.about")}{" "}
            <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
              CalcPro
            </span>
          </>
        }
        description={t(
          "common.professional.financial.calculation.tools.built.for.accuracy."
        )}
      />

      {/* Mission Section */}
      <Section>
        <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
          <CardContent className="p-8 md:p-12">
            <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
              <Target className="h-8 w-8 text-primary" />
            </div>
            <h2 className="mb-4 text-3xl font-bold tracking-tight">
              {t("common.our.mission")}
            </h2>
            <p className="mb-4 text-lg text-muted-foreground leading-relaxed">
              {t("about.mission.paragraph.1")}
            </p>
            <p className="text-lg text-muted-foreground leading-relaxed">
              {t("about.mission.paragraph.2")}
            </p>
          </CardContent>
        </Card>
      </Section>

      {/* Values Section */}
      <Section variant="muted" padding="default">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            {t("common.our.values")}
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            {t("common.the.principles.that.guide.everything.we.do")}
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((value, index) => {
            const Icon = value.icon;
            return (
              <FeatureCard
                key={index}
                icon={Icon}
                title={value.title}
                description={value.description}
                hoverable
              />
            );
          })}
        </div>
      </Section>

      {/* Expertise Section */}
      <Section>
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            {t("about.why.choose.calcpro")}
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            {t("common.built.by.experts.trusted.by.professionals")}
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {TEAM_HIGHLIGHTS.map((highlight, index) => (
            <FeatureCard
              key={index}
              icon={Award}
              title={highlight.title}
              description={highlight.description}
              hoverable
            />
          ))}
        </div>
      </Section>

      {/* Calculator Expertise */}
      <Section variant="gradient" padding="default">
        <Card className="border-2">
          <CardContent className="p-8 md:p-12">
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                <Calculator className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h2 className="text-3xl font-bold tracking-tight">
                  {t("about.calculator.expertise")}
                </h2>
                <p className="text-muted-foreground">
                  {t("common.industry.standard.formulas.rigorously.tested")}
                </p>
              </div>
            </div>
            <div className="space-y-4 text-lg text-muted-foreground">
              <p>{t("about.calculator.expertise.description.1")}</p>
              <p>{t("about.calculator.expertise.description.2")}</p>
              <p>{t("about.calculator.expertise.description.3")}</p>
            </div>
          </CardContent>
        </Card>
      </Section>

      {/* CTA Section */}
      <Section maxWidth="2xl">
        <div className="text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            {t("about.ready.to.experience")}
          </h2>
          <p className="mb-8 text-lg text-muted-foreground">
            {t("about.join.thousands")}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="saas-button">
              <Link href="/pricing">
                {t("common.view.pricing.plans")}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="saas-button">
              <Link href="/contact">{t("common.contact.us")}</Link>
            </Button>
          </div>
        </div>
      </Section>
    </PageLayout>
  );
}
