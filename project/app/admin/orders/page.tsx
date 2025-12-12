/**
 * Admin Orders Page - Modern SaaS Design
 *
 * Orders management page for viewing and managing customer orders.
 * Optimized: Server component with initial data fetching.
 */

import { OrdersView } from "@/features/admin/components/orders/orders-view";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { requireServerAdmin } from "@/shared/services/auth/server-auth";

// Force dynamic rendering since we use headers() for auth
export const dynamic = "force-dynamic";
import { getOrders } from "@/shared/services/db/services";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("metadata_admin_orders_title"),
    description: t("metadata_admin_orders_description"),
  };
}

interface OrdersPageProps {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    search?: string;
    status?: string;
  }>;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  await requireServerAdmin();

  const params = await searchParams;
  const page = params.page ? parseInt(params.page, 10) : 1;
  const limit = params.limit ? parseInt(params.limit, 10) : 50;
  const search = params.search || undefined;
  const status = params.status || undefined;

  // Fetch orders data server-side with filters from URL params
  const initialOrders = await getOrders({
    page,
    limit,
    search,
    status,
  });

  return <OrdersView initialOrders={initialOrders} />;
}
