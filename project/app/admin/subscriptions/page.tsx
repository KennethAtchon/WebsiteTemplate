/**
 * Admin Subscriptions Page - Modern SaaS Design
 *
 * Admin view for managing all subscriptions, viewing analytics,
 * and subscription-related operations.
 * Optimized: Server component with client view component.
 */

import { Metadata } from "next";
import { SubscriptionsView } from "@/features/admin/components/subscriptions/subscriptions-view";

export const metadata: Metadata = {
  title: "Subscriptions - Admin Dashboard | CalcPro",
  description:
    "Manage subscriptions, view analytics, and handle subscription-related operations",
};

export default function AdminSubscriptionsPage() {
  return <SubscriptionsView />;
}
