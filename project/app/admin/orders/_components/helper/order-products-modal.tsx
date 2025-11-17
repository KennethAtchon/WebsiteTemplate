import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import React from "react";
import { Therapy } from "@/shared/types";

type OrderTherapy = Therapy & {
  quantity?: number;
};

type Order = {
  id: string;
  therapies: OrderTherapy[];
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
            {order.therapies && order.therapies.length > 0 ? (
              <ul className="divide-y divide-muted">
                {order.therapies.map((therapy, idx) => (
                  <li
                    key={therapy.id || idx}
                    className="flex justify-between items-center py-2"
                  >
                    <span className="font-medium">{therapy.name}</span>
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      x{therapy.quantity ?? 1}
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
