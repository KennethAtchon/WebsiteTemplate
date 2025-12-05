/**
 * Checkout Page - Modern SaaS Design
 *
 * Handles both subscription and one-time order checkouts.
 * Determines checkout type based on URL parameters.
 */

"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { Button } from "@/shared/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/features/auth/components/firebase-provider";
import {
  SUBSCRIPTION_TIERS,
  SubscriptionTier,
} from "@/shared/constants/subscription.constants";
import {
  getProductById,
  DEFAULT_PRODUCT,
} from "@/shared/constants/order.constants";
import { SubscriptionCheckout } from "@/features/payments/components/checkout/subscription-checkout";
import { OrderCheckout } from "@/features/payments/components/checkout/order-checkout";

interface OrderItem {
  name: string;
  description: string;
  price: number; // in dollars
  quantity: number;
  productId?: string;
}

export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [checkoutType, setCheckoutType] = useState<
    "subscription" | "order" | null
  >(null);

  // Subscription state
  const [tier, setTier] = useState<SubscriptionTier | null>(null);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">(
    "monthly"
  );

  // Order state
  const [orderItems, setOrderItems] = useState<OrderItem[]>([
    {
      name: DEFAULT_PRODUCT.name,
      description: DEFAULT_PRODUCT.description,
      price: DEFAULT_PRODUCT.price,
      quantity: 1,
      productId: DEFAULT_PRODUCT.id,
    },
  ]);

  useEffect(() => {
    if (!user) {
      // Preserve all query parameters when redirecting
      const currentUrl = window.location.pathname + window.location.search;
      const redirectUrl = encodeURIComponent(currentUrl);

      // Check if this is a subscription checkout (Start Free Trial)
      const tierParam = searchParams.get("tier");
      const billingParam = searchParams.get("billing");

      // For subscription checkouts, redirect to sign-up (new users)
      // For order checkouts, redirect to sign-in (existing users more likely)
      if (tierParam || billingParam) {
        router.push(`/sign-up?redirect_url=${redirectUrl}`);
      } else {
        router.push(`/sign-in?redirect_url=${redirectUrl}`);
      }
      return;
    }

    // Check if this is an order checkout (has product param or order type)
    const productIdParam = searchParams.get("product");
    const orderTypeParam = searchParams.get("type");
    const itemParam = searchParams.get("item");
    const priceParam = searchParams.get("price");
    const quantityParam = searchParams.get("quantity");

    if (
      productIdParam ||
      orderTypeParam === "order" ||
      (itemParam && priceParam)
    ) {
      // This is an order checkout
      setCheckoutType("order");

      if (productIdParam) {
        const product = getProductById(productIdParam);
        if (product) {
          const parsedQuantity = quantityParam
            ? parseInt(quantityParam, 10)
            : NaN;
          const quantity =
            !isNaN(parsedQuantity) && parsedQuantity > 0 ? parsedQuantity : 1;
          setOrderItems([
            {
              name: product.name,
              description: product.description,
              price: product.price,
              quantity: quantity,
              productId: product.id,
            },
          ]);
        }
      } else if (itemParam && priceParam) {
        const price = parseFloat(priceParam);
        const parsedQuantity = quantityParam
          ? parseInt(quantityParam, 10)
          : NaN;
        const quantity =
          !isNaN(parsedQuantity) && parsedQuantity > 0 ? parsedQuantity : 1;
        if (!isNaN(price) && price > 0) {
          setOrderItems([
            {
              name: decodeURIComponent(itemParam),
              description: "One-time purchase",
              price: price,
              quantity: quantity,
            },
          ]);
        }
      }
    } else {
      // This is a subscription checkout
      setCheckoutType("subscription");
      const tierParam = searchParams.get("tier") as SubscriptionTier;
      const billingParam = searchParams.get("billing") as "monthly" | "annual";

      if (tierParam && Object.values(SUBSCRIPTION_TIERS).includes(tierParam)) {
        setTier(tierParam);
        if (billingParam === "monthly" || billingParam === "annual") {
          setBillingCycle(billingParam);
        }
      } else {
        router.push("/pricing");
      }
    }
  }, [searchParams, user, router]);

  if (!checkoutType) {
    return (
      <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
        <NavBar />
        <main className="flex-1">
          <div className="container mx-auto flex items-center justify-center px-4 py-24">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </main>
        <FooterCustom />
      </div>
    );
  }

  if (checkoutType === "subscription" && !tier) {
    return (
      <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
        <NavBar />
        <main className="flex-1">
          <div className="container mx-auto flex items-center justify-center px-4 py-24">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </main>
        <FooterCustom />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div
          className={`container mx-auto px-4 py-8 md:py-12 ${checkoutType === "subscription" ? "max-w-6xl" : "max-w-4xl"}`}
        >
          {/* Header */}
          <div className="mb-8">
            <Button variant="ghost" asChild className="mb-6">
              <Link href={checkoutType === "subscription" ? "/pricing" : "/"}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                {checkoutType === "subscription"
                  ? "Back to Pricing"
                  : "Back to home"}
              </Link>
            </Button>
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                {checkoutType === "subscription"
                  ? "Complete Your Subscription"
                  : "Order Checkout"}
              </h1>
              <p className="text-lg text-muted-foreground">
                {checkoutType === "subscription"
                  ? "You're just one step away from accessing all features"
                  : "Complete your one-time purchase"}
              </p>
            </div>
          </div>

          {checkoutType === "subscription" ? (
            <SubscriptionCheckout
              tier={tier!}
              billingCycle={billingCycle}
              onBillingCycleChange={setBillingCycle}
            />
          ) : (
            <OrderCheckout initialItems={orderItems} />
          )}
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
