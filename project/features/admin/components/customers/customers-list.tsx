"use client";

import React, { useEffect, useState, useCallback } from "react";
import { MoreHorizontal, Users, ChevronLeft, ChevronRight } from "lucide-react";

import { useAuthenticatedFetch } from "@/features/auth/hooks/use-authenticated-fetch";
import { debugLog } from "@/shared/utils/debug";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/shared/components/ui/avatar";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";

import { EditCustomerModal } from "./edit-customer-modal";

// Constants
const COMPONENT_NAME = "CustomersList";
const DEFAULT_AVATAR_IMAGE = "/green.png";
const STATUS_ACTIVE = "active";
const STATUS_INACTIVE = "inactive";
const MAX_INITIALS_LENGTH = 2;
const TABLE_COLUMN_COUNT = 7;
const LOADING_COLUMN_COUNT = 5;
const ERROR_COLUMN_COUNT = 8;

type CustomerStatus = "active" | "inactive" | string;

interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: string;
  status?: CustomerStatus;
}

type CustomerFormData = Omit<Customer, "id" | "role">;

interface CustomersListProps {
  limit?: number;
  search?: string;
}

interface PaginationMetadata {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
  hasPrevious: boolean;
  showing: number;
  from: number;
  to: number;
}

interface ApiResponse {
  users: Customer[];
  pagination: PaginationMetadata;
}

/**
 * Generate customer initials from name
 */
function getCustomerInitials(name: string): string {
  if (!name || typeof name !== "string") {
    return "??";
  }

  return name
    .split(" ")
    .map((namePart) => namePart.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, MAX_INITIALS_LENGTH);
}

/**
 * Status badge component for displaying customer status
 */
function StatusBadge({ status }: { status: CustomerStatus }) {
  const normalizedStatus = status.toLowerCase();

  if (normalizedStatus === STATUS_ACTIVE) {
    return (
      <Badge className="bg-emerald-500 hover:bg-emerald-600">Active</Badge>
    );
  }

  if (normalizedStatus === STATUS_INACTIVE) {
    return (
      <Badge variant="outline" className="text-slate-600 border-slate-600">
        Inactive
      </Badge>
    );
  }

  return (
    <Badge variant="secondary">
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
}

/**
 * Customers list component that displays customer data in a table format
 * with search and filtering capabilities
 */
export function CustomersList({ limit, search }: CustomersListProps) {
  // Customer data state
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationMetadata | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [editForm, setEditForm] = useState<CustomerFormData>({
    name: "",
    email: "",
    phone: "",
    address: "",
    status: "",
  });

  const { authenticatedFetchJson } = useAuthenticatedFetch();

  /**
   * Fetch customers from API with pagination
   */
  const fetchCustomers = useCallback(
    async (page: number = currentPage): Promise<void> => {
      setLoading(true);
      setError(null);

      try {
        debugLog.info(
          "Fetching customers",
          { component: COMPONENT_NAME },
          { page }
        );

        const pageSize = limit || 20;
        const params = new URLSearchParams({
          page: page.toString(),
          limit: pageSize.toString(),
        });

        // Add search filter if provided
        if (search && search.trim()) {
          params.append("search", search.trim());
        }

        const url = `/api/users?${params.toString()}`;
        const data = await authenticatedFetchJson<ApiResponse>(url);

        debugLog.info(
          "Customers fetched successfully",
          { component: COMPONENT_NAME },
          { count: data.users?.length || 0, pagination: data.pagination }
        );

        setCustomers(data.users || []);
        setPagination(data.pagination);
        setCurrentPage(page);
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Unknown error occurred while fetching customers";

        debugLog.error(
          "Failed to fetch customers",
          { component: COMPONENT_NAME },
          err
        );

        setError(errorMessage);
        setCustomers([]);
        setPagination(null);
      } finally {
        setLoading(false);
      }
    },
    [authenticatedFetchJson, currentPage, limit, search]
  );

  useEffect(() => {
    const DEBOUNCE_DELAY = 1000; // 1 second debounce
    const handler = setTimeout(() => {
      fetchCustomers(1); // Reset to first page when search changes
    }, DEBOUNCE_DELAY);

    return () => clearTimeout(handler);
  }, [search, limit]);

  // Separate effect for initial load
  useEffect(() => {
    fetchCustomers(1);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Since we now handle filtering and pagination server-side,
  // we display customers as-is from the API response
  const displayCustomers = customers;

  /**
   * Handle page navigation
   */
  const handlePageChange = (page: number): void => {
    fetchCustomers(page);
  };

  /**
   * Open edit modal and populate form with customer data
   */
  const handleEditCustomer = (customer: Customer): void => {
    debugLog.info(
      "Opening customer edit modal",
      { component: COMPONENT_NAME },
      { customerId: customer.id }
    );

    setEditCustomer(customer);
    setEditForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone || "",
      address: customer.address || "",
      status: customer.status || STATUS_ACTIVE,
    });
    setEditOpen(true);
  };

  /**
   * Handle form input changes
   */
  const handleFormChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ): void => {
    const { name, value } = event.target;
    setEditForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  /**
   * Save customer changes via API and update local state
   */
  const handleSaveCustomer = async (): Promise<void> => {
    if (!editCustomer) {
      debugLog.warn("Save attempted without selected customer", {
        component: COMPONENT_NAME,
      });
      return;
    }

    try {
      debugLog.info(
        "Saving customer changes",
        { component: COMPONENT_NAME },
        { customerId: editCustomer.id }
      );

      await authenticatedFetchJson("/api/users", {
        method: "PATCH",
        body: JSON.stringify({
          id: editCustomer.id,
          phone: editForm.phone,
          address: editForm.address,
        }),
      });

      // Update local state with new data
      setCustomers((previousCustomers) =>
        previousCustomers.map((customer) =>
          customer.id === editCustomer.id
            ? { ...customer, ...editForm }
            : customer
        )
      );

      setEditOpen(false);

      debugLog.info(
        "Customer updated successfully",
        { component: COMPONENT_NAME },
        { customerId: editCustomer.id }
      );
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "An error occurred while updating the customer";

      debugLog.error(
        "Failed to update customer",
        { component: COMPONENT_NAME },
        err
      );

      alert(errorMessage);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="px-6">
          <CardTitle>Customers</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={LOADING_COLUMN_COUNT}
                    className="h-24 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-1 text-muted-foreground">
                      <Users className="h-6 w-6" />
                      <span>Loading customers...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={ERROR_COLUMN_COUNT}
                    className="h-24 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-1 text-destructive">
                      <Users className="h-6 w-6" />
                      <span>{error}</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : displayCustomers.length > 0 ? (
                displayCustomers.map((customer) => (
                  <TableRow
                    key={customer.id}
                    className={(customer as any).isDeleted ? "opacity-50" : ""}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {customer.id}
                        {(customer as any).isDeleted && (
                          <Badge variant="destructive" className="text-xs">
                            DELETED
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage
                            src={DEFAULT_AVATAR_IMAGE}
                            alt={customer.name}
                          />
                          <AvatarFallback>
                            {getCustomerInitials(customer.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="grid gap-0.5">
                          <div className="font-medium">{customer.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {customer.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{customer.phone || "-"}</TableCell>
                    <TableCell>
                      <StatusBadge status={customer.status || STATUS_ACTIVE} />
                    </TableCell>
                    <TableCell>{customer.address || "-"}</TableCell>
                    <TableCell>{customer.role}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel className="font-bold ">
                            Actions
                          </DropdownMenuLabel>
                          {/* <DropdownMenuItem className="text-muted-foreground">
                            View profile
                          </DropdownMenuItem> */}
                          <DropdownMenuItem
                            onClick={() => handleEditCustomer(customer)}
                          >
                            Edit customer
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem>View appointments</DropdownMenuItem>
                          <DropdownMenuItem>View orders</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={TABLE_COLUMN_COUNT}
                    className="h-24 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-1 text-muted-foreground">
                      <Users className="h-6 w-6" />
                      <span>No customers found</span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <div className="text-sm text-muted-foreground">
              Showing {pagination.from} to {pagination.to} of {pagination.total}{" "}
              customers
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={!pagination.hasPrevious}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <div className="flex items-center space-x-1">
                {Array.from(
                  { length: Math.min(5, pagination.totalPages) },
                  (_, i) => {
                    const startPage = Math.max(1, currentPage - 2);
                    const page = startPage + i;
                    if (page <= pagination.totalPages) {
                      return (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          onClick={() => handlePageChange(page)}
                          className="w-8 h-8 p-0"
                        >
                          {page}
                        </Button>
                      );
                    }
                    return null;
                  }
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={!pagination.hasMore}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Edit Customer Modal */}
      <EditCustomerModal
        open={editOpen}
        onOpenChange={setEditOpen}
        form={editForm}
        onFormChange={handleFormChange}
        onSave={handleSaveCustomer}
      />
    </>
  );
}
