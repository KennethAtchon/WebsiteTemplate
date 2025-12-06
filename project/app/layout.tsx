import { NextIntlClientProvider } from "next-intl";
import { getMessages, getLocale } from "next-intl/server";
import { Inter, Lora } from "next/font/google";
import "./globals.css";
import ThemeProviderWrapper from "@/shared/components/layout/theme-provider-wrapper";
import { AppProvider } from "@/shared/contexts/app-context";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";
import { StructuredDataStatic } from "@/shared/components/marketing/structured-data";
import {
  generateOrganizationSchema,
  generateWebsiteSchema,
  DEFAULT_BUSINESS_INFO,
} from "@/shared/services/seo/structured-data";
import { ErrorBoundary } from "@/shared/components/layout/error-boundary";
import { WebVitalsReporter } from "@/shared/components/analytics/web-vitals-reporter";
import { locales, type Locale } from "@/shared/i18n/config";

// Initialize error handling and monitoring on server side only
if (typeof window === "undefined") {
  import("@/shared/utils/system/app-initialization")
    .then(({ initializeApp }) => {
      initializeApp();
    })
    .catch(() => {
      // Silently handle initialization errors
    });
}

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

export const metadata = generateBusinessMetadata({
  title: "CalcPro - Professional Financial Calculators",
  description:
    "Comprehensive suite of financial calculators for mortgage, loans, investment, and retirement planning.",
  image: "/images/og-default.jpg",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

const organizationSchema = generateOrganizationSchema(DEFAULT_BUSINESS_INFO);
const websiteSchema = generateWebsiteSchema(
  DEFAULT_BUSINESS_INFO.url,
  DEFAULT_BUSINESS_INFO.name
);

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Get locale from middleware (cookie/header) - no locale in URL with localePrefix: 'never'
  const locale = (await getLocale()) as Locale;

  // Validate locale (should always be valid due to middleware, but safety check)
  if (!locales.includes(locale)) {
    // Fallback to default locale if somehow invalid
    const fallbackLocale: Locale = "en";
    const messages = await getMessages({ locale: fallbackLocale });

    return (
      <html lang={fallbackLocale} suppressHydrationWarning className="light">
        <head>
          <StructuredDataStatic
            data={[organizationSchema, websiteSchema]}
            id="global"
          />
        </head>
        <body className={`${inter.variable} ${lora.variable} antialiased`}>
          <ErrorBoundary>
            <NextIntlClientProvider messages={messages}>
              <AppProvider>
                <ThemeProviderWrapper>{children}</ThemeProviderWrapper>
              </AppProvider>
              <WebVitalsReporter />
            </NextIntlClientProvider>
          </ErrorBoundary>
        </body>
      </html>
    );
  }

  // Load messages for the detected locale
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning className="light">
      <head>
        <StructuredDataStatic
          data={[organizationSchema, websiteSchema]}
          id="global"
        />
      </head>
      <body className={`${inter.variable} ${lora.variable} antialiased`}>
        <ErrorBoundary>
          <NextIntlClientProvider messages={messages}>
            <AppProvider>
              <ThemeProviderWrapper>{children}</ThemeProviderWrapper>
            </AppProvider>
            <WebVitalsReporter />
          </NextIntlClientProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
