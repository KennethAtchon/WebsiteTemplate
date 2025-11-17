"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";

import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';
import { Dialog, DialogContent } from '@/shared/components/ui/dialog';

import { OrdersList } from "@/app/admin/orders/_components/orders-list";
import { OrderForm } from "@/app/admin/orders/_components/order-form";

// Constants
const COMPONENT_NAME = "OrdersView";
const SEARCH_PLACEHOLDER = "Search orders by customer or ID...";
const SEARCH_MAX_WIDTH = "max-w-sm";
const MODAL_MAX_WIDTH = "sm:max-w-[600px]";

type OrderStatusFilter = "all" | "pending" | "paid" | "cancelled";

const STATUS_TABS = [
  { value: "all", label: "All Orders" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "cancelled", label: "Cancelled" },
] as const;

/**
 * Orders management view with search, filtering, and creation capabilities
 */
export function OrdersView() {
  const [isAddOrderOpen, setIsAddOrderOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>("all");

  /**
   * Handle opening the add order modal
   */
  const handleAddOrderOpen = (): void => {
    setIsAddOrderOpen(true);
  };

  /**
   * Handle closing the add order modal
   */
  const handleAddOrderClose = (): void => {
    setIsAddOrderOpen(false);
  };

  /**
   * Handle successful order creation
   */
  const handleAddOrderSubmit = (): void => {
    setIsAddOrderOpen(false);
    setOrdersRefreshKey((previousKey) => previousKey + 1);
  };

  /**
   * Handle status filter change
   */
  const handleStatusFilterChange = (value: string): void => {
    setStatusFilter(value as OrderStatusFilter);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Orders</h1>
        <p className="text-muted-foreground">
          Manage and track all customer orders, payments, and product fulfillment.
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className={`relative flex-1 ${SEARCH_MAX_WIDTH}`}>
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder={SEARCH_PLACEHOLDER}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="pl-8"
          />
        </div>
        <Button onClick={handleAddOrderOpen}>
          <Plus className="h-4 w-4 mr-2" />
          New Order
        </Button>
      </div>

      <Tabs
        defaultValue="all"
        className="space-y-4"
        value={statusFilter}
        onValueChange={handleStatusFilterChange}
      >
        <TabsList>
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="all" className="space-y-4">
          <OrdersList
            searchQuery={searchQuery}
            statusFilter={undefined}
            refreshKey={ordersRefreshKey}
          />
        </TabsContent>
        <TabsContent value="pending" className="space-y-4">
          <OrdersList
            searchQuery={searchQuery}
            statusFilter="pending"
            refreshKey={ordersRefreshKey}
          />
        </TabsContent>
        <TabsContent value="paid" className="space-y-4">
          <OrdersList
            searchQuery={searchQuery}
            statusFilter="paid"
            refreshKey={ordersRefreshKey}
          />
        </TabsContent>
        <TabsContent value="cancelled" className="space-y-4">
          <OrdersList
            searchQuery={searchQuery}
            statusFilter="cancelled"
            refreshKey={ordersRefreshKey}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={isAddOrderOpen} onOpenChange={setIsAddOrderOpen}>
        <DialogContent className={MODAL_MAX_WIDTH}>
          <OrderForm
            onClose={handleAddOrderClose}
            onSubmit={handleAddOrderSubmit}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
