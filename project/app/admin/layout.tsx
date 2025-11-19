import type React from "react";
import "@/app/globals.css";
import type { Metadata } from "next";
import { DashboardLayout } from "@/app/admin/dashboard/_components/dashboard-layout";
import { AuthGuard } from "@/features/auth/components/auth-guard";

const ADMIN_TITLE = "IV Business Admin Dashboard";
const ADMIN_DESCRIPTION = "Admin dashboard for managing IV business appointments, orders, and customers";

export const metadata: Metadata = {
  title: ADMIN_TITLE,
  description: ADMIN_DESCRIPTION,
};

interface AdminLayoutProps {
  readonly children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <AuthGuard authType="admin">
      <DashboardLayout>{children}</DashboardLayout>
    </AuthGuard>
  );
}
