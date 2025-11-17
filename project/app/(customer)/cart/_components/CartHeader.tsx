import React, { memo } from "react";
import { Badge } from "@/shared/components/ui/badge";
import { ShoppingCart, Package } from "lucide-react";

// Constants
const LABELS = {
  shoppingCart: "Shopping Cart",
  reviewAndBook: "Review & Book",
  cartTitle: "Cart",
  emptyCartMessage: "Your cart is currently empty. Browse our popular therapies below or search for specific treatments to get started on your wellness journey.",
  reviewMessage: "Review your selected treatments before proceeding to booking your appointment.",
  features: {
    secureCheckout: "Secure Checkout",
    inHomeService: "In-Home Service",
    licensedProfessionals: "Licensed Professionals",
  },
} as const;

interface CartHeaderProps {
  cartIsEmpty: boolean;
}

const CartHeader: React.FC<CartHeaderProps> = memo(function CartHeader({ cartIsEmpty }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-teal-50/90 via-white/80 to-blue-50/90 py-16 md:py-24">
      <div className="absolute inset-0 bg-white/60"></div>
      <div className="container relative">
        <div className="mx-auto max-w-4xl text-center">
          <Badge variant="secondary" className="bg-teal-100 text-teal-800 hover:bg-teal-200 px-4 py-2 mb-6">
            {cartIsEmpty ? (
              <>
                <Package className="w-4 h-4 mr-2" />
                {LABELS.shoppingCart}
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4 mr-2" />
                {LABELS.reviewAndBook}
              </>
            )}
          </Badge>

          <h1 className="text-5xl font-bold tracking-tight text-gray-900 md:text-6xl lg:text-7xl leading-tight">
            Your{" "}
            <span className="bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
              {LABELS.cartTitle}
            </span>
          </h1>

          {cartIsEmpty ? (
            <p className="mt-6 text-xl text-gray-700 max-w-2xl mx-auto leading-relaxed">
              {LABELS.emptyCartMessage}
            </p>
          ) : (
            <div>
              <p className="mt-6 text-xl text-gray-700 max-w-2xl mx-auto leading-relaxed">
                {LABELS.reviewMessage}
              </p>
              <div className="mt-8 flex items-center justify-center gap-8 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-teal-600 rounded-full"></div>
                  <span>{LABELS.features.secureCheckout}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-teal-600 rounded-full"></div>
                  <span>{LABELS.features.inHomeService}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-teal-600 rounded-full"></div>
                  <span>{LABELS.features.licensedProfessionals}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
});

export default CartHeader;
