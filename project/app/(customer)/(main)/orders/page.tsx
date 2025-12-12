/**
 * Customer Orders Page - Modern SaaS Design
 *
 * Customer orders page for viewing order history.
 * Optimized: Server component with initial data fetching.
 */

import { OrdersView } from "@/features/account/components/orders-view";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { Section } from "@/shared/components/custom-ui/section";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import { getTranslations } from "next-intl/server";
import { requireServerAuth } from "@/shared/services/auth/server-auth";
import { getCustomerOrders } from "@/shared/services/db/services";
import type { Metadata } from "next";

// Force dynamic rendering since we use headers() for auth
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return createPageMetadata({
    title: t("metadata_account_orders_title"),
    description: t("metadata_account_orders_description"),
    path: "/orders",
  }).metadata;
}

interface OrdersPageProps {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    status?: string;
  }>;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const t = await getTranslations();
  const authResult = await requireServerAuth();

  const params = await searchParams;
  const page = params.page ? parseInt(params.page, 10) : 1;
  const limit = params.limit ? parseInt(params.limit, 10) : 20;
  const status = params.status || undefined;

  // Fetch customer orders server-side
  let initialOrders = null;
  try {
    const ordersResult = await getCustomerOrders(authResult.user.id, {
      page,
      limit,
      status,
    });
    // Transform Prisma Order (with Decimal) to client-friendly format
    initialOrders = {
      ...ordersResult,
      orders: ordersResult.orders.map((order) => ({
        id: order.id,
        createdAt: order.createdAt,
        totalAmount:
          typeof order.totalAmount === "object" &&
          "toNumber" in order.totalAmount
            ? order.totalAmount.toNumber()
            : Number(order.totalAmount),
        status: order.status || "pending",
      })),
    };
  } catch {
    // Gracefully fall back - orders may be unavailable
  }

  return (
    <PageLayout variant="customer">
      <Section maxWidth="7xl" padding="sm">
        {/* Header Section - Server Component */}
        <div className="mb-8 space-y-2">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            {t("account_orders_history")}
          </h1>
          <p className="text-lg text-muted-foreground">
            {t("account_orders_view_past")}
          </p>
        </div>

        {/* Orders List - Client Component */}
        <OrdersView initialOrders={initialOrders} />
      </Section>
    </PageLayout>
  );
}
