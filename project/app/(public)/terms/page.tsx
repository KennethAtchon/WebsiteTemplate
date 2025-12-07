/**
 * Terms of Service Page - Modern SaaS Design
 *
 * Terms of service page with modern SaaS styling.
 */

import { Card, CardContent } from "@/shared/components/ui/card";
import { FileText, Scale, AlertTriangle, CheckCircle2 } from "lucide-react";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { HeroSection } from "@/shared/components/layout/hero-section";
import { Section } from "@/shared/components/custom-ui/section";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import { getTranslations } from "next-intl/server";

const { metadata } = createPageMetadata({
  title: "Terms of Service - CalcPro Calculator Suite",
  description:
    "Read our terms of service to understand the legal agreement for using CalcPro's professional financial calculation tools.",
  path: "/terms",
});

export const revalidate = 3600;
export { metadata };

export default async function TermsPage() {
  const t = await getTranslations();
  return (
    <PageLayout variant="public">
      <HeroSection
        badge={{ icon: Scale, text: t("terms.badge") }}
        title={
          <>
            Terms of
            <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
              Service
            </span>
          </>
        }
        description={t("terms.description")}
        showGradient
      >
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            <span>{t("terms.legal.agreement")}</span>
          </div>
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-primary" />
            <span>{t("terms.fair.terms")}</span>
          </div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-primary" />
            <span>{t("terms.important.disclaimers")}</span>
          </div>
        </div>
      </HeroSection>

      <Section maxWidth="4xl">
        <Card className="border-2 shadow-lg">
          <CardContent className="p-8 md:p-12 space-y-8">
            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("terms.acceptance")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t("terms.acceptance.text")}
              </p>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("terms.use.services")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t(
                  "common.you.agree.to.use.our.services.only.for.lawful.purposes.and.i"
                )}
              </p>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("terms.user.accounts")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t("terms.user.accounts.text")}
              </p>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("terms.subscription")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed mb-4">
                {t("terms.subscription.text")}
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("terms.subscription.trial")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("terms.subscription.cancel")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("terms.subscription.guarantee")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("terms.subscription.access")}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("terms.intellectual.property")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t(
                  "common.all.content.and.materials.provided.through.calcpro.services."
                )}
              </p>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("terms.limitation")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t("terms.limitation.text")}
              </p>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("terms.contact.us")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t("terms.contact.text")}{" "}
                <a
                  href="mailto:support@calcpro.com"
                  className="text-primary hover:underline"
                >
                  support@calcpro.com
                </a>
                .
              </p>
            </section>
          </CardContent>
        </Card>
      </Section>
    </PageLayout>
  );
}
