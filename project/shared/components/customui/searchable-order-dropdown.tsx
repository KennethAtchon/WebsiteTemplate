"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { Button } from '../ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Input } from '../ui/input';
import { Check, ChevronDown, Search, Loader2, Package } from 'lucide-react';
import { cn } from '@/shared/utils/helpers/utils';
import { debugLog } from '@/shared/utils/debug';

interface OrderSummary {
  id: string;
  totalAmount: string;
  status: string;
  createdAt: string;
  customer: {
    name: string;
    email: string;
    avatar: string;
    initials: string;
  };
  therapies: Array<{
    id: string;
    name: string;
    quantity: number;
  }>;
}

interface SearchableOrderDropdownProps {
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  customerId?: string; // Optional filter by customer
}

export function SearchableOrderDropdown({
  value,
  onValueChange,
  placeholder = "Search orders by ID or customer...",
  disabled = false,
  className,
  customerId
}: SearchableOrderDropdownProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { authenticatedFetch } = useAuthenticatedFetch();

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce((term: string) => {
      searchOrders(term);
    }, 300),
    [customerId]
  );

  // Search orders via API
  const searchOrders = async (search: string = "") => {
    try {
      setLoading(true);
      setError(null);

      debugLog.info('Searching orders', {
        service: 'searchable-order-dropdown',
        operation: 'search'
      }, { search, customerId });

      const params: Record<string, string> = {
        page: '1',
        limit: '20'
      };

      if (search) {
        params.search = search;
      }

      if (customerId) {
        params.customerId = customerId;
      }

      const url = `/api/admin/orders?${new URLSearchParams(params).toString()}`;
      const response = await authenticatedFetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to search orders');
      }

      const data = await response.json();

      if (data.orders && Array.isArray(data.orders)) {
        setOrders(data.orders);
        debugLog.info('Order search successful', {
          service: 'searchable-order-dropdown',
          operation: 'search'
        }, {
          count: data.orders.length,
          pagination: data.pagination
        });
      } else {
        setOrders([]);
      }
    } catch (err) {
      debugLog.error('Order search failed', {
        component: 'SearchableOrderDropdown',
        operation: 'searchOrders'
      }, err);
      setError('Failed to search orders');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  // Initial load with recent orders
  useEffect(() => {
    if (open && orders.length === 0 && !searchTerm) {
      searchOrders();
    }
  }, [open]);

  // Handle search term changes
  useEffect(() => {
    if (open) {
      debouncedSearch(searchTerm);
    }

    return () => {
      debouncedSearch.cancel?.();
    };
  }, [searchTerm, debouncedSearch, open]);

  // Find selected order for display
  const selectedOrder = orders.find(o => o.id === value);

  // Format order display text
  const formatOrderDisplay = (order: OrderSummary) => {
    const orderNumber = order.id.slice(-8).toUpperCase();
    const customerName = order.customer.name || order.customer.email;
    const amount = parseFloat(order.totalAmount).toFixed(2);
    return `#${orderNumber} - ${customerName} ($${amount})`;
  };

  // Format order summary for dropdown items
  const formatOrderSummary = (order: OrderSummary) => {
    const therapyNames = order.therapies
      .map(therapy => `${therapy.quantity}x ${therapy.name}`)
      .join(', ');

    return therapyNames.length > 50
      ? therapyNames.substring(0, 50) + '...'
      : therapyNames;
  };

  return (
    <Popover open={open && !disabled} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          className={cn(
            "w-full justify-between",
            disabled && "opacity-75 cursor-not-allowed",
            className
          )}
          disabled={disabled}
        >
          {selectedOrder ? (
            <span className="truncate">
              {formatOrderDisplay(selectedOrder)}
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <div className="flex items-center border-b px-3">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Input
            placeholder="Search by order ID or customer email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border-0 focus-visible:ring-0 shadow-none"
          />
        </div>
        <div className="max-h-80 overflow-auto">
          {loading && (
            <div className="p-3 text-sm text-muted-foreground flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Searching orders...
            </div>
          )}

          {error && (
            <div className="p-3 text-sm text-red-500">
              {error}
            </div>
          )}

          {!loading && !error && orders.length === 0 && searchTerm && (
            <div className="p-3 text-sm text-muted-foreground">
              No orders found matching "{searchTerm}"
            </div>
          )}

          {!loading && !error && orders.length === 0 && !searchTerm && (
            <div className="p-3 text-sm text-muted-foreground flex items-center gap-2">
              <Package className="h-4 w-4" />
              No recent orders found
            </div>
          )}

          {!loading && !error && orders.length > 0 && orders.map((order) => (
            <div
              key={order.id}
              className={cn(
                "flex items-start px-3 py-3 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground border-b last:border-b-0",
                value === order.id && "bg-accent text-accent-foreground"
              )}
              onClick={() => {
                onValueChange(order.id);
                setOpen(false);
                setSearchTerm('');
              }}
            >
              <Check
                className={cn(
                  "mr-2 h-4 w-4 mt-0.5 flex-shrink-0",
                  value === order.id ? "opacity-100" : "opacity-0"
                )}
              />
              <div className="flex flex-col flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium truncate">
                    #{order.id.slice(-8).toUpperCase()}
                  </span>
                  <span className={cn(
                    "text-xs px-2 py-1 rounded-full",
                    order.status === 'COMPLETED' && "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100",
                    order.status === 'PENDING' && "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100",
                    order.status === 'CANCELLED' && "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100"
                  )}>
                    {order.status}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  <div className="truncate">{order.customer.name || order.customer.email}</div>
                  <div className="truncate">{formatOrderSummary(order)}</div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </span>
                  <span className="font-semibold">
                    ${parseFloat(order.totalAmount).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Debounce utility function
function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): T & { cancel: () => void } {
  let timeoutId: NodeJS.Timeout | undefined;

  const debounced = ((...args: Parameters<T>) => {
    const later = () => {
      clearTimeout(timeoutId);
      func(...args);
    };

    clearTimeout(timeoutId);
    timeoutId = setTimeout(later, wait);
  }) as T & { cancel: () => void };

  debounced.cancel = () => {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
      timeoutId = undefined;
    }
  };

  return debounced;
}