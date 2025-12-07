/**
 * Contact Messages Page - Modern SaaS Design
 *
 * Admin page for viewing and managing customer contact messages.
 * Optimized: Server component with client component for interactivity.
 */

import { Metadata } from "next";
import { MessageSquare } from "lucide-react";
import { ContactMessagesInteractive } from "./contact-messages-interactive";
import { getTranslations } from "next-intl/server";

export const metadata: Metadata = {
  title: "Contact Messages - Admin Dashboard | CalcPro",
  description: "View and manage customer inquiries and support requests",
};

export default async function ContactMessagesPage() {
  const t = await getTranslations();
  return (
    <div className="space-y-6">
      {/* Header - Server Component */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <MessageSquare className="h-6 w-6 text-primary" />
          </div>
          {t("admin.contact.messages.title")}
        </h1>
        <p className="text-muted-foreground text-lg">
          {t("admin.contact.messages.view.manage")}
        </p>
      </div>

      {/* Interactive Table - Client Component */}
      <ContactMessagesInteractive />
    </div>
  );
}
