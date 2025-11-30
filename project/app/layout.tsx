import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";
import ThemeProviderWrapper from "@/shared/components/layout/theme-provider-wrapper";
import { FirebaseProvider } from '@/features/auth/components/firebase-provider';
import { generateBusinessMetadata } from '@/shared/services/seo/metadata';
import { StructuredDataStatic } from "@/shared/components/marketing/structured-data";
import {
  generateOrganizationSchema,
  generateWebsiteSchema,
  DEFAULT_BUSINESS_INFO
} from '@/shared/services/seo/structured-data';
import {
  generateEnhancedLocalBusinessSchema,
  DEFAULT_MEDICAL_PROFESSIONALS
} from '@/shared/services/seo/medical-schema';
import { ErrorBoundary } from '@/shared/components/layout/error-boundary';
import { WebVitalsReporter } from '@/shared/components/analytics/web-vitals-reporter';

// Initialize error handling and monitoring on server side only
if (typeof window === 'undefined') {
  import('@/shared/utils/system/app-initialization').then(({ initializeApp }) => {
    initializeApp();
  }).catch(() => {
    // Silently handle initialization errors
  });
}

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = generateBusinessMetadata({
  title: 'CalcPro - Professional Financial Calculators',
  description: 'Comprehensive suite of financial calculators for mortgage, loans, investment, and retirement planning.',
  image: '/images/og-default.jpg',
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

const organizationSchema = generateOrganizationSchema(DEFAULT_BUSINESS_INFO);
const websiteSchema = generateWebsiteSchema(DEFAULT_BUSINESS_INFO.url, DEFAULT_BUSINESS_INFO.name);
const enhancedLocalBusinessSchema = generateEnhancedLocalBusinessSchema(DEFAULT_BUSINESS_INFO);

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="light">
      <head>
        <StructuredDataStatic data={[organizationSchema, websiteSchema, enhancedLocalBusinessSchema]} id="global" />
      </head>
      <body
        className={`${inter.variable} ${lora.variable} antialiased`}
      >
        <ErrorBoundary>
          <FirebaseProvider>
            <ThemeProviderWrapper>
              {children}
            </ThemeProviderWrapper>
          </FirebaseProvider>
          <WebVitalsReporter />
        </ErrorBoundary>
      </body>
    </html>
  );
}
