"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useRouter } from "next/navigation";
import { debugLog } from "@/shared/utils/debug";
import {
  createOrderAction,
  updateOrderAction,
  type CreateOrderInput,
  type UpdateOrderInput,
} from "@/app/admin/orders/actions";
import { searchUsersAction } from "@/app/admin/users/actions";

import { Button } from "@/shared/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/components/ui/form";
import { Input } from "@/shared/components/ui/input";
import { DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/components/ui/popover";
import { Check, ChevronDown, Search } from "lucide-react";

// Local Order type (not importing from Prisma to avoid server-only imports in client component)
// This matches the structure from Prisma but defined locally for client components
type Order = {
  id: string;
  userId: string;
  totalAmount: string | number;
  status: string | null;
  stripeSessionId: string | null;
  skipPayment: boolean;
  orderType: string;
  isDeleted: boolean;
  deletedAt: Date | null;
  deletedBy: string | null;
  createdAt: Date;
};

// Type for orders with customer info (from orders-list component)
// Note: totalAmount can be string (from display) or Decimal (from Prisma)
type OrderWithCustomer = Omit<Order, "totalAmount"> & {
  customer?: {
    id: string;
    name: string;
    email: string;
    avatar: string;
    initials: string;
  };
  totalAmount?: string | number | Order["totalAmount"];
};

// Constants
const COMPONENT_NAME = "OrderForm";

const ORDER_STATUS = {
  PAID: "paid",
  PENDING: "pending",
  CANCELLED: "cancelled",
} as const;

type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

// Error messages are now translated - removed constant

// Placeholders are now translated - removed constant

const FORM_GRID_COLS = "grid-cols-1 gap-6";

// Schema will be created inside component to use translations
const createOrderFormSchema = (t: (key: string) => string) =>
  z.object({
    userId: z
      .string()
      .min(1, { message: t("admin_order_form_error_customer_required") }),
    status: z.string(),
    totalAmount: z
      .number()
      .min(0, { message: t("admin_order_form_error_amount_required") }),
  });

type OrderFormValues = z.infer<ReturnType<typeof createOrderFormSchema>> & {
  id?: string;
};

interface User {
  id: string;
  name: string;
  email: string;
}

interface StatusOption {
  value: OrderStatus;
  label: string;
}

interface OrderFormProps {
  order?: Order | OrderWithCustomer;
  onSubmit?: () => void;
  onClose: () => void;
}

/**
 * Order form component for creating and editing orders
 */
export function OrderForm({ order, onSubmit, onClose }: OrderFormProps) {
  const t = useTranslations();
  // State for users (customers)
  const [users, setUsers] = useState<User[]>([]);
  const [_usersLoading, setUsersLoading] = useState(true);

  // Customer search state
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);

  const router = useRouter();

  // Status options configuration
  const statusOptions: StatusOption[] = [
    { value: ORDER_STATUS.PAID, label: t("common_paid") },
    { value: ORDER_STATUS.PENDING, label: t("common_pending") },
    { value: ORDER_STATUS.CANCELLED, label: t("common_cancelled") },
  ];

  /**
   * Fetch users from Server Action with pagination and search support
   */
  const fetchUsers = useCallback(async (searchTerm = "") => {
    setUsersLoading(true);
    try {
      debugLog.info("Fetching users for order form", {
        component: COMPONENT_NAME,
      });

      const result = await searchUsersAction({
        page: 1,
        limit: 50,
        search: searchTerm || undefined,
      });

      if (!result.success || !result.users) {
        throw new Error(result.error || "Failed to fetch users");
      }

      setUsers(result.users);
      debugLog.info(
        "Users fetched successfully",
        { component: COMPONENT_NAME },
        { count: result.users.length }
      );
    } catch (error) {
      debugLog.error(
        "Failed to fetch users",
        { component: COMPONENT_NAME },
        error
      );
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  }, []);

  // Debounced user search effect
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (customerSearchTerm.trim().length > 0 || customerSearchOpen) {
        fetchUsers(customerSearchTerm);
      }
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [customerSearchTerm, customerSearchOpen, fetchUsers]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  /**
   * Get default form values based on existing order or empty state
   */
  const getDefaultValues = (): Partial<OrderFormValues> => ({
    userId: order?.userId || "",
    status: order?.status || ORDER_STATUS.PENDING,
    totalAmount: order?.totalAmount ? Number(order.totalAmount) : 0,
  });

  const defaultValues = getDefaultValues();

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(createOrderFormSchema(t)),
    defaultValues,
  });

  /**
   * Handle form submission for creating or updating orders
   */
  const handleSubmit = async (data: OrderFormValues): Promise<void> => {
    const isUpdate = Boolean(order?.id);
    const operation = isUpdate ? "update" : "create";

    try {
      debugLog.info(
        `Starting order ${operation}`,
        { component: COMPONENT_NAME },
        { orderId: order?.id, userId: data.userId }
      );

      let result;
      if (isUpdate && order?.id) {
        const updateData: UpdateOrderInput = {
          id: order.id,
          userId: data.userId,
          status: data.status,
          totalAmount: data.totalAmount,
        };
        result = await updateOrderAction(updateData);
      } else {
        const createData: CreateOrderInput = {
          userId: data.userId,
          status: data.status,
          totalAmount: data.totalAmount,
        };
        result = await createOrderAction(createData);
      }

      if (!result.success) {
        throw new Error(result.error || `Failed to ${operation} order`);
      }

      debugLog.info(
        `Order ${operation} successful`,
        { component: COMPONENT_NAME },
        { orderId: result.order?.id }
      );

      // Refresh the page to get updated data from Server Component
      router.refresh();

      // Trigger parent callback if provided
      if (onSubmit) {
        onSubmit();
      }

      onClose();
    } catch (error) {
      debugLog.error(
        `Failed to ${operation} order`,
        { component: COMPONENT_NAME },
        error
      );

      alert(t("admin_order_form_error_save"));
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {order
            ? t("admin_order_form_edit_title")
            : t("admin_order_form_add_title")}
        </DialogTitle>
      </DialogHeader>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-6 pt-4"
        >
          <div className={`grid ${FORM_GRID_COLS}`}>
            <FormField<OrderFormValues>
              control={form.control}
              name="userId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("common_customer_information")}</FormLabel>
                  <Popover
                    open={customerSearchOpen}
                    onOpenChange={setCustomerSearchOpen}
                  >
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className="w-full justify-between"
                        >
                          {field.value
                            ? users.find((user) => user.id === field.value)
                                ?.name +
                              ` (${users.find((user) => user.id === field.value)?.email})`
                            : t("admin_order_form_placeholder_select_customer")}
                          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-full p-0"
                      align="start"
                      side="bottom"
                      sideOffset={4}
                    >
                      <div className="flex items-center border-b px-3">
                        <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                        <Input
                          placeholder={t(
                            "admin_order_form_placeholder_customer_search"
                          )}
                          value={customerSearchTerm}
                          onChange={(e) =>
                            setCustomerSearchTerm(e.target.value)
                          }
                          className="border-0 focus-visible:ring-0 shadow-none"
                        />
                      </div>
                      <div className="max-h-60 overflow-auto">
                        {users.length === 0 && customerSearchTerm ? (
                          <div className="p-3 text-sm text-muted-foreground">
                            {t(
                              "common_no_customers_match_your_search_criteria"
                            )}
                          </div>
                        ) : users.length === 0 ? (
                          <div className="p-3 text-sm text-muted-foreground">
                            {t("admin_order_form_start_typing")}
                          </div>
                        ) : (
                          users.map((user) => (
                            <div
                              key={user.id}
                              className={`flex items-center px-3 py-2 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground ${
                                field.value === user.id
                                  ? "bg-accent text-accent-foreground"
                                  : ""
                              }`}
                              onClick={() => {
                                field.onChange(user.id);
                                setCustomerSearchOpen(false);
                                setCustomerSearchTerm("");
                              }}
                            >
                              <Check
                                className={`mr-2 h-4 w-4 ${
                                  field.value === user.id
                                    ? "opacity-100"
                                    : "opacity-0"
                                }`}
                              />
                              <div className="flex flex-col">
                                <span className="font-medium">{user.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {user.email}
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField<OrderFormValues>
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("common_status")}</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={String(field.value)}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={t(
                            "admin_order_form_placeholder_select_status"
                          )}
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {statusOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField<OrderFormValues>
              control={form.control}
              name="totalAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("admin_order_form_total_amount")}</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder={t("admin_order_form_placeholder_amount")}
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value ? parseFloat(e.target.value) : 0
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
              {t("common_cancel")}
            </Button>
            <Button type="submit">
              {order ? t("common_save") : t("common_submit")}
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
}
