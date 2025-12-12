/**
 * Account Interactive Component - Client Component
 *
 * Handles interactive parts of account page: tabs and tab content
 */

"use client";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import {
  Calculator,
  CreditCard,
  TrendingUp,
  Package,
  User,
} from "lucide-react";
import { SubscriptionManagement } from "@/features/account/components/subscription-management";
import { UsageDashboard } from "@/features/account/components/usage-dashboard";
import { CalculatorInterface } from "@/features/account/components/calculator-interface";
import { ProfileEditor } from "@/features/account/components/profile-editor";
import { OrdersView } from "@/features/account/components/orders-view";
import { useTranslations } from "next-intl";

interface AccountInteractiveProps {
  /**
   * Initial profile data fetched in Server Component.
   */
  initialProfile?: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    address: string | null;
    role: string;
    timezone: string | null;
    createdAt: Date;
    updatedAt: Date;
  } | null;

  /**
   * Initial usage stats fetched in Server Component.
   */
  initialUsageStats?: {
    currentUsage: number;
    usageLimit: number | null;
    percentageUsed: number;
    resetDate?: string;
  } | null;

  /**
   * Initial calculation history fetched in Server Component.
   */
  initialHistory?: Array<{
    id: string;
    calculationType: string;
    createdAt: Date;
    calculationTime: number;
  }> | null;

  /**
   * Initial orders data fetched in Server Component.
   */
  initialOrders?: {
    orders: Array<{
      id: string;
      createdAt: Date;
      totalAmount: string | number;
      status: string;
    }>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
    hasPrevious: boolean;
  } | null;
}

export function AccountInteractive({
  initialProfile,
  initialUsageStats,
  initialHistory,
  initialOrders,
}: AccountInteractiveProps = {}) {
  const t = useTranslations();
  return (
    <Tabs defaultValue="calculator" className="space-y-6">
      <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 h-auto p-1 bg-muted/50">
        <TabsTrigger
          value="calculator"
          className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          <Calculator className="h-4 w-4" />
          <span className="hidden sm:inline">
            {t("account_tabs_calculator")}
          </span>
          <span className="sm:hidden">
            {t("account_tabs_calculator_short")}
          </span>
        </TabsTrigger>
        <TabsTrigger
          value="subscription"
          className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          <CreditCard className="h-4 w-4" />
          <span className="hidden sm:inline">
            {t("account_tabs_subscription")}
          </span>
          <span className="sm:hidden">
            {t("account_tabs_subscription_short")}
          </span>
        </TabsTrigger>
        <TabsTrigger
          value="usage"
          className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          <TrendingUp className="h-4 w-4" />
          {t("account_tabs_usage")}
        </TabsTrigger>
        <TabsTrigger
          value="orders"
          className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          <Package className="h-4 w-4" />
          {t("account_tabs_orders")}
        </TabsTrigger>
        <TabsTrigger
          value="profile"
          className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          <User className="h-4 w-4" />
          {t("account_tabs_profile")}
        </TabsTrigger>
      </TabsList>

      {/* Tab Content */}
      <TabsContent value="calculator" className="space-y-6 mt-6">
        <CalculatorInterface />
      </TabsContent>

      <TabsContent value="subscription" className="space-y-6 mt-6">
        <SubscriptionManagement initialUsageStats={initialUsageStats} />
      </TabsContent>

      <TabsContent value="usage" className="space-y-6 mt-6">
        <UsageDashboard
          initialUsageStats={initialUsageStats}
          initialHistory={initialHistory}
        />
      </TabsContent>

      <TabsContent value="orders" className="space-y-6 mt-6">
        <OrdersView initialOrders={initialOrders} />
      </TabsContent>

      <TabsContent value="profile" className="space-y-6 mt-6">
        <ProfileEditor initialProfile={initialProfile} />
      </TabsContent>
    </Tabs>
  );
}
