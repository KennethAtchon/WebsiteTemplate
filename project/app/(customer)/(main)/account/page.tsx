/**
 * Account Page - Modern SaaS Design
 *
 * User account dashboard with subscription management, usage tracking, and calculator access.
 * Optimized: Server component with client components for interactivity.
 */

import { Metadata } from "next";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { AccountInteractive } from "./account-interactive";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";

export const metadata: Metadata = generateBusinessMetadata({
  title: "Account Dashboard - Professional Calculator Suite",
  description:
    "Manage your subscription, view usage statistics, and access professional financial calculators.",
});

export default function AccountPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-7xl">
          {/* Header Section - Server Component */}
          <div className="mb-8 space-y-2">
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
              Account Dashboard
            </h1>
            <p className="text-lg text-muted-foreground">
              Manage your subscription, view usage, and access calculators
            </p>
          </div>

          {/* Interactive Tabs - Client Component */}
          <AccountInteractive />
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
