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

const { metadata } = createPageMetadata({
  title: "Pricing - Professional Calculator Suite",
  description:
    "Choose the plan that's right for you. All plans include a 14-day free trial with full access. Simple, transparent pricing.",
  path: "/pricing",
});

export const revalidate = 3600;
export { metadata };

const pricingFAQs = [
  {
    question: "Can I change my plan later?",
    answer:
      "Yes! You can upgrade or downgrade your plan at any time. Changes will be reflected in your next billing cycle.",
  },
  {
    question: "What happens if I exceed my calculation limit?",
    answer:
      "If you exceed your monthly calculation limit, you'll need to wait until the next billing cycle or upgrade to a higher tier. Enterprise plans have unlimited calculations.",
  },
  {
    question: "Do you offer refunds?",
    answer:
      "We offer a 14-day money-back guarantee. If you're not satisfied, contact us within 14 days of your purchase for a full refund.",
  },
  {
    question: "Can I cancel anytime?",
    answer:
      "Yes, you can cancel your subscription at any time. Your access will continue until the end of your current billing period.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "We accept all major credit cards, debit cards, and ACH transfers through our secure payment processor.",
  },
  {
    question: "Is there a free trial?",
    answer:
      "Yes! All plans come with a 14-day free trial. No credit card required to start your trial.",
  },
];

export default function PricingPage() {
  return (
    <PageLayout variant="public">
      <HeroSection
        badge={{
          icon: CheckCircle2,
          text: "14-day free trial • No credit card required",
        }}
        title={
          <>
            <span>Simple, Transparent</span>
            <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
              Pricing
            </span>
          </>
        }
        description="Choose the plan that's right for you. All plans include a 14-day free trial with full access."
      />

      {/* Interactive Pricing Section - Full Width */}
      <PricingInteractive />

      {/* FAQ Section */}
      <Section maxWidth="3xl">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="text-lg text-muted-foreground">
            Everything you need to know about our pricing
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
              Ready to get started?
            </h2>
            <p className="mb-8 text-lg text-muted-foreground">
              Start your 14-day free trial today. No credit card required.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="text-lg px-8 h-12 shadow-lg">
                <Link
                  href={`/checkout?tier=${SUBSCRIPTION_TIERS.PRO}&billing=monthly`}
                >
                  Start Free Trial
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
      </Section>
    </PageLayout>
  );
}
