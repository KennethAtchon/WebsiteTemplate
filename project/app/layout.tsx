import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";
import ThemeProviderWrapper from "@/shared/components/layout/theme-provider-wrapper";
import { CartProvider } from '@/shared/components/layout/cart-context';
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
import { ErrorBoundary } from '@/features/appointments/components/shared/ErrorBoundary';
import { WebVitalsReporter } from '@/shared/components/analytics/web-vitals-reporter';

// Initialize error handling and monitoring on server side only
if (typeof window === 'undefined') {
  import('@/shared/utils/app-initialization').then(({ initializeApp }) => {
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
              <CartProvider>{children}</CartProvider>
            </ThemeProviderWrapper>
          </FirebaseProvider>
          <WebVitalsReporter />
        </ErrorBoundary>
      </body>
    </html>
  );
}
