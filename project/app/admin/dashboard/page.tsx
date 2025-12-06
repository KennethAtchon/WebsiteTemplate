/**
 * Admin Dashboard Page - Modern SaaS Design
 *
 * Main admin dashboard page with business metrics and analytics.
 * Optimized: Server component with client view component.
 */

import { Metadata } from "next";
import { DashboardView } from "@/features/admin/components/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Admin Dashboard - CalcPro",
  description:
    "Admin dashboard for managing subscriptions, orders, and customers",
};

export default async function DashboardPage() {
  return <DashboardView />;
}
