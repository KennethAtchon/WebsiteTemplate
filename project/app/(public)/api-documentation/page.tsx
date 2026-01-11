/**
 * API Documentation Page - Placeholder
 *
 * API documentation page placeholder for future implementation.
 */

import { PageLayout } from "@/shared/components/layout/page-layout";
import { HeroSection } from "@/shared/components/layout/hero-section";
import { Section } from "@/shared/components/custom-ui/section";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import { Card, CardContent } from "@/shared/components/ui/card";
import { useTranslations } from "next-intl";
import { Code, Sparkles } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return createPageMetadata({
    title: t("metadata_api_documentation_title"),
    description: t("metadata_api_documentation_description"),
    path: "/api-documentation",
  }).metadata;
}

export const revalidate = 3600;

export default function APIDocumentationPage() {
  const t = useTranslations();

  return (
    <PageLayout variant="public">
      <HeroSection
        badge={{ icon: Code, text: t("api_documentation_badge") }}
        title={
          <>
            {t("metadata_api_documentation_title")
              .split(" ")
              .slice(0, 1)
              .join(" ")}{" "}
            <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
              {t("metadata_api_documentation_title")
                .split(" ")
                .slice(1)
                .join(" ")}
            </span>
          </>
        }
        description={t("api_documentation_description")}
      />

      {/* Placeholder Content */}
      <Section maxWidth="2xl">
        <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
          <CardContent className="p-8 md:p-12 text-center">
            <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <h2 className="mb-4 text-3xl font-bold tracking-tight">
              {t("api_documentation_coming_soon_title")}
            </h2>
            <p className="text-lg text-muted-foreground leading-relaxed">
              {t("api_documentation_coming_soon_description")}
            </p>
          </CardContent>
        </Card>
      </Section>
    </PageLayout>
  );
}
