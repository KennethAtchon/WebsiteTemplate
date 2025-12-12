/**
 * Orders View Component - Client Component
 *
 * Displays customer orders list with pagination.
 */

"use client";

import { useTranslations } from "next-intl";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Package } from "lucide-react";
import type { Order } from "@/shared/services/db/services";

interface OrdersViewProps {
  /**
   * Initial orders data fetched in Server Component.
   */
  initialOrders?: {
    orders: Order[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
    hasPrevious: boolean;
  } | null;
}

export function OrdersView({ initialOrders }: OrdersViewProps) {
  const t = useTranslations();

  if (!initialOrders || initialOrders.orders.length === 0) {
    return (
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="text-2xl">
            {t("account_orders_history")}
          </CardTitle>
          <CardDescription>{t("account_orders_view_past")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Package className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">
              {t("account_orders_no_orders")}
            </p>
            <p className="text-muted-foreground">
              {t("account_orders_will_appear")}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader>
        <CardTitle className="text-2xl">{t("account_orders_history")}</CardTitle>
        <CardDescription>
          {t("account_orders_view_past")} ({initialOrders.total}{" "}
          {t("account_orders_total")})
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {initialOrders.orders.map((order) => (
            <div
              key={order.id}
              className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
            >
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <Package className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Order #{order.id.slice(0, 8)}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold">
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                  }).format(Number(order.totalAmount))}
                </p>
                <p
                  className={`text-sm ${
                    order.status === "paid"
                      ? "text-green-600"
                      : order.status === "pending"
                        ? "text-yellow-600"
                        : "text-gray-600"
                  }`}
                >
                  {order.status}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

