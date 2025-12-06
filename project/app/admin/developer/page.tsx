/**
 * Developer Page - Modern SaaS Design
 *
 * Developer tools for database table visualization and manipulation.
 * Optimized: Server component with client component for interactivity.
 */

import { Metadata } from "next";
import { Code } from "lucide-react";
import { DeveloperInteractive } from "./developer-interactive";

export const metadata: Metadata = {
  title: "Developer Tools - Admin Dashboard | CalcPro",
  description: "Visualize database tables and add elements with JSON",
};

export default function DeveloperPage() {
  return (
    <div className="space-y-6">
      {/* Header - Server Component */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Code className="h-6 w-6 text-primary" />
          </div>
          Developer Tools
        </h1>
        <p className="text-muted-foreground text-lg">
          Visualize database tables and add elements with JSON
        </p>
      </div>

      {/* Interactive Tools - Client Component */}
      <DeveloperInteractive />
    </div>
  );
}
  const { authenticatedFetch } = useAuthenticatedFetch();
  const [tables, setTables] = useState<TableConfig[]>([]);
  const [selectedTable, setSelectedTable] = useState<TableConfig | null>(null);
  const [jsonInput, setJsonInput] = useState<string>("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tableData, setTableData] = useState<Array<
    Record<string, unknown>
  > | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [expectedParamsMap, setExpectedParamsMap] = useState<
    Record<string, object>
  >({});
  const [schemaLoading, setSchemaLoading] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [pageSize] = useState<number>(50);
  const [includeDeleted, setIncludeDeleted] = useState<boolean>(true);

  useEffect(() => {
    async function loadSchema() {
      try {
        setSchemaLoading(true);
        const tableConfigs = await getTableConfigs();
        setTables(tableConfigs);

        const paramsMap: Record<string, object> = {};
        for (const table of tableConfigs) {
          paramsMap[table.name] = await generateExpectedParams(table.name);
        }
        setExpectedParamsMap(paramsMap);
      } catch (err) {
        debugLog.error(`Failed to load schema: ${err}`);
        setError("Failed to load database schema");
      } finally {
        setSchemaLoading(false);
      }
    }

    loadSchema();
  }, []);

  const fetchTableData = useCallback(
    async (page: number = 1) => {
      if (!selectedTable) {
        setTableData(null);
        return;
      }
      setLoading(true);
      setError(null);

      let fetchUrl = selectedTable.apiEndpoint;

      if (
        selectedTable.apiEndpoint.includes("/api/users") ||
        selectedTable.apiEndpoint.includes("/api/admin/") ||
        selectedTable.apiEndpoint.includes("/api/customer/") ||
        selectedTable.apiEndpoint.includes("/api/public/")
      ) {
        const separator = selectedTable.apiEndpoint.includes("?") ? "&" : "?";
        fetchUrl = `${selectedTable.apiEndpoint}${separator}page=${page}&limit=${pageSize}`;

        if (includeDeleted) {
          fetchUrl += "&includeDeleted=true";
        }
      }

      try {
        const res = await authenticatedFetch(fetchUrl);
        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}));
          throw new Error(errorData.message || res.statusText);
        }
        const data = await res.json();

        if (data.pagination) {
          setCurrentPage(data.pagination.currentPage);
          setTotalPages(data.pagination.totalPages);
          setTotalCount(data.pagination.totalCount);
          const arr = Object.values(data).find((val) => Array.isArray(val));
          setTableData(Array.isArray(arr) ? arr : []);
        } else {
          const arr = Array.isArray(data)
            ? data
            : Object.values(data).find(Array.isArray);
          setTableData(Array.isArray(arr) ? arr : []);
          setCurrentPage(1);
          setTotalPages(1);
          setTotalCount(Array.isArray(arr) ? arr.length : 0);
        }
      } catch (err: unknown) {
        let message = "Unknown error";
        if (err && typeof err === "object" && "message" in err) {
          message = (err as Error).message;
        }
        debugLog.error(
          "Failed to fetch table data",
          {
            service: "admin-developer",
            operation: "fetchTableData",
            table: selectedTable.name,
          },
          err
        );
        setError("Failed to fetch data: " + message);
        setTableData([]);
      } finally {
        setLoading(false);
      }
    },
    [selectedTable, pageSize, includeDeleted, authenticatedFetch]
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

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      const newPage = currentPage - 1;
      setCurrentPage(newPage);
      fetchTableData(newPage);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      const newPage = currentPage + 1;
      setCurrentPage(newPage);
      fetchTableData(newPage);
    }
  };

  const handlePageJump = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      fetchTableData(page);
    }
  };

  async function handleSubmit() {
    setMessage(null);
    setError(null);
    if (!selectedTable) {
      setError("Please select a table.");
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonInput);
    } catch (parseError) {
      debugLog.error(
        "Invalid JSON input",
        {
          service: "admin-developer",
          operation: "handleSubmit",
          input: jsonInput,
        },
        parseError
      );
      setError("Invalid JSON input.");
      return;
    }
    try {
      const response = await authenticatedFetch(selectedTable.apiEndpoint, {
        method: "POST",
        body: JSON.stringify(parsed),
      });
      if (!response.ok) {
        const errorData = await response.json();
        setError("API error: " + (errorData.message || response.statusText));
      } else {
        setMessage("Successfully added element to " + selectedTable.name);
        setJsonInput("");
        fetchTableData(currentPage);
      }
    } catch (e: unknown) {
      if (e instanceof Error) {
        setError("Network error: " + e.message);
      } else {
        setError("Network error: Unknown error");
      }
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Code className="h-6 w-6 text-primary" />
          </div>
          Developer Tools
        </h1>
        <p className="text-muted-foreground text-lg">
          Visualize database tables and add elements with JSON
        </p>
      </div>

      {/* Table Selection */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle>Select Table</CardTitle>
          <CardDescription>
            Choose a database table to view and manage
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {schemaLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading database schema...
            </div>
          ) : (
            <Select
              value={selectedTable?.name || ""}
              onValueChange={(value) => {
                const table = tables.find((t) => t.name === value) || null;
                setSelectedTable(table);
                setMessage(null);
                setError(null);
                setJsonInput("");
              }}
            >
              <SelectTrigger className="w-full max-w-md">
                <SelectValue placeholder="-- Select a table --" />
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
          )}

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
                Include deleted records (developer mode)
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
                Table: {selectedTable.name}
              </CardTitle>
              <CardDescription>
                Key Fields: {selectedTable.keyFields.join(", ")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-semibold mb-2 block">
                  Expected POST Parameters:
                </Label>
                <pre className="bg-muted p-4 rounded-lg overflow-auto text-xs font-mono border">
                  {JSON.stringify(
                    expectedParamsMap[selectedTable.name],
                    null,
                    2
                  )}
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
                  placeholder={`Enter JSON to add a new ${selectedTable.name} element`}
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
                        <div className="flex gap-1">
                          {Array.from(
                            { length: Math.min(5, totalPages) },
                            (_, i) => {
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
                              return (
                                <Button
                                  key={pageNum}
                                  variant={
                                    currentPage === pageNum
                                      ? "default"
                                      : "outline"
                                  }
                                  size="sm"
                                  onClick={() => handlePageJump(pageNum)}
                                  className="w-10"
                                >
                                  {pageNum}
                                </Button>
                              );
                            }
                          )}
                        </div>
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
    </div>
  );
}
