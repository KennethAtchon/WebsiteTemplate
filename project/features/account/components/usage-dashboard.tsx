/**
 * Usage Dashboard Component
 *
 * Component for displaying usage statistics, calculation history,
 * and usage trends over time.
 */

"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { useApp } from "@/shared/contexts/app-context";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { useSWRFetcher } from "@/shared/hooks/use-swr-fetcher";
import { Loader2, Download, Package } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Progress } from "@/shared/components/ui/progress";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { ErrorAlert } from "@/shared/components/custom-ui/error-alert";
import { EmptyState } from "@/shared/components/custom-ui/empty-state";
import { useTranslations } from "next-intl";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { CalculationType } from "@/features/calculator/types/calculator.types";
import { getCalculatorShortName } from "@/features/calculator/constants/calculator.constants";

interface UsageStats {
  currentUsage: number;
  usageLimit: number | null;
  percentageUsed: number;
  resetDate?: string;
}

interface CalculationHistory {
  id: string;
  type: CalculationType;
  createdAt: Date;
  calculationTime: number;
}

export function UsageDashboard() {
  const t = useTranslations();
  const { user } = useApp();
  const fetcher = useSWRFetcher();

  // Fetch usage stats and history in parallel with SWR
  // SWR automatically handles caching, deduplication, and background revalidation
  const {
    data: usageStats,
    error: statsError,
    isLoading: statsLoading,
  } = useSWR<UsageStats>(
    user ? "/api/calculator/usage" : null,
    fetcher as (url: string) => Promise<UsageStats>
  );

  const {
    data: history,
    error: historyError,
    isLoading: historyLoading,
  } = useSWR<CalculationHistory[]>(
    user ? "/api/calculator/history?limit=10" : null,
    fetcher as (url: string) => Promise<CalculationHistory[]>,
    {
      // Don't throw on error for history - just return empty array
      onError: () => {},
    }
  );

  const loading = statsLoading || historyLoading;
  const error = statsError || historyError;
  const [exportError, setExportError] = useState<string | null>(null);

  const handleExportUsage = async () => {
    if (!user) return;

    try {
      const response = await authenticatedFetchJson<{ url: string }>(
        "/api/calculator/export",
        {
          method: "POST",
          body: JSON.stringify({ format: "csv" }),
        }
      );

      if (response.url) {
        window.open(response.url, "_blank");
      }

      // Invalidate usage stats cache after export (in case export triggers any updates)
      mutate("/api/calculator/usage");
      mutate(
        (key) =>
          typeof key === "string" && key.includes("/api/calculator/history")
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Failed to export usage data"
      );
    }
  };

  // Get calculator labels from centralized config
  const getCalculationTypeLabel = (type: CalculationType): string => {
    return getCalculatorShortName(type);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <EmptyState
        icon={Package}
        title={t("account_usage_authentication_required")}
        description={t("common_please_sign_in_to_view_your_usage_statistics")}
      />
    );
  }

  if (error) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : t("common_unable_to_load_usage_data");
    return (
      <div className="space-y-6">
        <ErrorAlert error={errorMessage} />
        <EmptyState
          icon={Package}
          title={t("common_unable_to_load_usage_data")}
          description={errorMessage}
          action={{
            label: t("shared_error_boundary_try_again"),
            onClick: () => window.location.reload(),
          }}
        />
      </div>
    );
  }

  if (!usageStats) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("account_usage_statistics")}</CardTitle>
          <CardDescription>
            {t("account_usage_no_subscription")}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <ErrorAlert error={error} />

      {/* Usage Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("account_usage_calculations_used")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{usageStats.currentUsage}</div>
            {usageStats?.usageLimit !== null && (
              <p className="text-xs text-muted-foreground">
                {t("account_usage_of_limit", { limit: usageStats.usageLimit })}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("account_usage_percentage")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {usageStats?.percentageUsed || 0}%
            </div>
            <Progress
              value={usageStats?.percentageUsed || 0}
              className="mt-2 h-2"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("account_usage_reset_date")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {usageStats?.resetDate
                ? new Date(usageStats.resetDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                : "N/A"}
            </div>
            {usageStats?.resetDate && (
              <p className="text-xs text-muted-foreground">
                {t("account_usage_next_billing_cycle")}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Usage Limit Warning - Only show if user has subscription AND limit reached */}
      {usageStats &&
        usageStats.usageLimit !== null &&
        usageStats.percentageUsed >= 100 && (
          <Alert variant="destructive">
            <AlertDescription>
              {t("account_subscription_reached_limit_upgrade")}
            </AlertDescription>
          </Alert>
        )}

      {/* Recent Calculations */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{t("account_usage_recent_calculations")}</CardTitle>
              <CardDescription>
                {t("common_your_last_10_calculations")}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportUsage}
              disabled={!!exportError}
            >
              <Download className="mr-2 h-4 w-4" />
              {t("account_usage_export")}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ErrorAlert error={exportError} />
          {(history?.length ?? 0) === 0 ? (
            <EmptyState
              icon={Package}
              title={t("account_usage_no_calculations")}
              description={t("account_usage_start_using")}
              variant="minimal"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("account_usage_type")}</TableHead>
                  <TableHead>{t("admin_contact_messages_date")}</TableHead>
                  <TableHead className="text-right">
                    {t("account_usage_time")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(history || []).map((calc) => (
                  <TableRow key={calc.id}>
                    <TableCell className="font-medium">
                      {getCalculationTypeLabel(calc.type)}
                    </TableCell>
                    <TableCell>
                      {new Date(calc.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {calc.calculationTime}ms
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Usage Tips */}
      <Card>
        <CardHeader>
          <CardTitle>{t("account_usage_tips")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>• {t("account_usage_tip_reset")}</p>
          <p>• {t("account_usage_tip_upgrade")}</p>
          <p>• {t("account_usage_tip_export")}</p>
          <p>• {t("account_usage_tip_contact")}</p>
        </CardContent>
      </Card>
    </div>
  );
}
