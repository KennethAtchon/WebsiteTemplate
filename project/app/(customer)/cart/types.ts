/**
 * Product type for cart functionality
 * Includes properties for cart display
 */
export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration?: number;
  image?: string;
  benefits?: string[];
  /** Whether this product should be highlighted as popular */
  popular?: boolean;
}

/**
 * Extended product type specifically for cart functionality
 * Includes additional UI-specific properties for cart display
 */
export interface ProductCartType extends Omit<Product, 'popular' | 'image' | 'benefits'> {
  /** Whether this product should be highlighted as popular */
  readonly popular?: boolean;
  /** URL or path to the product image for cart display */
  readonly image: string;
  /** Array of benefit descriptions to display in cart */
  readonly benefits: readonly string[];
}

/**
 * Product data type for use in cart context and admin components
 * Extends Product with required image and benefits
 */
export interface ProductData extends Product {
  image: string;
  benefits: string[];
}
