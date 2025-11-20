"use client";

import { DollarSign, TrendingUp, Users, CreditCard } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { RecentOrdersList } from "@/app/admin/orders/_components/recent-orders-list";
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { authenticatedFetchJson } from '@/shared/services/api/authenticated-fetch';
import { useAuth } from '@/features/auth/components/firebase-provider';
import { debugLog } from '@/shared/utils/debug';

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

function formatPercentageChange(percentChange: number | null): string {
  if (percentChange === null) {
    return "No comparison data";
  }

  const sign = percentChange > 0 ? "+" : "";
  return `${sign}${percentChange.toFixed(PERCENTAGE_DECIMAL_PLACES)}% from last month`;
}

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
    setState(prev => ({ ...prev, loading: true, error: null }));

    authenticatedFetchJson<T>(endpoint)
      .then((data) => {
        if (!isMounted) return;

        debugLog.info(`Successfully fetched ${serviceName} data`, {
          service: 'dashboard-view',
          endpoint,
          userId: user.uid
        });

        setState({
          data,
          loading: false,
          error: null,
        });
      })
      .catch((error) => {
        if (!isMounted) return;

        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        debugLog.error(`Failed to fetch ${serviceName} data`, {
          service: 'dashboard-view',
          endpoint,
          userId: user.uid
        }, error);

        setState(prev => ({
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
  formatValue
}: MetricCardProps) {
  const displayValue = formatValue && typeof value === 'number' ? formatValue(value) : value;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-2xl font-bold text-muted-foreground">
            Loading...
          </div>
        ) : error ? (
          <div className="text-sm text-red-500">{error}</div>
        ) : (
          <>
            <div className="text-2xl font-bold">{displayValue}</div>
            <p className="text-xs text-muted-foreground">{change}</p>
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

function TabSection({ title, description, icon: Icon, linkHref, linkText, children }: TabSectionProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        <Button asChild variant="outline">
          <Link href={linkHref}>
            <Icon className="mr-2 h-4 w-4" />
            {linkText}
          </Link>
        </Button>
      </div>
      {children}
    </div>
  );
}

export function DashboardView() {
  const { user, loading: authLoading } = useAuth();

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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Monitor your business performance and track key metrics.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <MetricCard
          title="Monthly Recurring Revenue"
          icon={DollarSign}
          value={subscriptionsData.data?.mrr ?? 0}
          change="Subscription revenue"
          loading={subscriptionsData.loading}
          error={subscriptionsData.error}
          formatValue={(value: number) => value.toLocaleString("en-US", CURRENCY_FORMAT_OPTIONS)}
        />

        <MetricCard
          title="Active Subscriptions"
          icon={CreditCard}
          value={subscriptionsData.data?.activeSubscriptions ?? 0}
          change="Currently active"
          loading={subscriptionsData.loading}
          error={subscriptionsData.error}
          formatValue={(value: number) => value.toLocaleString()}
        />

        <MetricCard
          title="ARPU"
          icon={TrendingUp}
          value={subscriptionsData.data?.arpu ?? 0}
          change={`Churn: ${subscriptionsData.data?.churnRate?.toFixed(2) ?? 0}%`}
          loading={subscriptionsData.loading}
          error={subscriptionsData.error}
          formatValue={(value: number) => value.toLocaleString("en-US", CURRENCY_FORMAT_OPTIONS)}
        />

        <MetricCard
          title="Total Customers"
          icon={Users}
          value={customersData.data?.totalCustomers ?? 0}
          change={formatPercentageChange(customersData.data?.percentChange ?? null)}
          loading={customersData.loading}
          error={customersData.error}
          formatValue={(value: number) => value.toLocaleString()}
        />

        <MetricCard
          title="Conversion Rate"
          icon={TrendingUp}
          value={`${conversionData.data?.conversionRate ?? 0}%`}
          change={formatPercentageChange(conversionData.data?.percentChange ?? null)}
          loading={conversionData.loading}
          error={conversionData.error}
        />
      </div>

      <TabSection
        title="Subscriptions"
        description="View and manage customer subscriptions"
        icon={CreditCard}
        linkHref="/admin/subscriptions"
        linkText="View All"
      >
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              {subscriptionsData.loading 
                ? 'Loading subscription data...' 
                : `${subscriptionsData.data?.activeSubscriptions ?? 0} active subscriptions`}
            </p>
          </CardContent>
        </Card>
      </TabSection>

      <TabSection
        title="Recent Orders"
        description="Review latest customer orders and transactions"
        icon={DollarSign}
        linkHref="/admin/orders"
        linkText="View All"
      >
        <RecentOrdersList limit={DASHBOARD_LIST_LIMIT} />
      </TabSection>
    </div>
  );
}