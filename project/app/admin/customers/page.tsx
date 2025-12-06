/**
 * Admin Customers Page - Modern SaaS Design
 *
 * Customers management page for viewing and managing customer accounts.
 * Optimized: Server component with client view component.
 */

import { Metadata } from "next";
import { CustomersView } from "@/features/admin/components/customers/customers-view";

export const metadata: Metadata = {
  title: "Customers - Admin Dashboard | CalcPro",
  description:
    "Manage and track all customer information, history, and engagement",
};

export default function CustomersPage() {
  return <CustomersView />;
}
