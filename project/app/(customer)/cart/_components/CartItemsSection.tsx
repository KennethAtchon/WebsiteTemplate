import React, { memo, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Card, CardContent } from "@/shared/components/ui/card";
import { ArrowRight, Trash2, ShoppingBag, Calendar, Clock } from "lucide-react";
import { useCart } from "@/shared/components/layout/cart-context";
import { debugLog } from "@/shared/utils/debug";

import { Therapy } from "../types";

// Constants
const COMPONENT_NAMES = {
  cartItemCard: "CartItemCard",
  cartItemsSection: "CartItemsSection",
} as const;

const LABELS = {
  popular: "Popular",
  item: "Item",
  items: "Items",
  itemsInCart: "Items in Your Cart",
  orderSummary: "Order Summary",
  serviceFee: "Service Fee",
  total: "Total",
  proceedToBooking: "Proceed to Booking",
  continueShopping: "Continue Shopping",
  freeConsultation: "Free consultation included",
  licensedProfessionals: "Licensed medical professionals",
} as const;

const PATHS = {
  checkout: "/checkout",
  therapies: "/therapies",
  placeholder: "/placeholder.svg",
} as const;

const DURATIONS = {
  default: "30-45 min",
} as const;

interface CartItemsSectionProps {
  cartItems: Therapy[];
}

// Memoized individual cart item to prevent unnecessary rerenders
const CartItemCard = memo(function CartItemCard({ 
  item, 
  onRemove 
}: { 
  item: Therapy;
  onRemove: (id: string) => void;
}) {
  debugLog.debug("🎯 CartItemCard rendered", {
    component: COMPONENT_NAMES.cartItemCard,
    itemId: item.id,
    itemName: item.name,
  });
  return (
    <Card
      className="group relative overflow-hidden border-0 bg-white shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-teal-50 to-blue-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      
      <CardContent className="relative p-0">
        <div className="flex flex-col md:flex-row">
          <div className="w-full md:w-1/3 lg:w-1/4">
            <div className="aspect-video overflow-hidden">
              <Image
                src={item.image || PATHS.placeholder}
                alt={item.name}
                width={300}
                height={200}
                className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-500"
                unoptimized
              />
            </div>
          </div>
          
          <div className="flex flex-1 flex-col p-6">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{item.name}</h3>
                {item.popular && (
                  <Badge className="bg-gradient-to-r from-teal-600 to-teal-700 text-white">
                    {LABELS.popular}
                  </Badge>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full p-2"
                onClick={() => onRemove(item.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            
            <p className="text-gray-700 leading-relaxed mb-4">{item.description}</p>
            
            <div className="mt-auto flex items-center justify-between">
              <p className="text-2xl font-bold text-teal-600">
                ${item.price.toString()}
              </p>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Clock className="w-4 h-4" />
                {item.duration ? `${item.duration} min` : DURATIONS.default}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
      
      <div className="absolute -top-2 -right-2 w-6 h-6 bg-teal-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
    </Card>
  );
});

const CartItemsSection: React.FC<CartItemsSectionProps> = memo(function CartItemsSection({
  cartItems,
}) {
  debugLog.debug("📄 CartItemsSection rendered", {
    component: COMPONENT_NAMES.cartItemsSection,
    cartItemsLength: cartItems.length,
  });

  const { removeItem, subtotal, itemCount } = useCart();
  
  // Memoize the remove handler to prevent recreation
  const handleRemoveItem = useCallback((id: string) => {
    debugLog.debug("🗑️ removeItem called", {
      component: COMPONENT_NAMES.cartItemsSection,
      itemId: id,
    });
    removeItem(id);
  }, [removeItem]);
  
  // Memoize formatted subtotal to prevent recalculation
  const formattedSubtotal = useMemo(() => {
    const formatted = subtotal.toFixed(2);
    debugLog.debug("💰 formattedSubtotal recalculated", {
      component: COMPONENT_NAMES.cartItemsSection,
      subtotal: formatted,
    });
    return formatted;
  }, [subtotal]);
  
  return (
    <section className="bg-gradient-to-br from-gray-50 to-white py-16 md:py-24">
      <div className="container">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-white border-teal-200 text-teal-800">
                  <ShoppingBag className="w-4 h-4 mr-2" />
                  {itemCount} {itemCount === 1 ? LABELS.item : LABELS.items}
                </Badge>
                <h2 className="text-3xl font-bold text-gray-900">
                  {LABELS.itemsInCart}
                </h2>
              </div>

              <div className="space-y-4">
                {cartItems.map((item) => (
                  <CartItemCard
                    key={item.id}
                    item={item}
                    onRemove={handleRemoveItem}
                  />
                ))}
              </div>
            </div>

            {/* Order Summary */}
            <div className="space-y-6">
              <Card className="sticky top-6 border-0 bg-white shadow-xl">
                <CardContent className="p-8">
                  <h3 className="text-2xl font-bold text-gray-900 mb-6">{LABELS.orderSummary}</h3>
                  
                  <div className="space-y-4 mb-6">
                    <div className="flex items-center justify-between text-lg">
                      <span className="text-gray-700">Items ({itemCount})</span>
                      <span className="font-semibold">${formattedSubtotal}</span>
                    </div>
                    
                    <div className="flex items-center justify-between text-lg">
                      <span className="text-gray-700">{LABELS.serviceFee}</span>
                      <span className="font-semibold">$0</span>
                    </div>
                    
                    <div className="border-t pt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-bold text-gray-900">{LABELS.total}</span>
                        <span className="text-2xl font-bold text-teal-600">
                          ${formattedSubtotal}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <Button asChild size="lg" className="w-full bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 shadow-lg text-lg font-semibold">
                      <Link href={PATHS.checkout}>
                        <Calendar className="mr-2 h-5 w-5" />
                        {LABELS.proceedToBooking}
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </Link>
                    </Button>
                    
                    <Button asChild variant="outline" size="lg" className="w-full border-teal-200 text-teal-700 hover:bg-teal-50 text-lg">
                      <Link href={PATHS.therapies}>
                        <ShoppingBag className="mr-2 h-5 w-5" />
                        {LABELS.continueShopping}
                      </Link>
                    </Button>
                  </div>
                  
                  <div className="mt-6 pt-6 border-t">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>{LABELS.freeConsultation}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 mt-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>{LABELS.licensedProfessionals}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});

export default CartItemsSection;
