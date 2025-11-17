"use client";
import { useMemo } from 'react';
import { useCart } from '@/shared/components/layout/cart-context';

/**
 * Optimized cart hook that memoizes expensive calculations
 * Use this instead of the raw useCart when you need computed values
 */
export function useCartOptimized() {
  const cart = useCart();

  // Memoize expensive calculations
  const cartSummary = useMemo(() => ({
    itemCount: cart.itemCount,
    subtotal: cart.subtotal,
    formattedSubtotal: cart.subtotal.toFixed(2),
    isEmpty: cart.itemCount === 0,
    hasItems: cart.itemCount > 0,
  }), [cart.itemCount, cart.subtotal]);

  // Memoize detailed cart items to prevent recalculation
  const detailedCartItems = useMemo(() => {
    if (cart.loadingTherapies || !cart.cartItems) return [];
    
    return cart.cartItems
      .map((item) => {
        const therapy = cart.getProductDetails(item.id);
        if (!therapy) return null;
        return { ...therapy, quantity: item.quantity };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [cart.cartItems, cart.getProductDetails, cart.loadingTherapies]);

  return {
    // Raw cart context for actions
    ...cart,
    // Optimized computed values
    summary: cartSummary,
    detailedItems: detailedCartItems,
  };
}