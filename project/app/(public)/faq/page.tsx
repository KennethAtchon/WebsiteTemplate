/**
 * FAQ Page - Modern SaaS Design
 *
 * Frequently asked questions page with modern SaaS styling.
 */

import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { HelpCircle, Sparkles, ArrowRight } from "lucide-react";
import { faqCategories } from "@/features/faq/data/faq-data";

// Enable static generation with revalidation
export const revalidate = 3600; // Revalidate every hour

export default function FAQPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-purple-500/5 to-blue-500/5" />
          <div className="container relative py-16 md:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/80 px-4 py-2 text-sm backdrop-blur-sm">
                <HelpCircle className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">
                  Common questions answered
                </span>
              </div>
              <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
                Frequently Asked
                <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
                  Questions
                </span>
              </h1>
              <p className="text-xl text-muted-foreground md:text-2xl max-w-2xl mx-auto">
                Find answers to common questions about CalcPro, subscriptions,
                and features
              </p>
            </div>
          </div>
        </section>

        {/* FAQ Content */}
        <section className="container py-16 md:py-24">
          <div className="mx-auto max-w-4xl space-y-8">
            {faqCategories.map((category, categoryIndex) => (
              <Card key={categoryIndex} className="border-2">
                <CardHeader>
                  <CardTitle className="text-2xl flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <HelpCircle className="h-5 w-5 text-primary" />
                    </div>
                    {category.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    {category.items.map((item, itemIndex) => (
                      <AccordionItem
                        key={itemIndex}
                        value={`category-${categoryIndex}-item-${itemIndex}`}
                        className="border-b last:border-b-0"
                      >
                        <AccordionTrigger className="text-left font-semibold hover:no-underline py-4">
                          {item.question}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground pb-4">
                          {item.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-t bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
          <div className="container">
            <Card className="mx-auto max-w-3xl border-2 bg-gradient-to-br from-primary/5 via-purple-500/5 to-blue-500/5">
              <CardContent className="p-12 text-center">
                <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <Sparkles className="h-8 w-8 text-primary" />
                </div>
                <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                  Still have questions?
                </h2>
                <p className="mb-8 text-lg text-muted-foreground">
                  Can't find what you're looking for? Our support team is here
                  to help.
                </p>
                <a
                  href="/contact"
                  className="inline-flex items-center gap-2 text-primary hover:underline font-semibold"
                >
                  Contact Support
                  <ArrowRight className="h-4 w-4" />
                </a>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
      <FooterCustom />
    </div>
  );
}
