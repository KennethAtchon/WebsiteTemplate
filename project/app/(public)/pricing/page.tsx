/**
 * Pricing Page - Modern SaaS Design
 * 
 * Display all subscription tiers with features and pricing in a modern SaaS layout.
 */

import { Metadata } from 'next';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { PricingCard } from '@/shared/components/saas/PricingCard';
import { FeatureComparison } from '@/shared/components/saas/FeatureComparison';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/shared/components/ui/accordion';
import { Button } from '@/shared/components/ui/button';
import { SUBSCRIPTION_TIER_CONFIG, SUBSCRIPTION_TIERS } from '@/shared/constants/subscription.constants';
import { generateBusinessMetadata } from '@/shared/services/seo/metadata';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = generateBusinessMetadata({
  title: 'Pricing - Choose Your Plan',
  description: 'Select the perfect subscription plan for your calculation needs. Basic, Pro, and Enterprise tiers available.',
  canonical: process.env.NEXT_PUBLIC_BASE_URL ? `${process.env.NEXT_PUBLIC_BASE_URL}/pricing` : '/pricing',
});

const pricingFAQs = [
  {
    question: 'Can I change my plan later?',
    answer: 'Yes! You can upgrade or downgrade your plan at any time. Changes will be reflected in your next billing cycle.',
  },
  {
    question: 'What happens if I exceed my calculation limit?',
    answer: 'If you exceed your monthly calculation limit, you\'ll need to wait until the next billing cycle or upgrade to a higher tier. Enterprise plans have unlimited calculations.',
  },
  {
    question: 'Do you offer refunds?',
    answer: 'We offer a 14-day money-back guarantee. If you\'re not satisfied, contact us within 14 days of your purchase for a full refund.',
  },
  {
    question: 'Can I cancel anytime?',
    answer: 'Yes, you can cancel your subscription at any time. Your access will continue until the end of your current billing period.',
  },
  {
    question: 'What payment methods do you accept?',
    answer: 'We accept all major credit cards, debit cards, and ACH transfers through our secure payment processor.',
  },
  {
    question: 'Is there a free trial?',
    answer: 'Yes! All plans come with a 14-day free trial. No credit card required to start your trial.',
  },
];

export default function PricingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-purple-500/5 to-blue-500/5" />
          <div className="container relative py-20 md:py-28">
            <div className="mx-auto max-w-4xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/80 px-4 py-2 text-sm backdrop-blur-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span className="text-muted-foreground">14-day free trial • No credit card required</span>
              </div>
              <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
                Simple, Transparent
                <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
                  Pricing
                </span>
              </h1>
              <p className="mb-8 text-xl text-muted-foreground md:text-2xl max-w-2xl mx-auto">
                Choose the plan that's right for you. All plans include a 14-day free trial with full access.
              </p>
            </div>
          </div>
        </section>

        {/* Pricing Cards */}
        <section className="container py-16 md:py-24">
          <div className="grid gap-8 md:grid-cols-3 lg:gap-10">
            <PricingCard
              tier={SUBSCRIPTION_TIER_CONFIG[SUBSCRIPTION_TIERS.BASIC]}
              tierKey={SUBSCRIPTION_TIERS.BASIC}
            />
            <PricingCard
              tier={SUBSCRIPTION_TIER_CONFIG[SUBSCRIPTION_TIERS.PRO]}
              tierKey={SUBSCRIPTION_TIERS.PRO}
              isPopular
            />
            <PricingCard
              tier={SUBSCRIPTION_TIER_CONFIG[SUBSCRIPTION_TIERS.ENTERPRISE]}
              tierKey={SUBSCRIPTION_TIERS.ENTERPRISE}
            />
          </div>
        </section>

        {/* Feature Comparison */}
        <section className="border-y bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
          <div className="container">
            <div className="mx-auto max-w-5xl">
              <div className="mb-12 text-center">
                <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                  Compare Plans
                </h2>
                <p className="text-lg text-muted-foreground">
                  See what's included in each plan
                </p>
              </div>
              <Card className="border-2 shadow-lg">
                <CardContent className="p-6 md:p-8">
                  <FeatureComparison />
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="container py-16 md:py-24">
          <div className="mx-auto max-w-3xl">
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
                    <AccordionItem key={index} value={`item-${index}`} className="border-b">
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
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-t bg-gradient-to-b from-background to-muted/50 py-16 md:py-24">
          <div className="container">
            <Card className="mx-auto max-w-3xl border-2 bg-gradient-to-br from-primary/5 via-purple-500/5 to-blue-500/5">
              <CardContent className="p-12 text-center">
                <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                  Ready to get started?
                </h2>
                <p className="mb-8 text-lg text-muted-foreground">
                  Start your 14-day free trial today. No credit card required.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button asChild size="lg" className="text-lg px-8 h-12 shadow-lg">
                    <Link href="/checkout">
                      Start Free Trial
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="text-lg px-8 h-12 border-2">
                    <Link href="/contact">Contact Sales</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
      <FooterCustom />
    </div>
  );
}
