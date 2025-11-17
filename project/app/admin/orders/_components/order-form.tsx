"use client";

import { useState, useEffect, useCallback } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { debugLog } from '@/shared/utils/debug';

import { Button } from '@/shared/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/components/ui/form';
import { Input } from '@/shared/components/ui/input';
import { DialogHeader, DialogTitle } from '@/shared/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';
import { Check, ChevronDown, Search } from 'lucide-react';

import { TherapySelector } from "./helper/therapy-selector";
import { Order } from "./orders-list";

// Constants
const COMPONENT_NAME = "OrderForm";
const API_ENDPOINTS = {
  USERS: "/api/users",
  THERAPIES: "/api/public/therapies",
  ORDERS: "/api/admin/orders",
} as const;

const ORDER_STATUS = {
  PAID: "paid",
  PENDING: "pending",
  CANCELLED: "cancelled",
} as const;

const ERROR_MESSAGES = {
  CUSTOMER_REQUIRED: "Please select a customer.",
  QUANTITY_POSITIVE: "Quantity must be at least 1.",
  THERAPIES_REQUIRED: "Select at least one therapy.",
  SAVE_ERROR: "An error occurred while saving the order.",
} as const;

const PLACEHOLDERS = {
  LOADING: "Loading...",
  SELECT_CUSTOMER: "Select a customer",
  SELECT_STATUS: "Select status",
} as const;

const MIN_QUANTITY = 1;
const FORM_GRID_COLS = "grid-cols-1 gap-6";
const CUSTOMER_SELECT_WIDTH = "w-[220px] max-w-full truncate";
const CONTENT_SELECT_WIDTH = "w-[300px] max-w-full";

type OrderStatus = typeof ORDER_STATUS[keyof typeof ORDER_STATUS];

const orderFormSchema = z.object({
  userId: z.string({ required_error: ERROR_MESSAGES.CUSTOMER_REQUIRED }),
  therapies: z
    .array(
      z.object({
        therapyId: z.string(),
        quantity: z.coerce
          .number()
          .int()
          .positive({ message: ERROR_MESSAGES.QUANTITY_POSITIVE }),
      })
    )
    .min(MIN_QUANTITY, { message: ERROR_MESSAGES.THERAPIES_REQUIRED }),
  status: z.string(),
});

type OrderFormValues = z.infer<typeof orderFormSchema> & {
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
  order?: Order;
  onSubmit?: () => void;
  onClose: () => void;
}

/**
 * Order form component for creating and editing orders
 */
export function OrderForm({ order, onSubmit, onClose }: OrderFormProps) {
  // State for users (customers)
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);

  // TherapySelector now handles its own data fetching

  // Customer search state
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);

  const { authenticatedFetchJson } = useAuthenticatedFetch();

  // Status options configuration
  const statusOptions: StatusOption[] = [
    { value: ORDER_STATUS.PAID, label: "Paid" },
    { value: ORDER_STATUS.PENDING, label: "Pending" },
    { value: ORDER_STATUS.CANCELLED, label: "Cancelled" },
  ];

  /**
   * Fetch users from API with pagination and search support
   */
  const fetchUsers = useCallback(async (searchTerm = '') => {
    setUsersLoading(true);
    try {
      debugLog.info("Fetching users for order form", { component: COMPONENT_NAME });

      const searchQuery = searchTerm ? `search=${encodeURIComponent(searchTerm)}&` : '';
      const data = await authenticatedFetchJson<{ users: User[]; pagination?: any }>(`${API_ENDPOINTS.USERS}?${searchQuery}page=1&limit=50`);

      if (Array.isArray(data.users)) {
        setUsers(data.users);
        debugLog.info("Users fetched successfully",
          { component: COMPONENT_NAME },
          { count: data.users.length }
        );
      } else {
        debugLog.warn("Invalid users data structure", { component: COMPONENT_NAME });
        setUsers([]);
      }
    } catch (error) {
      debugLog.error("Failed to fetch users", { component: COMPONENT_NAME }, error);
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  }, [authenticatedFetchJson]);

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
    therapies: order?.therapies
      ? order.therapies.map((therapy: any) => ({
          therapyId: therapy.therapyId || therapy.id,
          quantity: therapy.quantity || MIN_QUANTITY,
        }))
      : [],
    status: order?.status || ORDER_STATUS.PENDING,
  });

  const defaultValues = getDefaultValues();

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues,
  });

  /**
   * Handle form submission for creating or updating orders
   */
  const handleSubmit = async (data: OrderFormValues): Promise<void> => {
    const payload: OrderFormValues & { id?: string } = { ...data };
    const isUpdate = Boolean(order?.id);
    const operation = isUpdate ? "update" : "create";

    try {
      debugLog.info(`Starting order ${operation}`,
        { component: COMPONENT_NAME },
        { orderId: order?.id, userId: data.userId }
      );

      if (isUpdate && order?.id) {
        payload.id = order.id;
        await authenticatedFetchJson(API_ENDPOINTS.ORDERS, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await authenticatedFetchJson(API_ENDPOINTS.ORDERS, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      debugLog.info(`Order ${operation} successful`,
        { component: COMPONENT_NAME },
        { orderId: order?.id }
      );

      // Trigger parent callback if provided
      if (onSubmit) {
        onSubmit();
      }

      onClose();
    } catch (error) {
      debugLog.error(`Failed to ${operation} order`,
        { component: COMPONENT_NAME },
        error
      );

      alert(ERROR_MESSAGES.SAVE_ERROR);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {order ? "Edit Order" : "Add New Order"}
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
                  <FormLabel>Customer</FormLabel>
                  <Popover open={customerSearchOpen} onOpenChange={setCustomerSearchOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className="w-full justify-between"
                        >
                          {field.value
                            ? users.find(user => user.id === field.value)?.name +
                              ` (${users.find(user => user.id === field.value)?.email})`
                            : "Search customer by email..."}
                          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start" side="bottom" sideOffset={4}>
                      <div className="flex items-center border-b px-3">
                        <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                        <Input
                          placeholder="Type customer email to search..."
                          value={customerSearchTerm}
                          onChange={(e) => setCustomerSearchTerm(e.target.value)}
                          className="border-0 focus-visible:ring-0 shadow-none"
                        />
                      </div>
                      <div className="max-h-60 overflow-auto">
                        {users.length === 0 && customerSearchTerm ? (
                          <div className="p-3 text-sm text-muted-foreground">
                            No customers found matching "{customerSearchTerm}"
                          </div>
                        ) : users.length === 0 ? (
                          <div className="p-3 text-sm text-muted-foreground">
                            Start typing to search customers...
                          </div>
                        ) : (
                          users.map((user) => (
                            <div
                              key={user.id}
                              className={`flex items-center px-3 py-2 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground ${
                                field.value === user.id ? 'bg-accent text-accent-foreground' : ''
                              }`}
                              onClick={() => {
                                field.onChange(user.id);
                                setCustomerSearchOpen(false);
                                setCustomerSearchTerm('');
                              }}
                            >
                              <Check
                                className={`mr-2 h-4 w-4 ${
                                  field.value === user.id ? 'opacity-100' : 'opacity-0'
                                }`}
                              />
                              <div className="flex flex-col">
                                <span className="font-medium">{user.name}</span>
                                <span className="text-xs text-muted-foreground">{user.email}</span>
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
              name="therapies"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Therapies</FormLabel>
                  <TherapySelector
                    value={Array.isArray(field.value) ? field.value : []}
                    onChange={field.onChange}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField<OrderFormValues>
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={String(field.value)}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={PLACEHOLDERS.SELECT_STATUS} />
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
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {order ? "Update Order" : "Add Order"}
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
}
