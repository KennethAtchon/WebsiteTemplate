/**
 * Pricing Page - Modern SaaS Design
 *
 * Display all subscription tiers with features and pricing in a modern SaaS layout.
 * Optimized: Server component with client components for interactivity.
 */

import { PricingInteractive } from "./pricing-interactive";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { HeroSection } from "@/shared/components/layout/hero-section";
import { Section } from "@/shared/components/custom-ui/section";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import { Card, CardContent } from "@/shared/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { Button } from "@/shared/components/ui/button";
import { CheckCircle2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { SUBSCRIPTION_TIERS } from "@/shared/constants/subscription.constants";
import { getTranslations } from "next-intl/server";

const { metadata } = createPageMetadata({
  title: "Pricing - Professional Calculator Suite",
  description:
    "Choose the plan that's right for you. All plans include a 14-day free trial with full access. Simple, transparent pricing.",
  path: "/pricing",
});

export const revalidate = 3600;
export { metadata };

export default async function PricingPage() {
  const t = await getTranslations();

  const pricingFAQs = [
    {
      question: t("pricing.faq.change.plan"),
      answer: t("pricing.faq.change.plan.answer"),
    },
    {
      question: t("pricing.faq.exceed.limit"),
      answer: t("pricing.faq.exceed.limit.answer"),
    },
    {
      question: t("pricing.faq.refunds"),
      answer: t("pricing.faq.refunds.answer"),
    },
    {
      question: t("pricing.faq.cancel"),
      answer: t("pricing.faq.cancel.answer"),
    },
    {
      question: t("pricing.faq.payment.methods"),
      answer: t("pricing.faq.payment.methods.answer"),
    },
    {
      question: t("pricing.faq.free.trial"),
      answer: t("pricing.faq.free.trial.answer"),
    },
  ];

  const titleParts = t("pricing.title").split(" ");
  const titleFirst = titleParts.slice(0, 2).join(" ");
  const titleSecond = titleParts.slice(2).join(" ");

  return (
    <PageLayout variant="public">
      <HeroSection
        badge={{
          icon: CheckCircle2,
          text: t("pricing.badge"),
        }}
        title={
          <>
            <span>{titleFirst}</span>
            <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
              {titleSecond}
            </span>
          </>
        }
        description={t("pricing.description")}
      />

      {/* Interactive Pricing Section - Full Width */}
      <PricingInteractive />

      {/* FAQ Section */}
      <Section maxWidth="3xl">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            {t("pricing.faq.title")}
          </h2>
          <p className="text-lg text-muted-foreground">
            {t("pricing.faq.description")}
          </p>
        </div>
        <Card className="border-2">
          <CardContent className="p-6">
            <Accordion type="single" collapsible className="w-full">
              {pricingFAQs.map((faq, index) => (
                <AccordionItem
                  key={index}
                  value={`item-${index}`}
                  className="border-b"
                >
                  <AccordionTrigger className="text-left font-semibold hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </Section>

      {/* CTA Section */}
      <Section variant="gradient" maxWidth="3xl">
        <Card className="border-2 bg-gradient-to-br from-primary/5 via-purple-500/5 to-blue-500/5">
          <CardContent className="p-12 text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
              {t("pricing.ready.title")}
            </h2>
            <p className="mb-8 text-lg text-muted-foreground">
              {t("pricing.ready.description")}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="text-lg px-8 h-12 shadow-lg">
                <Link
                  href={`/checkout?tier=${SUBSCRIPTION_TIERS.PRO}&billing=monthly`}
                >
                  {t("common.start.free.trial")}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="text-lg px-8 h-12 border-2"
              >
                <Link href="/contact">{t("common.contact.sales")}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </Section>
    </PageLayout>
  );
}
