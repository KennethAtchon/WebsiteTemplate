import React from "react";
import { Metadata } from "next";
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { faqCategories } from "./_data/faq-data";
import FAQHero from "./_components/FAQHero";
import FAQPageClient from "./_components/FAQPageClient";
import { generatePageMetadata } from '@/shared/services/seo/metadata';
import { StructuredDataStatic } from "@/shared/components/marketing/structured-data";
import { generateFAQSchema } from '@/shared/services/seo/structured-data';

// Flatten all FAQ items for structured data
const allFAQs = faqCategories.flatMap(category => category.items);

export const metadata: Metadata = generatePageMetadata(
  "Frequently Asked Questions - IV Therapy FAQ",
  "Find answers to common questions about IV therapy treatments, safety, benefits, and booking at ACME. Get expert insights on vitamin infusions, hydration therapy, and wellness treatments.",
  {
    keywords: [
      "IV therapy FAQ",
      "vitamin infusion questions",
      "hydration therapy FAQ",
      "IV therapy safety",
      "vitamin therapy benefits",
      "IV treatment questions",
      "wellness therapy FAQ",
      "IV drip questions"
    ],
    canonical: `${process.env.NEXT_PUBLIC_BASE_URL || '[BASE_URL]'}/faq`,
  }
);

const faqSchema = generateFAQSchema(allFAQs);

/**
 * FAQ page component with frequently asked questions and structured data
 * @returns JSX.Element - The complete FAQ page
 */
export default function FAQPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <StructuredDataStatic data={faqSchema} id="faq" />
      <NavBar />
      <main className="flex-1">
        <FAQHero />
        <FAQPageClient />
      </main>
      <FooterCustom />
    </div>
  );
}
