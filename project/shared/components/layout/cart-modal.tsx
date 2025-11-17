"use client";

import { useState, useMemo, memo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Calendar,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Trash2,
} from "lucide-react";

import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/components/ui/dialog';
import { Badge } from '@/shared/components/ui/badge';
import { Separator } from '@/shared/components/ui/separator';

import { useCart } from "@/shared/components/layout/cart-context";
import { debugLog } from '@/shared/utils/debug';
import { TherapyData } from "@/app/admin/orders/_components/helper/therapy-data";

// Constants
const IMAGE_SIZE = 96;
const MIN_QUANTITY = 1;
const SCROLL_MAX_HEIGHT = "50vh";
const DEFAULT_IMAGE = "/placeholder.svg";

/**
 * Extended product data with cart quantity information.
 */
interface CartItemWithDetails extends ProductData {
  quantity: number;
}

/**
 * Props for the CartItem component.
 */
interface CartItemProps {
  /** Cart item with therapy details and quantity */
  item: CartItemWithDetails;
  /** Callback to update item quantity */
  onUpdateQuantity: (id: string, change: number) => void;
  /** Callback to remove item from cart */
  onRemoveItem: (id: string) => void;
}

/**
 * Memoized cart item component to prevent unnecessary rerenders.
 * Displays therapy details, quantity controls, and remove option.
 */
const CartItem = memo(function CartItem({ 
  item, 
  onUpdateQuantity, 
  onRemoveItem 
}: CartItemProps) {
  debugLog.debug(`🎯 CartItem rendered`, { 
    component: 'CartItem', 
    itemId: item.id, 
    itemName: item.name,
    quantity: item.quantity
  });
  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex gap-4">
        <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md">
          <Image
            src={item.image || DEFAULT_IMAGE}
            alt={item.name}
            width={IMAGE_SIZE}
            height={IMAGE_SIZE}
            className="h-full w-full object-contain"
            unoptimized
          />
        </div>
        <div className="flex flex-1 flex-col">
          <div className="flex justify-between">
            <h3 className="text-lg font-medium text-gray-900">
              {item.name}
            </h3>
            <p className="text-lg font-medium text-teal-600">
              ${item.price.toString()}
            </p>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {item.duration}
          </p>
          <p className="mt-1 text-sm text-gray-700 line-clamp-2">
            {item.description}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {Array.isArray(item.benefits) 
              ? item.benefits.map((benefit: string, index: number) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {benefit}
                  </Badge>
                ))
              : null
            }
          </div>
          <div className="mt-auto flex items-center justify-between pt-2">
            <div className="flex items-center rounded-md border">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-none"
                onClick={() => onUpdateQuantity(item.id, -1)}
                disabled={item.quantity <= MIN_QUANTITY}
              >
                <Minus className="h-3 w-3" />
                <span className="sr-only">Decrease quantity</span>
              </Button>
              <span className="flex w-8 items-center justify-center text-center">
                {item.quantity}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-none"
                onClick={() => onUpdateQuantity(item.id, 1)}
              >
                <Plus className="h-3 w-3" />
                <span className="sr-only">Increase quantity</span>
              </Button>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-red-500 hover:bg-red-50 hover:text-red-600"
              onClick={() => onRemoveItem(item.id)}
            >
              <Trash2 className="mr-1 h-4 w-4" />
              Remove
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
});

/**
 * Shopping cart modal component with item management and checkout flow.
 * Displays cart contents, quantity controls, pricing, and navigation options.
 */
const CartModal = memo(function CartModal() {
  debugLog.debug('Cart modal rendered', { service: 'cart-modal', operation: 'render' });
  
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const {
    cartItems,
    updateQuantity,
    removeItem,
    itemCount,
    subtotal,
    getProductDetails,
    loadingTherapies,
  } = useCart();

  /**
   * Memoized detailed cart items with therapy information.
   * Prevents recalculation on every render and filters out invalid items.
   */
  const detailedCartItems = useMemo(() => {
    debugLog.debug('Detailed cart items recalculated', { 
      service: 'cart-modal',
      operation: 'detailedCartItems',
      cartItemsLength: cartItems?.length || 0,
      loadingTherapies
    });
    
    if (loadingTherapies || !cartItems) return [];
    
    return cartItems
      .map((item) => {
        const therapy = getProductDetails(item.id);
        if (!therapy) return null;
        return { ...therapy, quantity: item.quantity };
      })
      .filter((item): item is CartItemWithDetails => item !== null);
  }, [cartItems, getProductDetails, loadingTherapies]);

  /**
   * Memoized callback handlers to prevent recreation on every render.
   */
  const handleCloseModal = useMemo(() => () => setIsOpen(false), []);
  
  const handleUpdateQuantity = useMemo(() => 
    (id: string, change: number) => updateQuantity(id, change), 
    [updateQuantity]
  );
  
  const handleRemoveItem = useMemo(() => 
    (id: string) => removeItem(id), 
    [removeItem]
  );

  if (loadingTherapies || !cartItems) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label="Open cart"
        >
          <ShoppingCart className="h-6 w-6 text-teal-600" />
          {itemCount > 0 && (
            <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-xs font-medium text-white">
              {itemCount}
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] md:max-w-[800px]">
        <DialogHeader className="flex flex-row items-center justify-between">
          <div>
            <DialogTitle className="text-2xl">Your Cart</DialogTitle>
            <DialogDescription>
              {itemCount > 0
                ? `You have ${itemCount} item${
                    itemCount !== 1 ? "s" : ""
                  } in your cart`
                : "Your cart is empty"}
            </DialogDescription>
          </div>
        </DialogHeader>

        {detailedCartItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-full bg-gray-100 p-6">
              <ShoppingBag className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="mt-4 text-xl font-medium">Your cart is empty</h3>
            <p className="mt-2 text-gray-500">
              Looks like you haven&apos;t added any therapies to your cart yet.
            </p>
            <Button asChild className="mt-6" onClick={handleCloseModal}>
              <Link href="/therapies">Browse Therapies</Link>
            </Button>
            <Button
              variant="outline"
              className="mt-4"
              onClick={handleCloseModal}
              asChild
            >
              <Link href="/checkout">Continue Anyway</Link>
            </Button>
          </div>
        ) : (
          <>
            <div 
              className="py-2 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-rounded scrollbar-thumb-gray-400"
              style={{ maxHeight: SCROLL_MAX_HEIGHT }}
            >
              <div className="space-y-6">
                {detailedCartItems.map((item) => (
                  <CartItem
                    key={item.id}
                    item={item}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveItem={handleRemoveItem}
                  />
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <Separator />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-base text-gray-500">Subtotal</span>
                  <span className="text-base font-medium">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-medium">Total</span>
                  <span className="text-lg font-bold text-teal-600">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  asChild
                  className="flex-1"
                  onClick={handleCloseModal}
                >
                  <Link href="/checkout">Proceed to Checkout</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="flex-1"
                  onClick={handleCloseModal}
                >
                  <Link href="/therapies">Continue Shopping</Link>
                </Button>
              </div>
              <div className="rounded-lg bg-teal-50 p-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-teal-600" />
                  <p className="text-sm font-medium">
                    Need to book without adding to cart?
                  </p>
                </div>
                <p className="mt-1 text-xs text-gray-600">
                  You can proceed directly to booking and our team will help you
                  select the right therapy during your consultation.
                </p>
                <Button
                  asChild
                  variant="link"
                  className="mt-1 h-auto p-0 text-teal-600"
                  onClick={handleCloseModal}
                >
                  <Link href="/checkout">Book Appointment</Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
});

export { CartModal };
