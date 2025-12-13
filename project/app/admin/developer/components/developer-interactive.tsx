/**
 * Developer Interactive Component - Client Component
 *
 * Handles interactive parts of developer page: database tools, JSON editing, and table visualization.
 * Uses server actions for data fetching and mutations.
 */

"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import type { TableConfig } from "@/shared/utils/system/prisma-introspection";
import { fetchTableDataAction, createTableRecordAction } from "../actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import {
  Database,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";

interface DeveloperInteractiveProps {
  /**
   * Initial table configs loaded in Server Component.
   */
  initialTables: TableConfig[];
  /**
   * Initial expected params map loaded in Server Component.
   */
  initialExpectedParamsMap: Record<string, Record<string, string>>;
}

export function DeveloperInteractive({
  initialTables,
  initialExpectedParamsMap,
}: DeveloperInteractiveProps) {
  const t = useTranslations();
  const [tables] = useState<TableConfig[]>(initialTables);
  const [expectedParamsMap] = useState<Record<string, Record<string, string>>>(
    initialExpectedParamsMap
  );
  const [selectedTable, setSelectedTable] = useState<TableConfig | null>(null);
  const [jsonInput, setJsonInput] = useState<string>("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tableData, setTableData] = useState<Array<
    Record<string, unknown>
  > | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [pageSize] = useState<number>(50);
  const [includeDeleted, setIncludeDeleted] = useState<boolean>(true);

  // Fetch table data using server action
  const fetchTableData = useCallback(
    async (page: number = 1) => {
      if (!selectedTable) {
        setTableData(null);
        return;
      }
      setLoading(true);
      setError(null);

      try {
        const result = await fetchTableDataAction({
          tableName: selectedTable.name,
          page,
          limit: pageSize,
          includeDeleted,
        });

        if (!result.success) {
          throw new Error(result.error || t("admin_developer_error_unknown"));
        }

        if (result.data && result.pagination) {
          setTableData(result.data);
          setCurrentPage(result.pagination.currentPage);
          setTotalPages(result.pagination.totalPages);
          setTotalCount(result.pagination.totalCount);
        } else {
          setTableData(result.data || []);
          setCurrentPage(1);
          setTotalPages(1);
          setTotalCount(result.data?.length || 0);
        }
      } catch (err: unknown) {
        let message = t("admin_developer_error_unknown");
        if (err && typeof err === "object" && "message" in err) {
          message = (err as Error).message;
        }
        setError(`${t("admin_developer_error_fetch_table")}: ${message}`);
        setTableData([]);
      } finally {
        setLoading(false);
      }
    },
    [selectedTable, pageSize, includeDeleted, t]
  );

  useEffect(() => {
    if (selectedTable) {
      setCurrentPage(1);
      fetchTableData(1);
    } else {
      setTableData(null);
      setCurrentPage(1);
      setTotalPages(1);
      setTotalCount(0);
    }
  }, [selectedTable, includeDeleted, fetchTableData]);

  // Memoize pagination handlers
  const handlePreviousPage = useCallback(() => {
    if (currentPage > 1) {
      const newPage = currentPage - 1;
      setCurrentPage(newPage);
      fetchTableData(newPage);
    }
  }, [currentPage, fetchTableData]);

  const handleNextPage = useCallback(() => {
    if (currentPage < totalPages) {
      const newPage = currentPage + 1;
      setCurrentPage(newPage);
      fetchTableData(newPage);
    }
  }, [currentPage, totalPages, fetchTableData]);

  const handlePageJump = useCallback(
    (page: number) => {
      if (page >= 1 && page <= totalPages) {
        setCurrentPage(page);
        fetchTableData(page);
      }
    },
    [totalPages, fetchTableData]
  );

  // Memoize table selection handler
  const handleTableChange = useCallback(
    (value: string) => {
      const table = tables.find((t) => t.name === value) || null;
      setSelectedTable(table);
      setMessage(null);
      setError(null);
      setJsonInput("");
    },
    [tables]
  );

  // Submit handler using server action
  const handleSubmit = useCallback(async () => {
    setMessage(null);
    setError(null);
    if (!selectedTable) {
      setError("Please select a table.");
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonInput);
    } catch {
      setError(t("admin_developer_error_invalid_json"));
      return;
    }
    try {
      const result = await createTableRecordAction({
        tableName: selectedTable.name,
        data: parsed,
      });

      if (!result.success) {
        setError(result.error || "Failed to create record");
      } else {
        setMessage(
          t("admin_developer_success_added", { tableName: selectedTable.name })
        );
        setJsonInput("");
        // Refetch current page to show new record
        fetchTableData(currentPage);
      }
    } catch (e: unknown) {
      if (e instanceof Error) {
        setError("Error: " + e.message);
      } else {
        setError("Unknown error occurred");
      }
    }
  }, [selectedTable, jsonInput, fetchTableData, currentPage, t]);

  // Expected params display
  const expectedParams = useMemo(() => {
    if (!selectedTable) return null;
    return expectedParamsMap[selectedTable.name] || {};
  }, [selectedTable, expectedParamsMap]);

  // Memoize pagination buttons
  const paginationButtons = useMemo(() => {
    if (totalPages <= 1) return null;

    const buttons = [];
    const maxButtons = Math.min(5, totalPages);

    for (let i = 0; i < maxButtons; i++) {
      let pageNum;
      if (totalPages <= 5) {
        pageNum = i + 1;
      } else if (currentPage <= 3) {
        pageNum = i + 1;
      } else if (currentPage >= totalPages - 2) {
        pageNum = totalPages - 4 + i;
      } else {
        pageNum = currentPage - 2 + i;
      }

      buttons.push(
        <Button
          key={pageNum}
          variant={currentPage === pageNum ? "default" : "outline"}
          size="sm"
          onClick={() => handlePageJump(pageNum)}
          className="w-10"
        >
          {pageNum}
        </Button>
      );
    }

    return buttons;
  }, [totalPages, currentPage, handlePageJump]);

  return (
    <>
      {/* Table Selection */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle>Select Table</CardTitle>
          <CardDescription>
            Choose a database table to view and manage
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select
            value={selectedTable?.name || ""}
            onValueChange={handleTableChange}
          >
            <SelectTrigger className="w-full max-w-md">
              <SelectValue
                placeholder={t("admin_developer_select_table_placeholder")}
              />
            </SelectTrigger>
            <SelectContent>
              {tables.map((table) => (
                <SelectItem key={table.name} value={table.name}>
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4" />
                    {table.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedTable && (
            <div className="flex items-center gap-2 pt-2 border-t">
              <input
                type="checkbox"
                id="includeDeleted"
                checked={includeDeleted}
                onChange={(e) => setIncludeDeleted(e.target.checked)}
                className="rounded"
              />
              <Label
                htmlFor="includeDeleted"
                className="text-sm font-medium cursor-pointer"
              >
                {t("admin_developer_include_deleted_label")}
              </Label>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table Info & Add Form */}
      {selectedTable && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-primary" />
                {t("admin_developer_table_name", {
                  tableName: selectedTable.name,
                })}
              </CardTitle>
              <CardDescription>
                {t("admin_developer_table_key_fields", {
                  fields: selectedTable.keyFields.join(", "),
                })}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-semibold mb-2 block">
                  {t("admin_developer_expected_post_parameters")}
                </Label>
                <pre className="bg-muted p-4 rounded-lg overflow-auto text-xs font-mono border">
                  {JSON.stringify(expectedParams, null, 2)}
                </pre>
              </div>
              <div>
                <Label
                  htmlFor="json-input"
                  className="text-sm font-semibold mb-2 block"
                >
                  JSON Input:
                </Label>
                <Textarea
                  id="json-input"
                  className="font-mono text-sm min-h-[200px]"
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  placeholder={t("admin_developer_json_input_placeholder", {
                    tableName: selectedTable.name,
                  })}
                />
              </div>
              <Button onClick={handleSubmit} className="w-full">
                Add Element
              </Button>
            </CardContent>
          </Card>

          {/* Table Data */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle>Current {selectedTable.name} Elements</CardTitle>
              <CardDescription>
                {totalCount > 0 &&
                  `Showing ${(currentPage - 1) * pageSize + 1} to ${Math.min(currentPage * pageSize, totalCount)} of ${totalCount} entries`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : error ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : tableData && tableData.length > 0 ? (
                <div className="space-y-4">
                  <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm">
                      <thead className="bg-muted">
                        <tr>
                          {selectedTable.keyFields.map((field) => (
                            <th
                              key={field}
                              className="px-3 py-2 text-left font-semibold text-xs"
                            >
                              {field}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tableData.map((row, idx) => (
                          <tr
                            key={
                              typeof row.id === "string" ||
                              typeof row.id === "number"
                                ? row.id
                                : idx
                            }
                            className="border-t hover:bg-muted/50"
                          >
                            {selectedTable.keyFields.map((field) => (
                              <td key={field} className="px-3 py-2 text-xs">
                                {typeof row[field] === "object" &&
                                row[field] !== null
                                  ? JSON.stringify(row[field])
                                  : String(row[field] ?? "")}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t pt-4">
                      <div className="text-sm text-muted-foreground">
                        Page {currentPage} of {totalPages}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handlePreviousPage}
                          disabled={currentPage <= 1}
                        >
                          <ChevronLeft className="h-4 w-4" />
                          Previous
                        </Button>
                        <div className="flex gap-1">{paginationButtons}</div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleNextPage}
                          disabled={currentPage >= totalPages}
                        >
                          Next
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  No data found.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Messages */}
      {message && (
        <Alert className="border-green-500/50 bg-green-500/10">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700 font-medium">
            {message}
          </AlertDescription>
        </Alert>
      )}
      {error && !selectedTable && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </>
  );
}
