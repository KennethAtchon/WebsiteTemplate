/**
 * Account Page - Modern SaaS Design
 *
 * User account dashboard with subscription management, usage tracking, and calculator access.
 * Optimized: Server component with client components for interactivity.
 *
 * Fetches initial profile data in Server Component for faster initial load.
 */

import { Suspense } from "react";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { Section } from "@/shared/components/custom-ui/section";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import { AccountInteractive } from "./components/account-interactive";
import { AccountDataLoader } from "./components/account-data-loader";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";

// Force dynamic rendering since we use headers() for auth
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return createPageMetadata({
    title: t("metadata_account_title"),
    description: t("metadata_account_description"),
    path: "/account",
  }).metadata;
}

/**
 * Loading placeholder for account data
 */
function AccountLoadingPlaceholder() {
  return (
    <div className="space-y-6">
      <div className="h-12 w-64 animate-pulse rounded-md bg-muted" />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="h-48 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

export default async function AccountPage() {
  const t = await getTranslations();

  return (
    <PageLayout variant="customer">
      <Section maxWidth="7xl" padding="sm">
        {/* Header Section - Server Component */}
        <div className="mb-8 space-y-2">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            {t("account_page_title")}
          </h1>
          <p className="text-lg text-muted-foreground">
            {t("account_page_description")}
          </p>
        </div>

        {/* Data Loading with Suspense Boundary */}
        <Suspense fallback={<AccountLoadingPlaceholder />}>
          <AccountDataLoader>
            {(data: {
              profile: {
                id: string;
                name: string;
                email: string;
                phone: string | null;
                address: string | null;
                role: string;
                timezone: string | null;
                createdAt: Date;
                updatedAt: Date;
              } | null;
              usageStats: {
                currentUsage: number;
                usageLimit: number | null;
                percentageUsed: number;
                resetDate?: string;
              } | null;
              history: Array<{
                id: string;
                calculationType: string;
                createdAt: Date;
                calculationTime: number;
              }> | null;
              orders: {
                orders: Array<{
                  id: string;
                  createdAt: Date;
                  totalAmount: string | number;
                  status: string;
                }>;
                total: number;
                page: number;
                limit: number;
                totalPages: number;
                hasMore: boolean;
                hasPrevious: boolean;
              } | null;
            }) => (
              <AccountInteractive
                initialProfile={data.profile}
                initialUsageStats={data.usageStats}
                initialHistory={data.history}
                initialOrders={data.orders}
              />
            )}
          </AccountDataLoader>
        </Suspense>
      </Section>
    </PageLayout>
  );
}
