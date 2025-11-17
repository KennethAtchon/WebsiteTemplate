import React from "react";
import { Metadata } from "next";
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import ContactHero from "./_components/ContactHero";
import ContactPageClient from "./_components/ContactPageClient";
import { generatePageMetadata } from '@/shared/services/seo/metadata';
import { StructuredDataStatic } from "@/shared/components/marketing/structured-data";
import { generateOrganizationSchema, DEFAULT_BUSINESS_INFO } from '@/shared/services/seo/structured-data';

export const metadata: Metadata = generatePageMetadata(
  "Contact Us - Get in Touch",
  "Contact ACME for premium IV therapy appointments and wellness consultations. Reach our certified practitioners for personalized health solutions and expert medical guidance.",
  {
    keywords: [
      "contact ACME",
      "IV therapy consultation",
      "book appointment",
      "wellness inquiry",
      "certified practitioners",
      "medical consultation",
      "therapy booking",
      "health questions"
    ],
    canonical: `${process.env.NEXT_PUBLIC_BASE_URL || '[BASE_URL]'}/contact`,
  }
);

const contactSchema = {
  ...generateOrganizationSchema(DEFAULT_BUSINESS_INFO),
  '@type': 'ContactPage',
  mainEntity: {
    '@type': 'ContactPoint',
    contactType: 'Customer Service',
    telephone: DEFAULT_BUSINESS_INFO.telephone,
    email: DEFAULT_BUSINESS_INFO.email,
    areaServed: 'US',
    availableLanguage: 'English'
  }
};

/**
 * Contact page component with contact form and business information
 * @returns JSX.Element - The complete contact page
 */
export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <StructuredDataStatic data={contactSchema} id="contact" />
      <NavBar />
      <main className="flex-1">
        <ContactHero />
        <ContactPageClient />
      </main>
      <FooterCustom />
    </div>
  );
}
