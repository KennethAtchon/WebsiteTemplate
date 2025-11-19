"use client";

import { memo } from "react";
import { Info, ShoppingBag, DollarSign } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";

// Constants
const COMPONENT_NAME = "OrderSummary";

const LABELS = {
  title: "Order Summary",
  subtotal: "Subtotal",
  serviceFee: "Service Fee",
  serviceFeeValue: "Free",
  total: "Total",
  noItemsTitle: "Ready to Book",
  noItemsDescription: "You can proceed with booking a consultation and our team will help you during your appointment.",
  benefits: {
    freeConsultation: "✓ Free consultation included",
    licensedProfessionals: "✓ Licensed medical professionals",
  },
} as const;

const OrderSummary = memo(function OrderSummary() {
  return (
    <Card className="border-0 bg-white shadow-xl">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-gradient-to-r from-teal-100 to-blue-100 p-2">
            <ShoppingBag className="h-5 w-5 text-teal-600" />
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-gray-900">{LABELS.title}</CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="rounded-full bg-gradient-to-r from-teal-100 to-blue-100 p-4 mb-4">
            <Info className="h-8 w-8 text-teal-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{LABELS.noItemsTitle}</h3>
          <p className="text-gray-600 leading-relaxed mb-6">
            {LABELS.noItemsDescription}
          </p>
        </div>

        <div className="border-t border-gray-200 pt-6 space-y-4">
          <div className="flex justify-between items-center py-2">
            <span className="text-gray-700">{LABELS.subtotal}</span>
            <span className="font-semibold">$0.00</span>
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
              <span className="text-2xl font-bold text-teal-600">$0.00</span>
            </div>
          </div>
          <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
            <p className="text-sm text-green-700 font-medium">{LABELS.benefits.freeConsultation}</p>
            <p className="text-sm text-green-700">{LABELS.benefits.licensedProfessionals}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

export default OrderSummary;
