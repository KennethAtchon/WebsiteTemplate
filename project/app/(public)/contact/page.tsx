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
import { getTranslations } from "next-intl/server";

const { metadata } = createPageMetadata({
  title: "Contact Us - CalcPro Calculator Suite",
  description:
    "Get in touch with CalcPro. Have questions? We'd love to hear from you. Send us a message and we'll respond as soon as possible.",
  path: "/contact",
});

export const revalidate = 3600;
export { metadata };

export default async function ContactPage() {
  const t = await getTranslations();
  return (
    <PageLayout variant="public">
      <HeroSection
        badge={{ icon: MessageSquare, text: t("contact.badge") }}
        title={t("contact.title")}
        description={t("contact.description")}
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
                  {t("contact.send.message")}
                </CardTitle>
                <CardDescription>
                  {t("contact.form.description")}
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
                <CardTitle className="text-xl">
                  {t("contact.information")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <FeatureCard
                  icon={Mail}
                  title={t("contact.email")}
                  description={t("contact.email.address")}
                >
                  <a
                    href="mailto:support@calcpro.com"
                    className="text-sm text-primary hover:underline flex items-center gap-1 mt-2"
                  >
                    {t("contact.send.email")}
                    <ArrowRight className="h-3 w-3" />
                  </a>
                </FeatureCard>

                <FeatureCard
                  icon={Phone}
                  title={t("contact.phone")}
                  description={t("contact.phone.number")}
                >
                  <p className="text-xs text-muted-foreground mt-2">
                    {t("contact.phone.hours")}
                  </p>
                </FeatureCard>

                <FeatureCard
                  icon={HelpCircle}
                  title={t("contact.support")}
                  description={t("contact.support.description")}
                >
                  <p className="text-xs text-muted-foreground mt-2">
                    {t("contact.support.priority")}
                  </p>
                </FeatureCard>
              </CardContent>
            </Card>

            {/* Help Resources */}
            <Card className="border-2">
              <CardHeader>
                <CardTitle className="text-lg">
                  {t("contact.need.help")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <a
                  href="/faq"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowRight className="h-4 w-4" />
                  {t("contact.visit.faq")}
                </a>
                <a
                  href="/pricing"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowRight className="h-4 w-4" />
                  {t("contact.view.pricing")}
                </a>
              </CardContent>
            </Card>
          </div>
        </div>
      </Section>
    </PageLayout>
  );
}
