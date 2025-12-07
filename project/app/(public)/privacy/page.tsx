/**
 * Privacy Policy Page - Modern SaaS Design
 *
 * Privacy policy page with modern SaaS styling.
 */

import { Card, CardContent } from "@/shared/components/ui/card";
import { Shield, Lock, Eye, CheckCircle2 } from "lucide-react";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { HeroSection } from "@/shared/components/layout/hero-section";
import { Section } from "@/shared/components/custom-ui/section";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import { getTranslations } from "next-intl/server";

const { metadata } = createPageMetadata({
  title: "Privacy Policy - CalcPro Calculator Suite",
  description:
    "Learn how CalcPro protects your privacy and handles your personal information. Your data security is our priority.",
  path: "/privacy",
});

export const revalidate = 3600;
export { metadata };

export default async function PrivacyPage() {
  const t = await getTranslations();
  return (
    <PageLayout variant="public">
      <HeroSection
        badge={{ icon: Shield, text: t("privacy.badge") }}
        title={
          <>
            Privacy
            <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
              Policy
            </span>
          </>
        }
        description={t("privacy.description")}
        showGradient
      >
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-primary" />
            <span>{t("privacy.secure.data")}</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <span>{t("privacy.protected.information")}</span>
          </div>
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-primary" />
            <span>{t("privacy.transparent.practices")}</span>
          </div>
        </div>
      </HeroSection>

      <Section maxWidth="4xl">
        <Card className="border-2 shadow-lg">
          <CardContent className="p-8 md:p-12 space-y-8">
            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("privacy.introduction")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t("privacy.introduction.text")}
              </p>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("privacy.information.collect")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed mb-4">
                {t("privacy.information.collect.text")}
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("privacy.account.info")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("privacy.payment.info")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("privacy.usage.data")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("privacy.device.info")}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("privacy.how.use")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t(
                  "common.your.information.is.used.to.provide.and.improve.our.services"
                )}
              </p>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("privacy.data.security")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t("privacy.data.security.text")}
              </p>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("privacy.your.rights")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed mb-4">
                {t(
                  "common.you.have.the.right.to.access.correct.or.delete.your.personal"
                )}
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("common.access.your.personal.data")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("common.request.data.correction.or.deletion")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("common.opt.out.of.marketing.communications")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>{t("common.export.your.data")}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">
                {t("privacy.contact.us")}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t("privacy.contact.text")}{" "}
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
