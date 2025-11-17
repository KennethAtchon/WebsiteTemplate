"use client";

import { useMemo } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Separator } from "@/shared/components/ui/separator";
import { Package } from "lucide-react";
import type { CartItem } from "@/shared/components/layout/cart-context";
import { TherapyData } from "@/app/admin/orders/_components/helper/therapy-data";

// Constants
const COMPONENT_NAME = "ConfirmationDialog";

const LABELS = {
  title: "Confirm Your Information",
  description: "Please review your information before proceeding to appointment scheduling. You'll be redirected to schedule your appointment after confirmation.",
  sections: {
    personalInfo: "Personal Information",
    serviceAddress: "Service Address",
    selectedTherapies: "Selected Therapies",
    medicalNotes: "Medical Notes",
    nextSteps: "What Happens Next?",
  },
  fields: {
    name: "Name:",
    email: "Email:",
    phone: "Phone:",
    preferredContact: "Preferred Contact:",
    quantity: "Quantity:",
    total: "Total:",
  },
  buttons: {
    goBack: "Go Back & Edit",
    processing: "Processing...",
    confirm: "Confirm & Schedule Appointment",
  },
} as const;

const NEXT_STEPS = [
  "Your order will be created and saved",
  "You'll receive a confirmation email with order details",
  "You'll be redirected to schedule your appointment",
  "We'll contact you to confirm your appointment and arrange payment",
] as const;

interface ConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  formData: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    zip: string;
    notes: string;
    contactMethod: string;
  };
  cartItems: CartItem[];
  getProductDetails: (id: string) => TherapyData | undefined;
  isSubmitting: boolean;
}

export default function ConfirmationDialog({
  open,
  onOpenChange,
  onConfirm,
  formData,
  cartItems,
  getProductDetails,
  isSubmitting,
}: ConfirmationDialogProps) {
  // Memoize cart items with product details to prevent repeated getProductDetails calls
  const cartItemsWithDetails = useMemo(() => {
    return cartItems.map(item => ({
      ...item,
      product: getProductDetails(item.id)
    }));
  }, [cartItems, getProductDetails]);

  // Memoize total amount calculation
  const totalAmount = useMemo(() => {
    return cartItemsWithDetails.reduce((sum, item) => {
      return sum + (item.product ? parseFloat(item.product.price.toString()) * item.quantity : 0);
    }, 0);
  }, [cartItemsWithDetails]);

  const fullAddress = `${formData.address}, ${formData.city}, ${formData.state} ${formData.zip}`;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="rounded-full bg-gradient-to-r from-teal-100 to-blue-100 p-2">
              <Package className="h-5 w-5 text-teal-600" />
            </div>
            <AlertDialogTitle className="text-2xl font-bold text-gray-900">
              {LABELS.title}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-lg text-gray-600 leading-relaxed">
            {LABELS.description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-6">
          {/* Personal Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-bold text-lg mb-4 text-gray-900">{LABELS.sections.personalInfo}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="bg-white p-3 rounded-lg">
                <span className="font-medium text-gray-600">{LABELS.fields.name}</span>
                <p className="text-gray-900 font-medium">{formData.name}</p>
              </div>
              <div className="bg-white p-3 rounded-lg">
                <span className="font-medium text-gray-600">{LABELS.fields.email}</span>
                <p className="text-gray-900 font-medium">{formData.email}</p>
              </div>
              <div className="bg-white p-3 rounded-lg">
                <span className="font-medium text-gray-600">{LABELS.fields.phone}</span>
                <p className="text-gray-900 font-medium">{formData.phone}</p>
              </div>
              <div className="bg-white p-3 rounded-lg">
                <span className="font-medium text-gray-600">{LABELS.fields.preferredContact}</span>
                <p className="text-gray-900 font-medium capitalize">{formData.contactMethod}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Address Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-bold text-lg mb-3 text-gray-900">{LABELS.sections.serviceAddress}</h3>
            <div className="bg-white p-3 rounded-lg">
              <p className="text-gray-900 font-medium">{fullAddress}</p>
            </div>
          </div>

          <Separator />

          {/* Selected Therapies */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-bold text-lg mb-4 text-gray-900">{LABELS.sections.selectedTherapies}</h3>
            <div className="space-y-3">
              {cartItemsWithDetails.map((item) => {
                if (!item.product) return null;
                return (
                  <div key={item.id} className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                    <div>
                      <h4 className="font-semibold text-gray-900">{item.product.name}</h4>
                      <p className="text-sm text-gray-600">
                        {LABELS.fields.quantity} {item.quantity} × ${parseFloat(item.product.price.toString()).toFixed(2)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-teal-600">
                        ${(parseFloat(item.product.price.toString()) * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between items-center pt-4 mt-4 border-t border-gray-300">
              <span className="text-xl font-bold text-gray-900">{LABELS.fields.total}</span>
              <span className="text-2xl font-bold text-teal-600">
                ${parseFloat(totalAmount.toFixed(2))}
              </span>
            </div>
          </div>

          <Separator />

          {/* Medical Notes */}
          {formData.notes && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-bold text-lg mb-3 text-gray-900">{LABELS.sections.medicalNotes}</h3>
              <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                <p className="text-blue-900 font-medium">{formData.notes}</p>
              </div>
            </div>
          )}

          {/* Next Steps */}
          <div className="bg-gradient-to-r from-teal-50 to-blue-50 border-2 border-teal-100 p-6 rounded-lg">
            <h3 className="font-bold text-lg mb-4 text-gray-900">{LABELS.sections.nextSteps}</h3>
            <ol className="text-sm space-y-2 list-decimal list-inside text-gray-700">
              {NEXT_STEPS.map((step, index) => (
                <li key={index} className="font-medium">{step}</li>
              ))}
            </ol>
          </div>
        </div>

        <AlertDialogFooter className="gap-3">
          <AlertDialogCancel 
            disabled={isSubmitting}
            className="border-2 border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold"
          >
            {LABELS.buttons.goBack}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isSubmitting}
            className="bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white font-bold px-6 py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
          >
            {isSubmitting ? LABELS.buttons.processing : LABELS.buttons.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}