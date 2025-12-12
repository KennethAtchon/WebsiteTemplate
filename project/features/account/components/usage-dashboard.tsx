/**
 * Usage Dashboard Component
 *
 * Component for displaying usage statistics, calculation history,
 * and usage trends over time.
 */

"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { exportCalculatorDataAction } from "@/app/(customer)/(main)/calculator/actions";
import { Download, Package } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Progress } from "@/shared/components/ui/progress";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { ErrorAlert } from "@/shared/components/custom-ui/error-alert";
import { EmptyState } from "@/shared/components/custom-ui/empty-state";
import { useTranslations } from "next-intl";
import { useApp } from "@/shared/contexts/app-context";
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

interface CalculationHistoryItem {
  id: string;
  calculationType: string;
  createdAt: Date;
  calculationTime: number;
}

interface UsageDashboardProps {
  /**
   * Initial usage stats fetched in Server Component.
   */
  initialUsageStats?: UsageStats | null;

  /**
   * Initial calculation history fetched in Server Component.
   */
  initialHistory?: CalculationHistoryItem[] | null;
}

export function UsageDashboard({
  initialUsageStats,
  initialHistory,
}: UsageDashboardProps = {}) {
  const t = useTranslations();
  const { user } = useApp();
  const [exportError, setExportError] = useState<string | null>(null);

  // Use data directly from Server Component props
  const usageStats = initialUsageStats || null;
  const history = initialHistory || null;

  const handleExportUsage = async () => {
    if (!user) return;

    try {
      const result = await exportCalculatorDataAction({ format: "csv" });

      if (!result.success) {
        setExportError(result.error || "Failed to export usage data");
        return;
      }

      if (result.url) {
        window.open(result.url, "_blank");
      } else {
        // TODO: When export is implemented, this will return a URL
        setExportError(
          result.message || "Export functionality will be available soon"
        );
      }
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Failed to export usage data"
      );
    }
  };

  // Get calculator labels from centralized config
  const getCalculationTypeLabel = (type: string): string => {
    return getCalculatorShortName(type as CalculationType);
  };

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
              <CardDescription>{t("account_usage_last_ten")}</CardDescription>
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
                  <TableHead>{t("account_usage_date")}</TableHead>
                  <TableHead className="text-right">
                    {t("account_usage_time")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(history || []).map((calc) => (
                  <TableRow key={calc.id}>
                    <TableCell className="font-medium">
                      {getCalculationTypeLabel(calc.calculationType)}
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
