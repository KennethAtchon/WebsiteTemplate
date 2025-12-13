"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  Package,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { formatDateWithTimezone } from "@/shared/utils/helpers/date";
import { debugLog } from "@/shared/utils/debug";
import type { PaginatedOrders } from "@/shared/services/db/services/order-service";
import { EmptyState } from "@/shared/components/custom-ui/empty-state";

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
import { Dialog, DialogContent } from "@/shared/components/ui/dialog";

import { OrderForm } from "./order-form";
import { OrderProductsModal } from "./helper/order-products-modal";
// Local Order type (not importing from Prisma to avoid server-only imports in client component)
export interface Order {
  id: string;
  userId: string;
  totalAmount: string | number; // Can be Decimal from Prisma or string from API
  status: string | null;
  stripeSessionId: string | null;
  skipPayment: boolean;
  orderType: string;
  isDeleted: boolean;
  deletedAt: Date | null;
  deletedBy: string | null;
  createdAt: Date;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "completed"
  | "cancelled"
  | "paid";

// Transformed order type with customer info added by component
export interface OrderWithCustomer extends Omit<Order, "totalAmount"> {
  customer: {
    id: string;
    name: string;
    email: string;
    avatar: string;
    initials: string;
  };
  totalAmount: string; // Converted to string for display
}

// Constants
const COMPONENT_NAME = "OrdersList";
const DEFAULT_AVATAR_IMAGE = "/green.png";
const MAX_INITIALS_LENGTH = 2;
const TABLE_COLUMN_COUNT = 6;

const ORDER_STATUS = {
  PAID: "paid",
  PENDING: "pending",
  CANCELLED: "cancelled",
} as const;

interface OrdersListProps {
  limit?: number;
  searchQuery?: string;
  statusFilter?: string;
  refreshKey?: number;
  initialOrders?: PaginatedOrders;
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
 * Status badge component for displaying order status
 */
function StatusBadge({ status }: { status: OrderStatus | string }) {
  const normalizedStatus = status.toLowerCase() as OrderStatus;

  switch (normalizedStatus) {
    case ORDER_STATUS.PAID:
      return (
        <Badge className="bg-emerald-500 hover:bg-emerald-600">Paid</Badge>
      );
    case ORDER_STATUS.PENDING:
      return (
        <Badge variant="outline" className="text-amber-600 border-amber-600">
          Pending
        </Badge>
      );
    case ORDER_STATUS.CANCELLED:
      return <Badge variant="destructive">Cancelled</Badge>;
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
  limit = 20,
  searchQuery,
  statusFilter,
  refreshKey,
  initialOrders,
}: OrdersListProps) {
  const t = useTranslations();
  const router = useRouter();

  // Edit state
  const [editOrder, setEditOrder] = useState<OrderWithCustomer | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  // Product viewing modal state
  const [viewProductsOrder, setViewProductsOrder] =
    useState<OrderWithCustomer | null>(null);
  const [viewProductsOpen, setViewProductsOpen] = useState(false);

  // Use initial data from Server Component, refresh when filters change
  const [currentPage, setCurrentPage] = useState(1);
  // Use the latest initialOrders directly instead of state
  const ordersData = initialOrders || null;

  // Update URL params and refresh when filters change
  useEffect(() => {
    const updateUrlAndRefresh = () => {
      const params = new URLSearchParams(window.location.search);

      // Update params
      params.set("page", currentPage.toString());
      params.set("limit", limit.toString());

      if (searchQuery?.trim()) {
        params.set("search", searchQuery.trim());
      } else {
        params.delete("search");
      }

      if (statusFilter?.trim()) {
        params.set("status", statusFilter.trim());
      } else {
        params.delete("status");
      }

      // Update URL without navigation (shallow routing)
      const newUrl = `${window.location.pathname}?${params.toString()}`;
      window.history.pushState({}, "", newUrl);

      // Refresh the Server Component to get new data with updated params
      router.refresh();
    };

    const DEBOUNCE_DELAY = 1000;
    const handler = setTimeout(() => {
      updateUrlAndRefresh();
    }, DEBOUNCE_DELAY);

    return () => clearTimeout(handler);
  }, [searchQuery, statusFilter, refreshKey, currentPage, limit, router]);

  const pagination = ordersData
    ? {
        page: ordersData.page,
        limit: ordersData.limit,
        total: ordersData.total,
        totalPages: ordersData.totalPages,
        hasMore: ordersData.hasMore || false,
      }
    : null;

  // Transform orders to match component's expected format (user -> customer)
  const displayOrders = useMemo((): OrderWithCustomer[] => {
    if (!ordersData?.orders) return [];

    return ordersData.orders.map((order) => {
      const orderWithUser = order as typeof order & {
        user?: { id: string; name: string; email: string };
      };
      const user = orderWithUser.user;
      const customerName = user?.name || "Unknown";
      const customerEmail = user?.email || "";

      return {
        ...order,
        customer: {
          id: user?.id || "",
          name: customerName,
          email: customerEmail,
          avatar: DEFAULT_AVATAR_IMAGE,
          initials: getCustomerInitials(customerName),
        },
        totalAmount:
          typeof order.totalAmount === "object" &&
          "toString" in order.totalAmount
            ? order.totalAmount.toString()
            : String(order.totalAmount || 0),
      } as OrderWithCustomer;
    });
  }, [ordersData]);

  /**
   * Handle viewing order products
   */
  const _handleViewProducts = (order: OrderWithCustomer): void => {
    setViewProductsOrder(order);
    setViewProductsOpen(true);
  };

  /**
   * Handle editing an order
   */
  const handleEditOrder = (order: OrderWithCustomer): void => {
    debugLog.info(
      "Opening order edit modal",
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
    setCurrentPage(page);
    router.refresh();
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
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!ordersData && displayOrders.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={TABLE_COLUMN_COUNT}
                    className="h-24 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-1 text-muted-foreground">
                      <Package className="h-6 w-6 animate-pulse" />
                      <span>Loading orders...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : displayOrders.length > 0 ? (
                displayOrders.map((order) => (
                  <TableRow
                    key={order.id}
                    className={(order as any).isDeleted ? "opacity-50" : ""}
                  >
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
                    <TableCell>
                      {formatDateWithTimezone(
                        order.createdAt instanceof Date
                          ? order.createdAt.toISOString()
                          : order.createdAt
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {(order as any).orderType || "one_time"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={order.status || ORDER_STATUS.PENDING}
                      />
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
                  <TableCell
                    colSpan={TABLE_COLUMN_COUNT}
                    className="h-24 text-center"
                  >
                    <EmptyState
                      icon={Package}
                      title={t("admin_orders_empty_title")}
                      description={
                        searchQuery || statusFilter
                          ? t("admin_orders_empty_description")
                          : t("common_no_orders_yet")
                      }
                      variant="minimal"
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <div className="text-sm text-muted-foreground">
              Showing page {pagination.page} of {pagination.totalPages} (
              {pagination.total} total orders)
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <div className="flex items-center space-x-1">
                {Array.from(
                  { length: Math.min(5, pagination.totalPages) },
                  (_, i) => {
                    const startPage = Math.max(1, pagination.page - 2);
                    const page = startPage + i;
                    if (page <= pagination.totalPages) {
                      return (
                        <Button
                          key={page}
                          variant={
                            pagination.page === page ? "default" : "outline"
                          }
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
                onClick={() => handlePageChange(pagination.page + 1)}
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
        order={viewProductsOrder as Order | null}
      />
      <Dialog open={editOpen} onOpenChange={handleEditModalChange}>
        <DialogContent className="max-w-lg w-full">
          {editOrder && (
            <OrderForm
              order={editOrder}
              onSubmit={() => router.refresh()}
              onClose={handleEditModalClose}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
