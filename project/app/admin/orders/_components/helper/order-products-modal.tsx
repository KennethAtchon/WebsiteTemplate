import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import React from "react";

type OrderProduct = {
  id?: string;
  name: string;
  quantity?: number;
  price?: number;
};

type Order = {
  id: string;
  products?: OrderProduct[];
  therapies?: OrderProduct[]; // Legacy support
};

interface OrderProductsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order | null;
}

export function OrderProductsModal({
  open,
  onOpenChange,
  order,
}: OrderProductsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-full">
        <DialogHeader>
          <DialogTitle>Products in Order</DialogTitle>
        </DialogHeader>
        {order && (
          <div className="space-y-2">
            {(order.products || order.therapies || []).length > 0 ? (
              <ul className="divide-y divide-muted">
                {(order.products || order.therapies || []).map((product, idx) => (
                  <li
                    key={product.id || idx}
                    className="flex justify-between items-center py-2"
                  >
                    <span className="font-medium">{product.name}</span>
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      x{product.quantity ?? 1}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-xs text-muted-foreground">
                No products found for this order.
              </span>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
