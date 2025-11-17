"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback,
  useMemo,
} from "react";
import { useAuth } from '@/features/auth/components/firebase-provider';
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { debugLog } from '@/shared/utils/debug';

import { TherapyData } from "@/app/admin/orders/_components/helper/therapy-data";

// Constants
const CART_STORAGE_KEY = "cartItems";
const DEFAULT_QUANTITY = 1;
const MIN_QUANTITY = 1;
const THERAPIES_API_ENDPOINT = "/api/public/therapies";
const CART_SYNC_API_ENDPOINT = "/api/customer/cart/sync";

/**
 * Represents an item in the shopping cart.
 */
export interface CartItem {
  /** Product/therapy ID */
  id: string;
  /** Quantity of items */
  quantity: number;
}

/**
 * Cart sync merge strategies for resolving conflicts between local and server cart.
 */
type MergeStrategy = "client" | "merge";

/**
 * Context type for cart operations and state management.
 */
interface CartContextType {
  cartItems: CartItem[];
  addItem: (id: string, quantity?: number) => Promise<void>;
  updateQuantity: (id: string, change: number) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  clearCart: () => Promise<void>;
  itemCount: number;
  subtotal: number;
  getProductDetails: (id: string) => TherapyData | undefined;
  loadingTherapies: boolean;
  // Firebase authentication integration
  isAuthenticated: boolean;
  userId: string | null;
  // Cart sync functionality
  syncCart: () => Promise<void>;
  syncCartBeforeLogout: () => Promise<void>;
  isSyncing: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

/**
 * Props for the CartProvider component.
 */
interface CartProviderProps {
  /** Child components to wrap with cart context */
  children: ReactNode;
}

/**
 * Provides cart state and operations to child components.
 * Handles local storage persistence, server synchronization, and authentication integration.
 */
export const CartProvider = ({ children }: CartProviderProps) => {
  const { user } = useAuth();
  const { authenticatedFetchJson } = useAuthenticatedFetch();

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    }
    return [];
  });

  const [therapies, setTherapies] = useState<TherapyData[]>([]);
  const [loadingTherapies, setLoadingTherapies] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasInitialSync, setHasInitialSync] = useState(false);
  const [previousAuthState, setPreviousAuthState] = useState(!!user);

  /**
   * Syncs cart items to the server with specified merge strategy.
   * Memoized to prevent unnecessary recreations.
   */
  const syncCartToServer = useCallback(async (items: CartItem[], mergeStrategy: MergeStrategy = "client") => {
    if (!user) return;

    try {
      const data = await authenticatedFetchJson<{ merged?: boolean; cartItems?: CartItem[] }>(CART_SYNC_API_ENDPOINT, {
        method: "POST",
        body: JSON.stringify({ cartItems: items, mergeStrategy })
      });

      if (data.merged && data.cartItems) {
        setCartItems(data.cartItems);
      }
    } catch (error) {
      debugLog.error('Failed to sync cart to server',
        { service: 'cart-context', operation: 'syncCartToServer' },
        error
      );
    }
  }, [user, authenticatedFetchJson]);

  /**
   * Removes cart items that reference non-existent or soft-deleted therapies.
   * Called after therapies are loaded to clean up stale cart items.
   * Since the API filters out soft-deleted therapies, cart items referencing
   * deleted therapies will be automatically cleaned up.
   */
  const cleanupInvalidCartItems = useCallback(async () => {
    if (loadingTherapies || therapies.length === 0) return;

    const currentCartItems = cartItems;
    const validCartItems = currentCartItems.filter(item => {
      const therapy = therapies.find(t => t.id === item.id);
      const isValid = !!therapy;

      if (!isValid) {
        debugLog.warn('Removing invalid cart item - therapy no longer exists or was deleted',
          { service: 'cart-context', operation: 'cleanupInvalidCartItems' },
          { invalidItemId: item.id, itemQuantity: item.quantity }
        );
      }

      return isValid;
    });

    // Only update if items were removed
    if (validCartItems.length !== currentCartItems.length) {
      debugLog.info('Cleaned up invalid cart items',
        { service: 'cart-context', operation: 'cleanupInvalidCartItems' },
        {
          originalCount: currentCartItems.length,
          validCount: validCartItems.length,
          removedCount: currentCartItems.length - validCartItems.length
        }
      );

      setCartItems(validCartItems);

      // Sync cleaned cart to server if authenticated
      if (user && !isSyncing) {
        try {
          await syncCartToServer(validCartItems, "client");
        } catch (error) {
          debugLog.error('Failed to sync cleaned cart to server',
            { service: 'cart-context', operation: 'cleanupInvalidCartItems' },
            error
          );
        }
      }
    }
  }, [cartItems, therapies, loadingTherapies, user, isSyncing, syncCartToServer]);

  useEffect(() => {
    async function fetchTherapies() {
      try {
        const res = await fetch(THERAPIES_API_ENDPOINT);
        const data = await res.json();
        // The API already filters out soft-deleted therapies (isDeleted: false)
        setTherapies(data.therapies || []);
      } catch (error) {
        debugLog.error('Failed to fetch therapies',
          { service: 'cart-context', operation: 'fetchTherapies' },
          error
        );
        setTherapies([]);
      } finally {
        setLoadingTherapies(false);
      }
    }
    fetchTherapies();
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    }
  }, [cartItems]);

  // Clean up invalid cart items after therapies are loaded
  useEffect(() => {
    if (!loadingTherapies && therapies.length > 0 && cartItems.length > 0) {
      cleanupInvalidCartItems();
    }
  }, [loadingTherapies, therapies.length, cleanupInvalidCartItems]);

  /**
   * Loads cart items from the server and filters out invalid items.
   * Returns empty array if user is not authenticated or on error.
   */
  const loadCartFromServer = useCallback(async (): Promise<CartItem[]> => {
    if (!user) return [];

    try {
      const data = await authenticatedFetchJson<{ cartItems?: CartItem[] }>(CART_SYNC_API_ENDPOINT);
      const serverCartItems = data.cartItems || [];

      // Filter out invalid items if therapies are loaded
      if (!loadingTherapies && therapies.length > 0) {
        const validCartItems = serverCartItems.filter((item: CartItem) => {
          const therapy = therapies.find(t => t.id === item.id);
          const isValid = !!therapy;

          if (!isValid) {
            debugLog.warn('Filtering out invalid cart item from server',
              { service: 'cart-context', operation: 'loadCartFromServer' },
              { invalidItemId: item.id, itemQuantity: item.quantity }
            );
          }

          return isValid;
        });

        // If items were filtered out, sync the cleaned cart back to server
        if (validCartItems.length !== serverCartItems.length) {
          debugLog.info('Filtered invalid items from server cart',
            { service: 'cart-context', operation: 'loadCartFromServer' },
            {
              originalCount: serverCartItems.length,
              validCount: validCartItems.length,
              removedCount: serverCartItems.length - validCartItems.length
            }
          );

          // Update server with cleaned cart asynchronously
          syncCartToServer(validCartItems, "client").catch(error => {
            debugLog.error('Failed to sync cleaned cart back to server',
              { service: 'cart-context', operation: 'loadCartFromServer' },
              error
            );
          });
        }

        return validCartItems;
      }

      return serverCartItems;
    } catch (error) {
      debugLog.error('Failed to load cart from server',
        { service: 'cart-context', operation: 'loadCartFromServer' },
        error
      );
    }
    return [];
  }, [user, loadingTherapies, therapies, syncCartToServer, authenticatedFetchJson]);

  /**
   * Synchronizes cart between local storage and server.
   * Handles initial sync logic and merge strategies.
   */
  const syncCart = useCallback(async () => {
    if (!user || isSyncing) return;
    
    setIsSyncing(true);
    try {
      // Get current cart items at time of sync to avoid stale closure
      const currentCartItems = cartItems;
      const serverCart = await loadCartFromServer();
      
      // Only sync on initial login - after that, local cart is authoritative
      if (!hasInitialSync) {
        // Initial sync: Server takes precedence only if it has data and local is empty
        if (serverCart.length > 0 && currentCartItems.length === 0) {
          setCartItems(serverCart);
        } else if (currentCartItems.length > 0) {
          // Push local cart to server (local wins on conflicts during initial sync)
          await syncCartToServer(currentCartItems, "client");
        }
      }
      // If hasInitialSync is true, don't overwrite local cart - 
      // individual operations (addItem, etc.) handle their own syncing
    } finally {
      setIsSyncing(false);
    }
  }, [user, isSyncing, hasInitialSync, loadCartFromServer, syncCartToServer]);

  /**
   * Syncs cart to server before user logout.
   * Called when authentication is still valid but logout is imminent.
   */
  const syncCartBeforeLogout = useCallback(async () => {
    if (!user || cartItems.length === 0) return;
    
    try {
      await syncCartToServer(cartItems, "client");
    } catch (error) {
      debugLog.error('Failed to sync cart before logout', 
        { service: 'cart-context', operation: 'syncCartBeforeLogout' }, 
        error
      );
    }
  }, [user, cartItems, syncCartToServer]);

  // Detect logout and sync before auth is fully cleared
  useEffect(() => {
    if (previousAuthState && !user && cartItems.length > 0) {
      // User just logged out - but we can't sync without authentication
    }
    setPreviousAuthState(!!user);
  }, [user, previousAuthState, cartItems]);

  // Initial sync when user signs in
  useEffect(() => {
    if (user && !hasInitialSync) {
      syncCart();
      setHasInitialSync(true);
    } else if (!user) {
      setHasInitialSync(false);
    }
  }, [user, hasInitialSync, syncCart]);

  // Removed periodic background sync to prevent race conditions
  // Individual cart operations (addItem, updateQuantity, etc.) handle their own syncing

  /**
   * Adds an item to the cart or increases quantity if item already exists.
   */
  const addItem = useCallback(async (id: string, quantity: number = DEFAULT_QUANTITY) => {
    const newCart = await new Promise<CartItem[]>((resolve) => {
      setCartItems((prev) => {
        const existing = prev.find((item) => item.id === id);
        const newCart = existing
          ? prev.map((item) =>
              item.id === id
                ? { ...item, quantity: item.quantity + quantity }
                : item
            )
          : [...prev, { id, quantity }];
        
        resolve(newCart);
        return newCart;
      });
    });
    
    // Wait for server sync to complete if authenticated
    if (user && !isSyncing) {
      try {
        await syncCartToServer(newCart, "client");
      } catch (error) {
        debugLog.error('Failed to sync cart after adding item', 
          { service: 'cart-context', operation: 'addItem' }, 
          error
        );
      }
    }
  }, [user, syncCartToServer]);

  /**
   * Updates the quantity of an item in the cart.
   * Removes item if quantity becomes 0 or negative.
   */
  const updateQuantity = useCallback(async (id: string, change: number) => {
    const newCart = await new Promise<CartItem[]>((resolve) => {
      setCartItems((prev) => {
        const newCart = prev
          .map((item) =>
            item.id === id
              ? { ...item, quantity: Math.max(MIN_QUANTITY, item.quantity + change) }
              : item
          )
          .filter((item) => item.quantity > 0);
        
        resolve(newCart);
        return newCart;
      });
    });
    
    // Wait for server sync to complete if authenticated
    if (user && !isSyncing) {
      try {
        await syncCartToServer(newCart, "client");
      } catch (error) {
        debugLog.error('Failed to sync cart after updating quantity', 
          { service: 'cart-context', operation: 'updateQuantity' }, 
          error
        );
      }
    }
  }, [user, syncCartToServer]);

  /**
   * Removes an item completely from the cart.
   */
  const removeItem = useCallback(async (id: string) => {
    const newCart = await new Promise<CartItem[]>((resolve) => {
      setCartItems((prev) => {
        const newCart = prev.filter((item) => item.id !== id);
        resolve(newCart);
        return newCart;
      });
    });
    
    // Wait for server sync to complete if authenticated
    if (user && !isSyncing) {
      try {
        await syncCartToServer(newCart, "client");
      } catch (error) {
        debugLog.error('Failed to sync cart after removing item', 
          { service: 'cart-context', operation: 'removeItem' }, 
          error
        );
      }
    }
  }, [user, syncCartToServer]);

  /**
   * Clears all items from the cart.
   * Updates both local storage and server state.
   */
  const clearCart = useCallback(async (): Promise<void> => {
    const newCart: CartItem[] = [];
    setCartItems(newCart);
    
    // Explicitly clear localStorage
    if (typeof window !== "undefined") {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(newCart));
    }
    
    // Immediate sync to server if authenticated and wait for completion
    if (user) {
      await syncCartToServer(newCart, "client");
    }
  }, [user, syncCartToServer]);

  // Memoized calculations to prevent unnecessary recalculations
  const itemCount = useMemo(() => {
    const count = cartItems.reduce((count, item) => count + item.quantity, 0);
    debugLog.debug(`🛒 itemCount recalculated`, { component: 'CartContext', count });
    return count;
  }, [cartItems]);

  // Create a stable therapy lookup map to prevent repeated searches
  const therapyMap = useMemo(() => {
    debugLog.debug(`🗺️ therapyMap created`, { component: 'CartContext', therapyCount: therapies.length });
    return new Map(therapies.map(therapy => [therapy.id, therapy]));
  }, [therapies]);

  const getProductDetails = useCallback((id: string): TherapyData | undefined => {
    debugLog.debug(`🔍 getProductDetails called`, { component: 'CartContext', productId: id });
    return therapyMap.get(id);
  }, [therapyMap]);

  const subtotal = useMemo(() => {
    debugLog.debug(`💰 subtotal calculation started`, { component: 'CartContext', cartItemsLength: cartItems.length });
    const total = cartItems.reduce((total, item) => {
      const product = therapyMap.get(item.id); // Direct map lookup instead of callback
      if (!product) return total;
      return total + parseFloat(product.price.toString()) * item.quantity;
    }, 0);
    debugLog.debug(`💰 subtotal recalculated`, { component: 'CartContext', total: `$${total.toFixed(2)}` });
    return total;
  }, [cartItems, therapyMap]); // Remove getProductDetails dependency

  // Memoize the context value to prevent unnecessary rerenders
  const contextValue = useMemo(() => {
    debugLog.debug(`🔄 contextValue recreated`, { 
      component: 'CartContext', 
      note: 'Should only happen when dependencies change',
      cartItemsLength: cartItems.length,
      itemCount,
      isAuthenticated: !!user
    });
    return {
      cartItems,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      itemCount,
      subtotal,
      getProductDetails,
      loadingTherapies,
      // Firebase authentication integration
      isAuthenticated: !!user,
      userId: user?.uid || null,
      // Cart sync functionality
      syncCart,
      syncCartBeforeLogout,
      isSyncing,
    };
  }, [
    cartItems,
    updateQuantity,
    removeItem,
    clearCart,
    itemCount,
    subtotal,
    getProductDetails,
    loadingTherapies,
    user,
    syncCart,
    syncCartBeforeLogout,
    isSyncing,
  ]);

  return (
    <CartContext.Provider value={contextValue}>
      {children}
    </CartContext.Provider>
  );
};

/**
 * Hook to access cart context.
 * Must be used within a CartProvider.
 * 
 * @throws Error if used outside of CartProvider
 * @returns Cart context with state and operations
 */
export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
