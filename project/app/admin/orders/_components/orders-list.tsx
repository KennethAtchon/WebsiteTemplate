"use client";

import { useState, useEffect, useCallback } from "react";
import { MoreHorizontal, Package, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { debugLog } from '@/shared/utils/debug';
import { formatDateWithTimezone } from '@/shared/utils/helpers/date';
import { OrderWithDetails } from "@/shared/types";

import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table';
import { Dialog, DialogContent } from '@/shared/components/ui/dialog';

import { OrderForm } from "./order-form";
import { OrderProductsButton } from "./helper/order-products-button";
import { OrderProductsModal } from "./helper/order-products-modal";

// Constants
const COMPONENT_NAME = "OrdersList";
const API_ENDPOINT = "/api/admin/orders";
const DEFAULT_AVATAR_IMAGE = "/green.png";
const MAX_INITIALS_LENGTH = 2;
const TABLE_COLUMN_COUNT = 6;

const ORDER_STATUS = {
  PAID: "paid",
  PENDING: "pending",
  CANCELLED: "cancelled",
} as const;

type OrderStatus = typeof ORDER_STATUS[keyof typeof ORDER_STATUS];

// Extend centralized types with component-specific fields
interface OrderAppointment {
  id: string;
  appointmentTime?: string;
  status?: string;
}

// Extended order type for orders list with component-specific fields
export interface Order extends Omit<OrderWithDetails, 'totalAmount'> {
  userId: string;
  products?: OrderProduct[];
  totalAmount: string | number; // API returns various formats
  appointments?: OrderAppointment[];
}

interface OrderProduct {
  name: string;
  quantity: number;
  price: number;
}

interface OrdersListProps {
  limit?: number;
  searchQuery?: string;
  statusFilter?: string;
  refreshKey?: number;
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

interface OrdersApiResponse {
  orders: Order[];
  pagination: PaginationMetadata;
}

/**
 * Generate customer initials from name
 */
function getCustomerInitials(name: string): string {
  if (!name || typeof name !== 'string') {
    return '??';
  }

  return name
    .split(' ')
    .map(namePart => namePart.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, MAX_INITIALS_LENGTH);
}

/**
 * Status badge component for displaying order status
 */
function StatusBadge({ status }: { status: OrderStatus | string }) {
  const normalizedStatus = status.toLowerCase() as OrderStatus;

  switch (normalizedStatus) {
    case ORDER_STATUS.PAID:
      return (
        <Badge className="bg-emerald-500 hover:bg-emerald-600">
          Paid
        </Badge>
      );
    case ORDER_STATUS.PENDING:
      return (
        <Badge variant="outline" className="text-amber-600 border-amber-600">
          Pending
        </Badge>
      );
    case ORDER_STATUS.CANCELLED:
      return (
        <Badge variant="destructive">
          Cancelled
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary">
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Badge>
      );
  }
}

/**
 * Orders list component that displays order data in a table format
 * with search, filtering, and management capabilities
 */
export function OrdersList({
  limit,
  searchQuery,
  statusFilter,
  refreshKey,
}: OrdersListProps) {
  // Order data and edit state
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<PaginationMetadata | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [editOrder, setEditOrder] = useState<Order | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  // Product viewing modal state
  const [viewProductsOrder, setViewProductsOrder] = useState<Order | null>(null);
  const [viewProductsOpen, setViewProductsOpen] = useState(false);

  const { authenticatedFetchJson } = useAuthenticatedFetch();

  /**
   * Fetch orders from API with pagination
   */
  const fetchOrders = useCallback(async (page: number = currentPage): Promise<void> => {
    try {
      debugLog.info("Fetching orders", { component: COMPONENT_NAME }, { page });

      const pageSize = limit || 20;
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pageSize.toString()
      });

      // Add search and status filters if provided
      if (searchQuery && searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }
      if (statusFilter && statusFilter.trim()) {
        params.append('status', statusFilter.trim());
      }

      const url = `${API_ENDPOINT}?${params.toString()}`;
      const data = await authenticatedFetchJson<OrdersApiResponse>(url);

      const fetchedOrders: Order[] = data.orders || [];
      const paginationData = data.pagination;

      debugLog.info("Orders fetched successfully",
        { component: COMPONENT_NAME },
        { count: fetchedOrders.length, pagination: paginationData }
      );

      setOrders(fetchedOrders);
      setPagination(paginationData);
      setCurrentPage(page);
    } catch (error) {
      debugLog.error("Failed to fetch orders", { component: COMPONENT_NAME }, error);
      setOrders([]);
      setPagination(null);
    }
  }, [authenticatedFetchJson, currentPage, limit, searchQuery, statusFilter]);

  useEffect(() => {
    const DEBOUNCE_DELAY = 1000; // 1 second debounce
    const handler = setTimeout(() => {
      fetchOrders(1); // Reset to first page when search/filter changes
    }, DEBOUNCE_DELAY);

    return () => clearTimeout(handler);
  }, [searchQuery, statusFilter, refreshKey, limit]);

  // Separate effect for initial load
  useEffect(() => {
    fetchOrders(1);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Since we now handle filtering and pagination server-side,
  // we display orders as-is from the API response
  const displayOrders = orders;

  /**
   * Handle viewing order products
   */
  const handleViewProducts = (order: Order): void => {
    setViewProductsOrder(order);
    setViewProductsOpen(true);
  };

  /**
   * Handle editing an order
   */
  const handleEditOrder = (order: Order): void => {
    debugLog.info("Opening order edit modal",
      { component: COMPONENT_NAME },
      { orderId: order.id }
    );
    setEditOrder(order);
    setEditOpen(true);
  };

  /**
   * Handle view products modal state change
   */
  const handleViewProductsModalChange = (open: boolean): void => {
    setViewProductsOpen(open);
    if (!open) {
      setViewProductsOrder(null);
    }
  };

  /**
   * Handle edit modal state change
   */
  const handleEditModalChange = (open: boolean): void => {
    setEditOpen(open);
    if (!open) {
      setEditOrder(null);
    }
  };

  /**
   * Handle edit modal close
   */
  const handleEditModalClose = (): void => {
    setEditOpen(false);
    setEditOrder(null);
  };

  /**
   * Handle page navigation
   */
  const handlePageChange = (page: number): void => {
    fetchOrders(page);
  };

  return (
    <>
      <Card key={refreshKey}>
        <CardHeader className="px-6">
          <CardTitle>Orders</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">Order ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Appointment</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayOrders.length > 0 ? (
                displayOrders.map((order) => (
                  <TableRow key={order.id} className={(order as any).isDeleted ? "opacity-50" : ""}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {order.id}
                        {(order as any).isDeleted && (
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
                            src={order.customer.avatar || DEFAULT_AVATAR_IMAGE}
                            alt={order.customer.name}
                          />
                          <AvatarFallback>
                            {getCustomerInitials(order.customer.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="grid gap-0.5">
                          <div className="font-medium">
                            {order.customer.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {order.customer.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{formatDateWithTimezone(order.createdAt instanceof Date ? order.createdAt.toISOString() : order.createdAt)}</TableCell>
                    <TableCell>
                      <OrderProductsButton
                        onClick={() => handleViewProducts(order)}
                      />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={order.status || ORDER_STATUS.PENDING} />
                    </TableCell>
                    <TableCell>
                      {(order.appointments || []).length > 0 ? (
                        <div className="flex flex-col gap-0.5">
                          {(order.appointments || []).map((appointment) => (
                            <Link
                              key={appointment.id}
                              href={`/admin/appointments`}
                              className="text-teal-600 hover:underline text-xs"
                            >
                              {appointment.appointmentTime
                                ? formatDateWithTimezone(appointment.appointmentTime)
                                : appointment.id}
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          N/A
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {order.totalAmount}
                    </TableCell>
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
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => handleEditOrder(order)}
                          >
                            Edit order
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={TABLE_COLUMN_COUNT} className="h-24 text-center">
                    <div className="flex flex-col items-center justify-center gap-1 text-muted-foreground">
                      <Package className="h-6 w-6" />
                      <span>No orders found</span>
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
              Showing {pagination.from} to {pagination.to} of {pagination.total} orders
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
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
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
                })}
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
      <OrderProductsModal
        open={viewProductsOpen}
        onOpenChange={handleViewProductsModalChange}
        order={viewProductsOrder}
      />
      <Dialog
        open={editOpen}
        onOpenChange={handleEditModalChange}
      >
        <DialogContent className="max-w-lg w-full">
          {editOrder && (
            <OrderForm
              order={editOrder}
              onSubmit={fetchOrders}
              onClose={handleEditModalClose}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
