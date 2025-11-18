"use client";

import React, { useState, useEffect } from "react";
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { getTableConfigs, generateExpectedParams, type TableConfig } from '@/shared/utils/system/prisma-introspection';
import { debugLog } from '@/shared/utils/debug';

/**
 * Developer page for database table visualization and manipulation
 * @returns JSX.Element - The developer page component
 */
export default function DeveloperPage() {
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
  const [expectedParamsMap, setExpectedParamsMap] = useState<Record<string, object>>({});
  const [schemaLoading, setSchemaLoading] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [pageSize] = useState<number>(50);
  const [includeDeleted, setIncludeDeleted] = useState<boolean>(true);

  // Load table configurations on component mount
  useEffect(() => {
    async function loadSchema() {
      try {
        setSchemaLoading(true);
        const tableConfigs = await getTableConfigs();
        setTables(tableConfigs);

        // Generate expected parameters for each table
        const paramsMap: Record<string, object> = {};
        for (const table of tableConfigs) {
          paramsMap[table.name] = await generateExpectedParams(table.name);
        }
        setExpectedParamsMap(paramsMap);
      } catch (err) {
        debugLog.error(`Failed to load schema: ${err}`);
        setError('Failed to load database schema');
      } finally {
        setSchemaLoading(false);
      }
    }

    loadSchema();
  }, []);

  // Function to fetch table data with pagination
  const fetchTableData = async (page: number = 1) => {
    if (!selectedTable) {
      setTableData(null);
      return;
    }
    setLoading(true);
    setError(null);

    // Add default pagination parameters for endpoints that need them
    let fetchUrl = selectedTable.apiEndpoint;

    // Add pagination parameters for endpoints that typically need them
    if (selectedTable.apiEndpoint.includes('/api/users') ||
        selectedTable.apiEndpoint.includes('/api/admin/') ||
        selectedTable.apiEndpoint.includes('/api/customer/') ||
        selectedTable.apiEndpoint.includes('/api/public/')) {
      const separator = selectedTable.apiEndpoint.includes('?') ? '&' : '?';
      fetchUrl = `${selectedTable.apiEndpoint}${separator}page=${page}&limit=${pageSize}`;

      // Add includeDeleted parameter for all endpoints in developer mode
      if (includeDeleted) {
        fetchUrl += '&includeDeleted=true';
      }
      // Don't include search parameter for now (empty search)
    }

    console.log('Fetching from URL:', fetchUrl);
    try {
      const res = await authenticatedFetch(fetchUrl);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || res.statusText);
      }
      const data = await res.json();
      console.log('API Response data:', data);

      // Handle paginated response
      if (data.pagination) {
        console.log('Found pagination:', data.pagination);
        setCurrentPage(data.pagination.currentPage);
        setTotalPages(data.pagination.totalPages);
        setTotalCount(data.pagination.totalCount);
        // Extract the data array (users, appointments, etc.)
        const arr = Object.values(data).find(val => Array.isArray(val));
        setTableData(Array.isArray(arr) ? arr : []);
        console.log('Pagination state set:', {
          currentPage: data.pagination.currentPage,
          totalPages: data.pagination.totalPages,
          totalCount: data.pagination.totalCount
        });
      } else {
        // Handle non-paginated response
        console.log('No pagination found, treating as single page');
        const arr = Array.isArray(data)
          ? data
          : Object.values(data).find(Array.isArray);
        setTableData(Array.isArray(arr) ? arr : []);
        setCurrentPage(1);
        setTotalPages(1);
        setTotalCount(Array.isArray(arr) ? arr.length : 0);
        console.log('Non-paginated state set:', {
          currentPage: 1,
          totalPages: 1,
          totalCount: Array.isArray(arr) ? arr.length : 0
        });
      }
    } catch (err: unknown) {
      let message = "Unknown error";
      if (err && typeof err === "object" && "message" in err) {
        message = (err as Error).message;
      }
      debugLog.error('Failed to fetch table data', {
        service: 'admin-developer',
        operation: 'fetchTableData',
        table: selectedTable.name
      }, err);
      setError("Failed to fetch data: " + message);
      setTableData([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch table data when selectedTable or includeDeleted changes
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
  }, [selectedTable, includeDeleted]);

  // Pagination handlers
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

  /**
   * Handles form submission for adding new table data
   */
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
      debugLog.error('Invalid JSON input', {
        service: 'admin-developer',
        operation: 'handleSubmit',
        input: jsonInput
      }, parseError);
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
        // Refresh table data after successful POST
        setLoading(true);
        authenticatedFetch(selectedTable.apiEndpoint)
          .then(async (res) => {
            if (!res.ok) {
              const errorData = await res.json().catch(() => ({}));
              throw new Error(errorData.message || res.statusText);
            }
            return res.json();
          })
          .then((data) => {
            // Extract first array value from response object (e.g., { user: [...] }, { appointments: [...] })
            const arr = Array.isArray(data)
              ? data
              : Object.values(data).find(Array.isArray);
            setTableData(Array.isArray(arr) ? arr : []);
          })
          .catch((err: unknown) => {
            let message = "Unknown error";
            if (err && typeof err === "object" && "message" in err) {
              message = (err as Error).message;
            }
            setError("Failed to fetch data: " + message);
            setTableData([]);
          })
          .finally(() => setLoading(false));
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
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Developer Section</h1>
      <p className="mb-4">Visualize tables and add elements with JSON.</p>

      {schemaLoading ? (
        <div className="mb-4">
          <div className="text-gray-600">Loading database schema...</div>
        </div>
      ) : (
        <div className="mb-4">
          <label htmlFor="table-select" className="block font-semibold mb-1">
            Select Table:
          </label>
          <select
            id="table-select"
            className="border rounded p-2 w-full max-w-xs"
            onChange={(e) => {
              const table = tables.find((t) => t.name === e.target.value) || null;
              setSelectedTable(table);
              setMessage(null);
              setError(null);
              setJsonInput("");
            }}
            value={selectedTable ? selectedTable.name : ""}
          >
            <option value="" disabled>
              -- Select a table --
            </option>
            {tables.map((table) => (
              <option key={table.name} value={table.name}>
                {table.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Show deleted records toggle for all tables */}
      {selectedTable && (
        <div className="mb-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={includeDeleted}
              onChange={(e) => setIncludeDeleted(e.target.checked)}
              className="rounded"
            />
            <span className="text-sm font-medium">Include deleted records (developer mode)</span>
          </label>
        </div>
      )}

      {selectedTable && (
        <div className="mb-4">
          <h2 className="font-semibold mb-2">Table: {selectedTable.name}</h2>
          <p className="mb-2">
            Key Fields: {selectedTable.keyFields.join(", ")}
          </p>
          <div className="mb-2">
            <label className="block font-semibold mb-1">
              Expected POST Parameters:
            </label>
            <pre className="bg-gray-100 p-2 rounded max-w-lg overflow-auto text-sm">
              {JSON.stringify(expectedParamsMap[selectedTable.name], null, 2)}
            </pre>
          </div>
          <label htmlFor="json-input" className="block font-semibold mb-1">
            JSON Input:
          </label>
          <textarea
            id="json-input"
            className="border rounded p-2 w-full max-w-lg h-48 font-mono"
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder={`Enter JSON to add a new ${selectedTable.name} element`}
          />
          <button
            onClick={handleSubmit}
            className="mt-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Add Element
          </button>
        </div>
      )}

      {selectedTable && (
        <div className="mb-4">
          <h3 className="font-semibold mb-2">
            Current {selectedTable.name} Elements
          </h3>
          {loading ? (
            <div className="text-gray-600">Loading...</div>
          ) : error ? (
            <div className="text-red-600 font-semibold">{error}</div>
          ) : tableData && tableData.length > 0 ? (
            <div className="overflow-auto max-w-full">
              <table className="min-w-max border border-gray-300 rounded">
                <thead>
                  <tr>
                    {selectedTable.keyFields.map((field) => (
                      <th
                        key={field}
                        className="px-2 py-1 border-b border-gray-200 bg-gray-100 text-xs font-bold"
                      >
                        {field}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableData.map((row, idx) => (
                    <tr key={typeof row.id === "string" || typeof row.id === "number" ? row.id : idx} className="hover:bg-gray-50">
                      {selectedTable.keyFields.map((field) => (
                        <td
                          key={field}
                          className="px-2 py-1 border-b border-gray-100 text-xs"
                        >
                          {typeof row[field] === "object" && row[field] !== null
                            ? JSON.stringify(row[field])
                            : String(row[field] ?? "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-gray-600">No data found.</div>
          )}

          {/* Pagination Controls */}
          {selectedTable && totalCount > 0 && (
            <div className="mt-4 flex items-center justify-between border-t pt-4">
              <div className="text-sm text-gray-600">
                Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalCount)} of {totalCount} entries
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePreviousPage}
                  disabled={currentPage <= 1}
                  className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>

                {/* Page numbers */}
                {totalPages > 1 && (
                <div className="flex space-x-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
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
                      <button
                        key={pageNum}
                        onClick={() => handlePageJump(pageNum)}
                        className={`px-3 py-1 text-sm border rounded ${
                          currentPage === pageNum
                            ? 'bg-blue-500 text-white border-blue-500'
                            : 'hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                )}

                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= totalPages}
                  className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {message && <p className="text-green-600 font-semibold">{message}</p>}
      {!selectedTable && error && (
        <p className="text-red-600 font-semibold">{error}</p>
      )}
    </div>
  );
}
