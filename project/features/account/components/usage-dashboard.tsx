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
import { useApp } from "@/shared/contexts/app-context";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { useAsyncData } from "@/shared/hooks/use-async-data";
import { Loader2, Download, Package } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Progress } from "@/shared/components/ui/progress";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { ErrorAlert } from "@/shared/components/custom-ui/error-alert";
import { EmptyState } from "@/shared/components/custom-ui/empty-state";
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

interface UsageData {
  stats: UsageStats;
  history: CalculationHistory[];
}

export function UsageDashboard() {
  const { user } = useApp();

  // Fetch usage data (stats + history)
  const { data, loading, error } = useAsyncData<UsageData>(
    async () => {
      if (!user) {
        throw new Error("User not authenticated");
      }

      const [statsResponse, historyResponse] = await Promise.all([
        authenticatedFetchJson<{ data: UsageStats } | UsageStats>(
          "/api/calculator/usage"
        ),
        authenticatedFetchJson<{
          data: CalculationHistory[];
          pagination: unknown;
        }>("/api/calculator/history?limit=10").catch(() => ({
          data: [],
          pagination: null,
        })),
      ]);

      // Handle both new format { data: T } and old format T for backward compatibility
      const stats =
        "data" in statsResponse && statsResponse.data
          ? statsResponse.data
          : (statsResponse as UsageStats);

      return {
        stats,
        history: historyResponse.data || [],
      };
    },
    [user],
    {
      immediate: !!user,
      serviceName: "usage-dashboard",
      formatError: (err) =>
        err instanceof Error ? err.message : "Failed to load usage data",
    }
  );

  const usageStats = data?.stats ?? null;
  const history = data?.history ?? [];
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
        title="Authentication Required"
        description="Please sign in to view your usage statistics"
      />
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <ErrorAlert error={error} />
        <EmptyState
          icon={Package}
          title="Unable to Load Usage Data"
          description={error}
          action={{
            label: "Try Again",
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
          <CardTitle>Usage Statistics</CardTitle>
          <CardDescription>No subscription found</CardDescription>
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
              Calculations Used
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{usageStats.currentUsage}</div>
            {usageStats?.usageLimit !== null && (
              <p className="text-xs text-muted-foreground">
                of {usageStats.usageLimit} limit
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Usage Percentage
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
              Reset Date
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
                Next billing cycle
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
              You have reached your monthly calculation limit. Upgrade your plan
              to continue using the calculators.
            </AlertDescription>
          </Alert>
        )}

      {/* Recent Calculations */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Calculations</CardTitle>
              <CardDescription>Your last 10 calculations</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportUsage}
              disabled={!!exportError}
            >
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ErrorAlert error={exportError} />
          {history.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No Calculations Yet"
              description="Start using the calculators to see your history here"
              variant="minimal"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((calc) => (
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
          <CardTitle>Usage Tips</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>• Calculations reset at the beginning of each billing cycle</p>
          <p>• Upgrade to Pro or Enterprise for more calculations</p>
          <p>• Export your calculations to save them for later</p>
          <p>• Contact support if you need a temporary limit increase</p>
        </CardContent>
      </Card>
    </div>
  );
}
