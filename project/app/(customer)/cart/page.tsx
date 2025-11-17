"use client";

import { useState, useEffect, Suspense } from "react";
import dynamic from "next/dynamic";
import NavBar from '@/shared/components/layout/navbar';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { Therapy } from "./types";
import FooterCustom from '@/shared/components/layout/footer-custom';
import { useCart } from '@/shared/components/layout/cart-context';
import { debugLog } from '@/shared/utils/debug';

// Lazy load components that aren't immediately needed
const CartHeader = dynamic(() => import("./_components/CartHeader"), {
  loading: () => <Skeleton className="h-12 w-full" />,
});

const EmptyCartSection = dynamic(
  () => import("./_components/EmptyCartSection"),
  {
    loading: () => <Skeleton className="h-64 w-full" />,
  }
);

const CartItemsSection = dynamic(
  () => import("./_components/CartItemsSection"),
  {
    loading: () => <Skeleton className="h-64 w-full" />,
  }
);

/**
 * Shopping cart page component with dynamic loading and popular therapies
 * @returns JSX.Element - The cart page component
 */
export default function CartPage() {
  const { cartItems: cartItemsFromContext, addItem, getProductDetails, loadingTherapies } = useCart();
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [popularTherapies, setPopularTherapies] = useState<Therapy[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Convert cart items from context to full therapy objects
  // Wait for therapies to load before showing empty cart
  const cartItems = loadingTherapies ? [] : cartItemsFromContext.map(item => getProductDetails(item.id)).filter(Boolean) as Therapy[];

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function fetchPopularTherapies() {
      try {
        setIsLoading(true);
        const res = await fetch("/api/public/therapies", { signal });

        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }

        const data = await res.json();
        const popular = data.therapies.filter(
          (therapy: Therapy) => therapy.popular
        );
        setPopularTherapies(popular);
        setError(null);
      } catch (err: unknown) {
        if (err instanceof Error) {
          if (err.name !== "AbortError") {
            debugLog.error('Failed to fetch popular therapies', {
              service: 'cart',
              operation: 'fetchPopularTherapies'
            }, err);
            setError("Failed to load therapies. Please try again later.");
          }
        } else {
          debugLog.error('An unknown error occurred', {
            service: 'cart',
            operation: 'fetchPopularTherapies'
          }, err);
          setError("An unexpected error occurred. Please try again.");
        }
      } finally {
        setIsLoading(false);
      }
    }

    fetchPopularTherapies();

    // Cleanup function to abort fetch if component unmounts
    return () => controller.abort();
  }, []);

  /**
   * Adds a therapy to the cart with quantity of 1
   * @param therapy - The therapy to add to cart
   */
  const addToCart = (therapy: Therapy) => {
    addItem(therapy.id, 1);
  };

  return (
    
      <div className="flex min-h-screen flex-col">
        <NavBar />
      <main className="flex-1">
        <Suspense fallback={<Skeleton className="h-12 w-full" />}>
          <CartHeader cartIsEmpty={cartItems.length === 0} />
        </Suspense>

        {isLoading || loadingTherapies ? (
          <div className="space-y-4 p-4">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : error ? (
          <div className="p-4 text-red-500">{error}</div>
        ) : cartItems.length === 0 ? (
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <EmptyCartSection
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              popularTherapies={popularTherapies}
              addToCart={addToCart}
            />
          </Suspense>
        ) : (
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <CartItemsSection cartItems={cartItems} />
          </Suspense>
        )}
      </main>
      <FooterCustom />
    </div>
    
  );
}
