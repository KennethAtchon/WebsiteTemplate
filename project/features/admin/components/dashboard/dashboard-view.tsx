/**
 * Dashboard View - Modern SaaS Design
 *
 * Main admin dashboard view with metrics, analytics, and quick access to key sections.
 */

"use client";

import {
  DollarSign,
  TrendingUp,
  Users,
  CreditCard,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, startTransition } from "react";

import { RecentOrdersList } from "@/features/admin/components/orders/recent-orders-list";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { useApp } from "@/shared/contexts/app-context";
import { debugLog } from "@/shared/utils/debug";
import { useTranslations } from "next-intl";

interface CustomersCountResponse {
  totalCustomers: number;
  percentChange: number | null;
}

interface ConversionResponse {
  conversionRate: number;
  percentChange: number | null;
}

interface RevenueResponse {
  totalRevenue: number;
  percentChange: number | null;
}

interface SubscriptionsResponse {
  activeSubscriptions: number;
  mrr: number;
  churnRate: number;
  arpu: number;
}

interface MetricState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

const INITIAL_METRIC_STATE = {
  data: null,
  loading: true,
  error: null,
};

const CURRENCY_FORMAT_OPTIONS = {
  style: "currency" as const,
  currency: "USD",
  maximumFractionDigits: 0,
};

const PERCENTAGE_DECIMAL_PLACES = 1;
const DASHBOARD_LIST_LIMIT = 5;

// formatPercentageChange moved to component to use translations

function useMetricData<T>(
  endpoint: string,
  serviceName: string,
  user: any,
  authLoading: boolean
): MetricState<T> {
  const [state, setState] = useState<MetricState<T>>(INITIAL_METRIC_STATE);

  useEffect(() => {
    if (authLoading || !user) return;

    let isMounted = true;
    // Use startTransition to avoid synchronous setState in effect warning
    startTransition(() => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
    });

    authenticatedFetchJson<T>(endpoint)
      .then((data) => {
        if (!isMounted) return;

        debugLog.info(`Successfully fetched ${serviceName} data`, {
          service: "dashboard-view",
          endpoint,
          userId: user.uid,
        });

        setState({
          data,
          loading: false,
          error: null,
        });
      })
      .catch((error) => {
        if (!isMounted) return;

        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        debugLog.error(
          `Failed to fetch ${serviceName} data`,
          {
            service: "dashboard-view",
            endpoint,
            userId: user.uid,
          },
          error
        );

        setState((prev) => ({
          ...prev,
          loading: false,
          error: errorMessage,
        }));
      });

    return () => {
      isMounted = false;
    };
  }, [endpoint, serviceName, user, authLoading]);

  return state;
}

interface MetricCardProps {
  title: string;
  icon: React.ElementType;
  value: string | number;
  change: string;
  loading: boolean;
  error: string | null;
  formatValue?: (value: any) => string;
}

function MetricCard({
  title,
  icon: Icon,
  value,
  change,
  loading,
  error,
  formatValue,
  loadingText,
}: MetricCardProps & { loadingText?: string }) {
  const displayValue =
    formatValue && typeof value === "number" ? formatValue(value) : value;

  return (
    <Card className="border-2 hover:shadow-lg transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center gap-2 text-2xl font-bold text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            {loadingText || "Loading..."}
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        ) : (
          <>
            <div className="text-3xl font-bold tracking-tight">
              {displayValue}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{change}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

interface TabSectionProps {
  title: string;
  description: string;
  icon: React.ElementType;
  linkHref: string;
  linkText: string;
  children: React.ReactNode;
}

function TabSection({
  title,
  description,
  icon: Icon,
  linkHref,
  linkText,
  children,
}: TabSectionProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <Icon className="h-5 w-5 text-primary" />
            {title}
          </h2>
          <p className="text-muted-foreground text-sm mt-1">{description}</p>
        </div>
        <Button asChild variant="outline" className="shadow-sm">
          <Link href={linkHref}>{linkText}</Link>
        </Button>
      </div>
      {children}
    </div>
  );
}

export function DashboardView() {
  const t = useTranslations();
  const { user, authLoading } = useApp();

  const formatPercentageChange = (percentChange: number | null): string => {
    if (percentChange === null) {
      return t("admin_dashboard_no_comparison_data");
    }

    const sign = percentChange > 0 ? "+" : "";
    return t("admin_dashboard_percent_change", {
      sign,
      value: percentChange.toFixed(PERCENTAGE_DECIMAL_PLACES),
    });
  };

  const customersData = useMetricData<CustomersCountResponse>(
    "/api/users/customers-count",
    "customers count",
    user,
    authLoading
  );

  const conversionData = useMetricData<ConversionResponse>(
    "/api/admin/analytics",
    "conversion analytics",
    user,
    authLoading
  );

  const revenueData = useMetricData<RevenueResponse>(
    "/api/customer/orders/total-revenue",
    "revenue data",
    user,
    authLoading
  );

  const subscriptionsData = useMetricData<SubscriptionsResponse>(
    "/api/admin/subscriptions/analytics",
    "subscriptions analytics",
    user,
    authLoading
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight">
          {t("admin_dashboard_overview")}
        </h1>
        <p className="text-muted-foreground text-lg">
          {t("admin_dashboard_monitor_performance")}
        </p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title={t("admin_dashboard_monthly_recurring_revenue")}
          icon={DollarSign}
          value={subscriptionsData.data?.mrr ?? 0}
          change={t("admin_dashboard_subscription_revenue")}
          loading={subscriptionsData.loading}
          error={subscriptionsData.error}
          loadingText={t("admin_dashboard_loading")}
          formatValue={(value: number) =>
            value.toLocaleString("en-US", CURRENCY_FORMAT_OPTIONS)
          }
        />

        <MetricCard
          title={t("admin_dashboard_active_subscriptions")}
          icon={CreditCard}
          value={subscriptionsData.data?.activeSubscriptions ?? 0}
          change={t("admin_dashboard_currently_active")}
          loading={subscriptionsData.loading}
          error={subscriptionsData.error}
          loadingText={t("admin_dashboard_loading")}
          formatValue={(value: number) => value.toLocaleString()}
        />

        <MetricCard
          title={t("admin_dashboard_average_revenue_per_user")}
          icon={TrendingUp}
          value={subscriptionsData.data?.arpu ?? 0}
          change={t("admin_dashboard_churn", {
            rate: subscriptionsData.data?.churnRate?.toFixed(2) ?? 0,
          })}
          loading={subscriptionsData.loading}
          error={subscriptionsData.error}
          loadingText={t("admin_dashboard_loading")}
          formatValue={(value: number) =>
            value.toLocaleString("en-US", CURRENCY_FORMAT_OPTIONS)
          }
        />

        <MetricCard
          title={t("admin_dashboard_total_customers")}
          icon={Users}
          value={customersData.data?.totalCustomers ?? 0}
          change={formatPercentageChange(
            customersData.data?.percentChange ?? null
          )}
          loading={customersData.loading}
          error={customersData.error}
          loadingText={t("admin_dashboard_loading")}
          formatValue={(value: number) => value.toLocaleString()}
        />
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <MetricCard
          title={t("admin_dashboard_conversion_rate")}
          icon={TrendingUp}
          value={`${conversionData.data?.conversionRate ?? 0}%`}
          change={formatPercentageChange(
            conversionData.data?.percentChange ?? null
          )}
          loading={conversionData.loading}
          error={conversionData.error}
          loadingText={t("admin_dashboard_loading")}
        />

        <MetricCard
          title={t("admin_dashboard_total_revenue")}
          icon={DollarSign}
          value={revenueData.data?.totalRevenue ?? 0}
          change={formatPercentageChange(
            revenueData.data?.percentChange ?? null
          )}
          loading={revenueData.loading}
          error={revenueData.error}
          loadingText={t("admin_dashboard_loading")}
          formatValue={(value: number) =>
            value.toLocaleString("en-US", CURRENCY_FORMAT_OPTIONS)
          }
        />
      </div>

      {/* Sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        <TabSection
          title={t("admin_dashboard_recent_orders")}
          description={t("admin_dashboard_review_latest_orders")}
          icon={DollarSign}
          linkHref="/admin/orders"
          linkText={t("admin_dashboard_view_all_orders")}
        >
          <Card className="border-2">
            <CardContent className="pt-6">
              <RecentOrdersList limit={DASHBOARD_LIST_LIMIT} />
            </CardContent>
          </Card>
        </TabSection>

        <TabSection
          title={t("admin_subscriptions_title")}
          description={t("admin_dashboard_view_manage_subscriptions")}
          icon={CreditCard}
          linkHref="/admin/subscriptions"
          linkText={t("admin_dashboard_view_all_subscriptions")}
        >
          <Card className="border-2">
            <CardContent className="pt-6">
              <div className="space-y-4">
                {subscriptionsData.loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : subscriptionsData.error ? (
                  <div className="flex items-center gap-2 text-sm text-destructive py-8">
                    <AlertCircle className="h-4 w-4" />
                    {subscriptionsData.error}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        {t("admin_dashboard_active_subscriptions_label")}
                      </span>
                      <span className="text-2xl font-bold">
                        {subscriptionsData.data?.activeSubscriptions ?? 0}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        {t("admin_dashboard_monthly_recurring_revenue_label")}
                      </span>
                      <span className="text-lg font-semibold">
                        {subscriptionsData.data?.mrr?.toLocaleString(
                          "en-US",
                          CURRENCY_FORMAT_OPTIONS
                        ) ?? "$0"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        {t("admin_dashboard_churn_rate")}
                      </span>
                      <span className="text-lg font-semibold">
                        {subscriptionsData.data?.churnRate?.toFixed(2) ?? 0}%
                      </span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </TabSection>
      </div>
    </div>
  );
}
