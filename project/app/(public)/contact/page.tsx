/**
 * Contact Page - Modern SaaS Design
 *
 * Contact page with modern SaaS styling and contact form.
 * Optimized: Server component with client form component.
 */

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { HeroSection } from "@/shared/components/layout/hero-section";
import { Section } from "@/shared/components/custom-ui/section";
import { FeatureCard } from "@/shared/components/custom-ui/feature-card";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import {
  Mail,
  Phone,
  MessageSquare,
  HelpCircle,
  ArrowRight,
} from "lucide-react";
import ContactPageClient from "@/features/contact/components/contact-page-client";

const { metadata } = createPageMetadata({
  title: "Contact Us - CalcPro Calculator Suite",
  description:
    "Get in touch with CalcPro. Have questions? We'd love to hear from you. Send us a message and we'll respond as soon as possible.",
  path: "/contact",
});

export const revalidate = 3600;
export { metadata };

export default function ContactPage() {
  return (
    <PageLayout variant="public">
      <HeroSection
        badge={{ icon: MessageSquare, text: "We're here to help" }}
        title="Get in Touch"
        description="Have questions? We'd love to hear from you. Send us a message and we'll respond as soon as possible."
      />

      {/* Contact Section */}
      <Section maxWidth="6xl">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card className="border-2">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  Send us a Message
                </CardTitle>
                <CardDescription>
                  Fill out the form below and we'll get back to you within 24
                  hours
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ContactPageClient />
              </CardContent>
            </Card>
          </div>

          {/* Contact Information */}
          <div className="space-y-6">
            <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
              <CardHeader>
                <CardTitle className="text-xl">Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <FeatureCard
                  icon={Mail}
                  title="Email"
                  description="support@calcpro.com"
                >
                  <a
                    href="mailto:support@calcpro.com"
                    className="text-sm text-primary hover:underline flex items-center gap-1 mt-2"
                  >
                    Send email
                    <ArrowRight className="h-3 w-3" />
                  </a>
                </FeatureCard>

                <FeatureCard
                  icon={Phone}
                  title="Phone"
                  description="(123) 456-7890"
                >
                  <p className="text-xs text-muted-foreground mt-2">
                    Mon-Fri, 9am-5pm EST
                  </p>
                </FeatureCard>

                <FeatureCard
                  icon={HelpCircle}
                  title="Support"
                  description="Available 24/7 via email"
                >
                  <p className="text-xs text-muted-foreground mt-2">
                    Priority support for Pro & Enterprise
                  </p>
                </FeatureCard>
              </CardContent>
            </Card>

            {/* Help Resources */}
            <Card className="border-2">
              <CardHeader>
                <CardTitle className="text-lg">Need Help?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <a
                  href="/faq"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowRight className="h-4 w-4" />
                  Visit our FAQ page
                </a>
                <a
                  href="/pricing"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowRight className="h-4 w-4" />
                  View pricing plans
                </a>
              </CardContent>
            </Card>
          </div>
        </div>
      </Section>
    </PageLayout>
  );
}
