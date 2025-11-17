import { CheckoutLineItem } from './stripe-checkout';
import { ProductData } from '@/shared/types';
import { debugLog } from '@/shared/utils/debug';

export interface CartItem {
  id: string;
  quantity: number;
}

/**
 * Product details optimized for Stripe checkout operations.
 * Extends centralized ProductData but uses string price for API compatibility.
 */
export interface ProductDetails extends Pick<ProductData, 'id' | 'name' | 'description'> {
  /** Price as string for Stripe API compatibility */
  price: string;
}

/**
 * Creates Stripe CheckoutLineItems from cart items and product details.
 * Handles product lookup, validation, and price conversion for Stripe API.
 */
export function createLineItemsFromCart(
  cartItems: CartItem[],
  getProductDetails: (id: string) => ProductDetails | undefined
): CheckoutLineItem[] {
  return cartItems.map((item, index) => {
    const product = getProductDetails(item.id);
    
    if (!product) {
      debugLog.error('Product not found for cart item', 
        { service: 'cart-utils', operation: 'createLineItemsFromCart' },
        {
          itemIndex: index,
          itemId: item.id,
          itemQuantity: item.quantity,
          totalCartItems: cartItems.length,
          allCartItemIds: cartItems.map(ci => ci.id)
        }
      );
      throw new Error(`Product not found for ID: ${item.id}. The item may have been removed or is temporarily unavailable.`);
    }
    
    return createStripeLineItem(product, item.quantity);
  });
}

/**
 * Customer data structure for checkout success URL generation.
 * All fields are optional as customer data is handled by order creation process.
 */
export interface CustomerData {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  contactMethod?: string;
}

/**
 * Creates a success URL for Stripe checkout with session ID placeholder.
 * Customer data is intentionally not included in URL params for security.
 * 
 * @param baseUrl The base URL for the success page
 * @param customerData Optional customer data (currently unused but kept for compatibility)
 * @returns Formatted success URL with Stripe session ID placeholder
 */
export function createSuccessUrlWithParams(
  baseUrl: string,
  customerData?: CustomerData
): string {
  // Simple URL format with only session_id - customer data handled server-side
  return `${baseUrl}?session_id={CHECKOUT_SESSION_ID}`;
}

/**
 * Creates a Stripe line item from product details and quantity.
 * Handles currency conversion from dollars to cents.
 */
function createStripeLineItem(product: ProductDetails, quantity: number): CheckoutLineItem {
  const CENTS_PER_DOLLAR = 100;
  const DEFAULT_CURRENCY = 'usd';
  
  return {
    price_data: {
      currency: DEFAULT_CURRENCY,
      product_data: {
        name: product.name,
        description: product.description || '',
        metadata: {
          product_id: product.id,
        }
      },
      unit_amount: Math.round(parseFloat(product.price) * CENTS_PER_DOLLAR),
    },
    quantity,
  };
}