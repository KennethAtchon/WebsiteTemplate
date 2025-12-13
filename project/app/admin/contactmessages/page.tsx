/**
 * Contact Messages Page - Modern SaaS Design
 *
 * Admin page for viewing and managing customer contact messages.
 * Optimized: Server component with initial data fetching.
 */

import { MessageSquare } from "lucide-react";
import { ContactMessagesInteractive } from "./components/contact-messages-interactive";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { requireServerAdmin } from "@/shared/services/auth/server-auth";

// Force dynamic rendering since we use headers() for auth
export const dynamic = "force-dynamic";
import { getContactMessages } from "@/shared/services/db/services";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("metadata_admin_contact_messages_title"),
    description: t("metadata_admin_contact_messages_description"),
  };
}

export default async function ContactMessagesPage() {
  const t = await getTranslations();
  await requireServerAdmin();

  // Fetch initial contact messages data server-side
  const initialMessages = await getContactMessages({
    page: 1,
    limit: 50,
  });

  return (
    <div className="space-y-6">
      {/* Header - Server Component */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <MessageSquare className="h-6 w-6 text-primary" />
          </div>
          {t("admin_contact_messages_title")}
        </h1>
        <p className="text-muted-foreground text-lg">
          {t("admin_contact_messages_view_manage")}
        </p>
      </div>

      {/* Interactive Table - Client Component */}
      <ContactMessagesInteractive initialMessages={initialMessages} />
    </div>
  );
}
