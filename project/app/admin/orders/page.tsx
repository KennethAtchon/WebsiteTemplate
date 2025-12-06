/**
 * Admin Orders Page - Modern SaaS Design
 *
 * Orders management page for viewing and managing customer orders.
 * Optimized: Server component with client view component.
 */

import { Metadata } from "next";
import { OrdersView } from "@/features/admin/components/orders/orders-view";

export const metadata: Metadata = {
  title: "Orders - Admin Dashboard | CalcPro",
  description:
    "View and manage customer orders, track payments, and process refunds",
};

export default function OrdersPage() {
  return <OrdersView />;
}
