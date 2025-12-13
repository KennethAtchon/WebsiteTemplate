/**
 * Admin Settings Page - Modern SaaS Design
 *
 * Admin settings page for updating user profile and password.
 * Optimized: Server component with client component for interactivity.
 */

import { Settings } from "lucide-react";
import { SettingsInteractive } from "./components/settings-interactive";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { getServerUser } from "@/shared/services/auth/server-auth";
import { getUserProfile } from "@/shared/services/db/services";

// Force dynamic rendering since we use headers() for auth
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("metadata_admin_settings_title"),
    description: t("metadata_admin_settings_description"),
  };
}

export default async function SettingsPage() {
  const t = await getTranslations();

  // Fetch initial profile data server-side
  let initialProfile = null;

  try {
    const authResult = await getServerUser();
    if (authResult) {
      initialProfile = await getUserProfile(authResult.user.id);
    }
  } catch (error) {
    // Gracefully fall back - client will handle error
    console.error("Failed to load profile in server component:", error);
  }

  return (
    <div className="space-y-6">
      {/* Header - Server Component */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Settings className="h-6 w-6 text-primary" />
          </div>
          {t("metadata_admin_settings_title")}
        </h1>
        <p className="text-muted-foreground text-lg">
          {t("metadata_admin_settings_description")}
        </p>
      </div>

      {/* Interactive Form - Client Component */}
      <SettingsInteractive initialProfile={initialProfile} />
    </div>
  );
}
