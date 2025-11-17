"use client";

import { useMemo, memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Info, ShoppingBag, Package, DollarSign } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { useCart } from "@/shared/components/layout/cart-context";
import { debugLog } from "@/shared/utils/debug";

// Constants
const COMPONENT_NAME = "OrderSummary";
const DEFAULT_DURATION = "30-45 min";

const LABELS = {
  title: "Order Summary",
  viewCartItems: "View Cart Items",
  subtotal: "Subtotal",
  serviceFee: "Service Fee",
  serviceFeeValue: "Free",
  total: "Total",
  noItemsTitle: "No Items Selected",
  noItemsDescription: "You can still book a consultation and our team will help you select the right therapy during your appointment.",
  browseTherapies: "Browse Therapies",
  item: "item",
  items: "items",
  noItems: "No items",
  benefits: {
    freeConsultation: "✓ Free consultation included",
    licensedProfessionals: "✓ Licensed medical professionals",
  },
} as const;

const PATHS = {
  therapies: "/therapies",
  placeholder: "/placeholder.svg",
} as const;

const IMAGE_DIMENSIONS = {
  width: 50,
  height: 50,
} as const;

const OrderSummary = memo(function OrderSummary() {
  debugLog.debug("📋 OrderSummary rendered", { component: COMPONENT_NAME });

  const { cartItems, subtotal, loadingTherapies, getProductDetails } =
    useCart();

  const detailedCartItems = useMemo(() => {
    debugLog.debug("🔄 detailedCartItems recalculated in OrderSummary", {
      component: COMPONENT_NAME,
      cartItemsLength: cartItems?.length || 0,
      loadingTherapies
    });

    if (loadingTherapies || !cartItems) {
      return [];
    }
    return cartItems
      .map((item) => {
        const therapy = getProductDetails(item.id);
        if (!therapy) return null;
        return { ...therapy, quantity: item.quantity }; // Include quantity from cart
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [cartItems, getProductDetails, loadingTherapies]);

  if (loadingTherapies || !cartItems) {
    return null;
  }

  return (
    <Card className="border-0 bg-white shadow-xl">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-gradient-to-r from-teal-100 to-blue-100 p-2">
            <ShoppingBag className="h-5 w-5 text-teal-600" />
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-gray-900">{LABELS.title}</CardTitle>
            <Badge variant="outline" className="mt-1 bg-teal-50 text-teal-700 border-teal-200">
              {cartItems.length > 0
                ? `${cartItems.reduce((total, item) => total + item.quantity, 0)} ${cartItems.reduce((total, item) => total + item.quantity, 0) > 1 ? LABELS.items : LABELS.item}`
                : LABELS.noItems}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {detailedCartItems.length > 0 ? (
          <>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="items">
                <AccordionTrigger>{LABELS.viewCartItems}</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    {detailedCartItems.map((item) => {
                      const quantity = item.quantity; // Now included in detailedCartItems
                      return (
                      <div key={item.id} className="flex items-start gap-4 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                        <div className="relative">
                          <Image
                            src={item.image || PATHS.placeholder}
                            alt={item.name}
                            width={IMAGE_DIMENSIONS.width}
                            height={IMAGE_DIMENSIONS.height}
                            className="rounded-lg object-contain"
                            unoptimized
                          />
                          <Badge className="absolute -top-2 -right-2 bg-teal-600 text-white text-xs px-1.5 py-0.5">
                            {quantity}
                          </Badge>
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900">{item.name}</h4>
                          <p className="text-sm text-gray-600 flex items-center gap-1">
                            <Package className="w-3 h-3" />
                            {item.duration || DEFAULT_DURATION}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-teal-600">${item.price.toString()}</p>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <div className="border-t border-gray-200 pt-6 space-y-4">
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-700">{LABELS.subtotal}</span>
                <span className="font-semibold">${subtotal}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-700">{LABELS.serviceFee}</span>
                <span className="font-semibold text-green-600">{LABELS.serviceFeeValue}</span>
              </div>
              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-teal-600" />
                    {LABELS.total}
                  </span>
                  <span className="text-2xl font-bold text-teal-600">${subtotal}</span>
                </div>
              </div>
              <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                <p className="text-sm text-green-700 font-medium">{LABELS.benefits.freeConsultation}</p>
                <p className="text-sm text-green-700">{LABELS.benefits.licensedProfessionals}</p>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="rounded-full bg-gradient-to-r from-teal-100 to-blue-100 p-4 mb-4">
              <Info className="h-8 w-8 text-teal-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{LABELS.noItemsTitle}</h3>
            <p className="text-gray-600 leading-relaxed mb-6">
              {LABELS.noItemsDescription}
            </p>
            <Button asChild variant="outline" size="lg" className="border-teal-200 text-teal-700 hover:bg-teal-50">
              <Link href={PATHS.therapies}>
                <Package className="w-4 h-4 mr-2" />
                {LABELS.browseTherapies}
              </Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
});

export default OrderSummary;
