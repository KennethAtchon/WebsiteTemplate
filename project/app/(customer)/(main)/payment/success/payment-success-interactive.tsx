/**
 * Payment Success Interactive Component - Client Component
 *
 * Handles interactive parts of payment success page: URL parameter parsing and conditional rendering
 */

"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { OrderCreator } from "@/features/payments/components/success/order-creator";
import { SubscriptionSuccess } from "@/features/payments/components/success/subscription-success";
import { OrderSuccess } from "@/features/payments/components/success/order-success";

export function PaymentSuccessInteractive() {
  const searchParams = useSearchParams();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [paymentType, setPaymentType] = useState<
    "subscription" | "order" | null
  >(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    const id = searchParams.get("session_id");
    const type = searchParams.get("type");
    const oid = searchParams.get("order_id");

    setSessionId(id);
    setPaymentType(type === "subscription" ? "subscription" : "order");
    setOrderId(oid);
  }, [searchParams]);

  // Show OrderCreator for one-time orders if we don't have an order_id yet
  const needsOrderCreation = paymentType === "order" && sessionId && !orderId;

  return (
    <div className="mx-auto max-w-2xl">
      {/* Order Creator for one-time purchases */}
      {needsOrderCreation && <OrderCreator sessionId={sessionId} />}

      {/* Render appropriate success component only when not creating order */}
      {!needsOrderCreation && (
        <>
          {paymentType === "subscription" ? (
            <SubscriptionSuccess sessionId={sessionId} />
          ) : (
            <OrderSuccess sessionId={sessionId} orderId={orderId} />
          )}
        </>
      )}
    </div>
  );
}
