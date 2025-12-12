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
import { getUsers } from "@/shared/services/db/services";
import { Users } from "lucide-react";

// Force dynamic rendering since we use headers() for auth
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("metadata_admin_customers_title"),
    description: t("metadata_admin_customers_description"),
  };
}

export default async function CustomersPage() {
  const t = await getTranslations();
  await requireServerAdmin();

  // Fetch initial users data server-side
  const initialUsers = await getUsers({
    page: 1,
    limit: 50,
  });

  return (
    <div className="space-y-6">
      {/* Header - Server Component */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Users className="h-6 w-6 text-primary" />
          </div>
          {t("admin_customers_title")}
        </h1>
        <p className="text-muted-foreground text-lg">
          {t("admin_customers_manage_track")}
        </p>
      </div>

      {/* Interactive View - Client Component */}
      <CustomersView initialUsers={initialUsers} />
    </div>
  );
}
