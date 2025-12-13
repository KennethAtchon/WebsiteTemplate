/**
 * Subscriptions List Component - Modern SaaS Design
 *
 * Displays a list of all subscriptions with filtering and search.
 */

"use client";

import { useState, useMemo, useEffect } from "react";
import { useTranslations } from "next-intl";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import {
  usePaginatedData,
  type PaginationInfo,
} from "@/shared/hooks/use-paginated-data";
import { ErrorAlert } from "@/shared/components/custom-ui/error-alert";
import { EmptyState } from "@/shared/components/custom-ui/empty-state";
import { Subscription } from "@/features/subscriptions/types/subscription.types";
import { Search, Package, Loader2 } from "lucide-react";
import Link from "next/link";

export function SubscriptionsList() {
  const t = useTranslations();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [tierFilter, setTierFilter] = useState<string>("all");

  // Build URL with filters - SWR will cache each unique combination
  const urlBuilder = useMemo(
    () => (page: number, limit: number) => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (tierFilter !== "all") params.append("tier", tierFilter);

      return `/api/admin/subscriptions?${params.toString()}`;
    },
    [statusFilter, tierFilter]
  );

  // Fetch subscriptions with pagination using SWR
  const {
    data,
    loading,
    error,
    pagination,
    fetchPage,
    refetch: _refetch,
  } = usePaginatedData<Subscription>(urlBuilder, {
    initialLimit: 20,
    serviceName: "subscriptions-list",
    transformResponse: (response: unknown) => {
      const apiResponse = response as {
        subscriptions: Subscription[];
        pagination: PaginationInfo;
      };
      // Response is auto-unwrapped by authenticatedFetchJson
      const subscriptions = Array.isArray(apiResponse.subscriptions)
        ? apiResponse.subscriptions
        : [];
      const paginationData = apiResponse.pagination || {
        total: subscriptions.length,
        page: 1,
        limit: 20,
        totalPages: Math.ceil(subscriptions.length / 20),
        hasMore: false,
      };

      return {
        data: subscriptions,
        pagination: {
          page: paginationData.page,
          limit: paginationData.limit,
          total: paginationData.total,
          totalPages: paginationData.totalPages,
          hasMore: paginationData.hasMore || false,
        },
      };
    },
  });

  // Refetch when filters change
  useEffect(() => {
    fetchPage(1);
  }, [statusFilter, tierFilter, fetchPage]);

  // Client-side search filtering
  const filteredSubscriptions = useMemo(() => {
    if (!data || !Array.isArray(data)) return [];
    return data.filter((sub) => {
      const matchesSearch =
        sub.userId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sub.tier.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [data, searchTerm]);

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "active":
        return "default";
      case "trialing":
        return "secondary";
      case "past_due":
        return "destructive";
      case "canceled":
        return "outline";
      default:
        return "secondary";
    }
  };

  if (loading && (!Array.isArray(data) || !data.length)) {
    return (
      <Card className="border-2">
        <CardContent className="py-12">
          <div className="flex items-center justify-center">
            <div className="text-center space-y-4">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              <p className="text-muted-foreground">
                {t("admin_subscriptions_loading")}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-2xl">
              {t("admin_subscriptions_title")}
            </CardTitle>
            <CardDescription className="mt-1">
              {t("admin_subscriptions_manage_analytics")}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("admin_subscriptions_placeholder_search")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-10"
              />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <div className="space-y-2 min-w-[150px]">
            <label className="text-sm font-medium">
              {t("admin_subscriptions_filter_status")}
            </label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t("admin_subscriptions_filter_status_all")}
                </SelectItem>
                <SelectItem value="active">
                  {t("admin_subscriptions_filter_status_active")}
                </SelectItem>
                <SelectItem value="trialing">
                  {t("admin_subscriptions_filter_status_trialing")}
                </SelectItem>
                <SelectItem value="past_due">
                  {t("admin_subscriptions_filter_status_past_due")}
                </SelectItem>
                <SelectItem value="canceled">
                  {t("admin_subscriptions_filter_status_canceled")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 min-w-[150px]">
            <label className="text-sm font-medium">
              {t("admin_subscriptions_filter_tier")}
            </label>
            <Select value={tierFilter} onValueChange={setTierFilter}>
              <SelectTrigger className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t("admin_subscriptions_filter_tier_all")}
                </SelectItem>
                <SelectItem value="basic">Basic</SelectItem>
                <SelectItem value="pro">Pro</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <ErrorAlert error={error} />

        {/* Table */}
        {filteredSubscriptions.length === 0 && !loading ? (
          <EmptyState
            icon={Package}
            title={t("admin_subscriptions_empty_title")}
            description={t("admin_subscriptions_empty_description")}
            variant="minimal"
          />
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">
                    {t("admin_subscriptions_table_user_id")}
                  </TableHead>
                  <TableHead className="font-semibold">
                    {t("admin_subscriptions_table_tier")}
                  </TableHead>
                  <TableHead className="font-semibold">
                    {t("admin_subscriptions_table_status")}
                  </TableHead>
                  <TableHead className="font-semibold">
                    {t("admin_subscriptions_table_usage")}
                  </TableHead>
                  <TableHead className="font-semibold">
                    {t("admin_subscriptions_table_period")}
                  </TableHead>
                  <TableHead className="font-semibold">
                    {t("admin_subscriptions_table_actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSubscriptions.map((sub) => (
                  <TableRow
                    key={sub.id}
                    className="hover:bg-muted/50 transition-colors"
                  >
                    <TableCell className="font-medium">
                      {sub.userId.substring(0, 8)}...
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {sub.tier}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={getStatusBadgeVariant(sub.status)}
                        className="capitalize"
                      >
                        {sub.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {sub.usageLimit === null ? (
                        <span className="text-muted-foreground">
                          {t("admin_subscriptions_usage_unlimited")}
                        </span>
                      ) : (
                        `${sub.usageCount} / ${sub.usageLimit}`
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {sub.currentPeriodStart && sub.currentPeriodEnd
                        ? `${new Date(sub.currentPeriodStart).toLocaleDateString()} - ${new Date(sub.currentPeriodEnd).toLocaleDateString()}`
                        : t("admin_subscriptions_usage_na")}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/admin/customers?userId=${sub.userId}`}>
                          {t("admin_subscriptions_view_customer")}
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="text-sm text-muted-foreground">
              {t("common_pagination_showing", {
                page: pagination.page,
                totalPages: pagination.totalPages,
                total: pagination.total,
                item: t("common_pagination_subscriptions"),
              })}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchPage(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                {t("common_pagination_previous")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchPage(pagination.page + 1)}
                disabled={!pagination.hasMore}
              >
                {t("common_pagination_next")}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
