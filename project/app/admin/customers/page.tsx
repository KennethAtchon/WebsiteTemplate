/**
 * Admin Customers Page - Modern SaaS Design
 *
 * Customers management page for viewing and managing customer accounts.
 * Optimized: Server component with initial data fetching.
 */

import { CustomersView } from "@/features/admin/components/customers/customers-view";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { requireServerAdmin } from "@/shared/services/auth/server-auth";

// Force dynamic rendering since we use headers() for auth
export const dynamic = "force-dynamic";
import { getUsers } from "@/shared/services/db/services";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("metadata_admin_customers_title"),
    description: t("metadata_admin_customers_description"),
  };
}

export default async function CustomersPage() {
  await requireServerAdmin();

  // Fetch initial users data server-side
  const initialUsers = await getUsers({
    page: 1,
    limit: 50,
  });

  return <CustomersView initialUsers={initialUsers} />;
}
