"use client";

import { useState, useEffect } from "react";
import type { CartItem } from '@/shared/components/layout/cart-context';
import { useCart } from '@/shared/components/layout/cart-context';
import Link from "next/link";
import { ArrowLeft, Calendar, Shield, CreditCard, CheckCircle } from "lucide-react";
import { Button } from '@/shared/components/ui/button';
import { Badge } from '@/shared/components/ui/badge';
import { Label } from '@/shared/components/ui/label';
import { Checkbox } from '@/shared/components/ui/checkbox';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import OrderSummary from "@/app/(customer)/checkout/_components/OrderSummary";
import ContactInformationForm from "@/app/(customer)/checkout/_components/ContactInformationForm";
import AddressInformationForm from "@/app/(customer)/checkout/_components/AddressInformationForm";
import AdditionalInformationForm from "@/app/(customer)/checkout/_components/AdditionalInformationForm";
import WhatHappensNext from "@/app/(customer)/checkout/_components/WhatHappensNext";
import NeedAssistance from "@/app/(customer)/checkout/_components/NeedAssistance";
import ConfirmationDialog from "@/app/(customer)/checkout/_components/ConfirmationDialog";
import ProcessingScreen from "@/app/(customer)/checkout/_components/ProcessingScreen";
import AuthGate from '@/features/auth/components/auth-gate';
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { checkoutValidationSchema } from '@/shared/utils/checkout-validation';
import { debugLog } from '@/shared/utils/debug';

/**
 * Checkout page component with form handling and order processing
 * @returns JSX.Element - The checkout page component
 */
export default function CheckoutPage() {
  // Use cart context for cart items
  const { cartItems, getProductDetails, isAuthenticated, userId } = useCart();
  const { authenticatedFetch } = useAuthenticatedFetch();
  const [showConfirmation, setShowConfirmation] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isLoadingUserData, setIsLoadingUserData] = useState<boolean>(true);
  const [isOAuthUser, setIsOAuthUser] = useState<boolean>(false);
  const [showProcessing, setShowProcessing] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zip: "",
    notes: "",
    contactMethod: "email",
    agreeToTerms: false,
  });

  // Prefill form data for authenticated users and check for existing consent
  useEffect(() => {
    async function loadUserData() {
      if (!isAuthenticated) {
        setIsLoadingUserData(false);
        return;
      }

      try {
        // Load user profile
        const profileResponse = await authenticatedFetch('/api/customer/profile');
        if (profileResponse.ok) {
          const data = await profileResponse.json();
          const profile = data.profile;
          setIsOAuthUser(data.isOAuthUser || false);

          // Use the full name from profile or default to "User" if not available
          const fullName = profile.name?.trim() || 'User';

          // Parse address if available
          const addressParts = { address: '', city: '', state: '', zip: '' };
          if (profile.address) {
            const addressStr = profile.address;
            // Simple parsing - assumes format: "address, city, state zip"
            const parts = addressStr.split(',').map((p: string) => p.trim());
            if (parts.length >= 3) {
              addressParts.address = parts[0];
              addressParts.city = parts[1];
              const stateZip = parts[2].split(' ');
              if (stateZip.length >= 2) {
                addressParts.state = stateZip[0];
                addressParts.zip = stateZip.slice(1).join(' ');
              }
            }
          }

          // Get preferred contact method
          const preferredContact = 'email';

          // Extract notes
          const existingNotes = profile.notes || '';

          debugLog.info('Loading user profile for checkout', {
            service: 'checkout',
            operation: 'loadUserData',
            hasProfile: !!profile,
          });

          setFormData(prevData => ({
            ...prevData,
            name: fullName,
            email: profile.email || '',
            phone: profile.phone || '',
            address: addressParts.address,
            city: addressParts.city,
            state: addressParts.state,
            zip: addressParts.zip,
            notes: existingNotes,
            contactMethod: preferredContact,
          }));
        }

      } catch (error) {
        debugLog.error('Error loading user data', {
          service: 'checkout',
          operation: 'loadUserData'
        }, error);
      } finally {
        setIsLoadingUserData(false);
      }
    }

    loadUserData();
  }, [isAuthenticated]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const target = e.target as HTMLInputElement;
    const { name, value, type, checked } = target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleRadioChange = (value: string) => {
    setFormData({
      ...formData,
      contactMethod: value,
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // Validate the form data
    try {
      checkoutValidationSchema.parse(formData);
      setShowConfirmation(true);
    } catch (error) {
      debugLog.error('Form validation failed', {
        service: 'checkout',
        operation: 'handleSubmit'
      }, error);
      alert('Please check your form data and fix any errors before proceeding.');
    }
  };

  const handleConfirmSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (!isAuthenticated || !userId) {
      alert("You must be signed in to complete this order.");
      setIsSubmitting(false);
      return;
    }

    // Handle informal order (no items in cart) - redirect to booking page
    if (cartItems.length === 0) {
      try {
        // Update customer profile before redirecting
        const fullAddress = `${formData.address}, ${formData.city}, ${formData.state} ${formData.zip}`.trim();

        await authenticatedFetch("/api/customer/profile", {
          method: "PUT",
          body: JSON.stringify({
            name: formData.name,
            phone: formData.phone,
            address: fullAddress,
            notes: formData.notes || null,
          }),
        });
      } catch (error) {
        debugLog.error('Failed to update profile', {
          service: 'checkout',
          operation: 'updateProfile'
        }, error);
      }

      // Close confirmation dialog and redirect to booking page
      setShowConfirmation(false);
      setIsSubmitting(false);
      window.location.href = "/booking";
      return;
    }

    try {
      // Update customer profile before processing order
      const fullAddress = `${formData.address}, ${formData.city}, ${formData.state} ${formData.zip}`.trim();

      await authenticatedFetch("/api/customer/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: formData.name,
          phone: formData.phone,
          address: fullAddress,
          medicalInfo: {
            notes: formData.notes || null,
            preferredContactMethod: formData.contactMethod
          },
        }),
      });

      // Close confirmation dialog and show processing screen
      setShowConfirmation(false);
      setIsSubmitting(false);
      setShowProcessing(true);

    } catch (error) {
      debugLog.error('Error during checkout', {
        service: 'checkout',
        operation: 'handleConfirmSubmit'
      }, error);
      alert("Error during checkout. Please try again.");
      setIsSubmitting(false);
    }
  };

  const handleProcessingComplete = (orderId: string) => {
    debugLog.info('Order created successfully', {
      service: 'checkout',
      operation: 'handleProcessingComplete',
      orderId
    });

    // Redirect to booking page with order ID
    window.location.href = `/booking?order_id=${orderId}`;
  };

  const handleProcessingError = (error: string) => {
    debugLog.error('Order creation failed', {
      service: 'checkout',
      operation: 'handleProcessingError'
    }, { error });

    setShowProcessing(false);
    alert(`Failed to create order: ${error}. Please try again.`);
  };



  return (
    
      <AuthGate requireAuth>
        <div className="flex min-h-screen flex-col">
          <NavBar />
        
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-teal-50/90 via-white/80 to-blue-50/90 py-12 md:py-20">
          <div className="absolute inset-0 bg-white/60"></div>
          <div className="container relative">
            <div className="mx-auto max-w-4xl text-center">
              <Button asChild variant="ghost" size="sm" className="mb-6">
                <Link href="/therapies">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Shopping
                </Link>
              </Button>
              
              <Badge variant="secondary" className="bg-teal-100 text-teal-800 hover:bg-teal-200 px-4 py-2 mb-6">
                <CreditCard className="w-4 h-4 mr-2" />
                Secure Order
              </Badge>
              
              <h1 className="text-4xl font-bold tracking-tight text-gray-900 md:text-5xl lg:text-6xl leading-tight">
                {cartItems.length === 0 ? "Book a " : "Complete Your "}
                <span className="bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                  {cartItems.length === 0 ? "Consultation" : "Order"}
                </span>
              </h1>
              
              <p className="mt-6 text-xl text-gray-700 max-w-2xl mx-auto leading-relaxed">
                {cartItems.length === 0 
                  ? "Share your contact details and we'll help you schedule a consultation to discuss your wellness goals."
                  : "Just a few more details and you'll be all set for your personalized IV therapy session."
                }
              </p>
              
              <div className="mt-8 flex items-center justify-center gap-8 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-teal-600" />
                  <span>Secure Processing</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-teal-600" />
                  <span>Licensed Professionals</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-teal-600" />
                  <span>Flexible Scheduling</span>
                </div>
              </div>
            </div>
          </div>
        </section>
        
        <main className="flex-1 bg-gradient-to-br from-gray-50 to-white py-16 md:py-24">
        <div className="container">

          <div className="grid gap-10 lg:grid-cols-6">
            <div className="lg:col-span-4">
              <div className="bg-white rounded-2xl shadow-xl p-8">
                {isLoadingUserData ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
                    <span className="ml-3 text-gray-600">Loading your information...</span>
                  </div>
                ) : (
                <form onSubmit={handleSubmit} className="space-y-8">
                <ContactInformationForm
                  formData={formData}
                  handleChange={handleChange}
                  handleRadioChange={handleRadioChange}
                  isOAuthUser={isOAuthUser}
                />

                <AddressInformationForm
                  formData={formData}
                  handleChange={handleChange}
                />

                <AdditionalInformationForm
                  formData={formData}
                  handleChange={handleChange}
                />

                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="terms"
                      name="agreeToTerms"
                      checked={formData.agreeToTerms}
                      onCheckedChange={(checked) => {
                        setFormData({
                          ...formData,
                          agreeToTerms: checked === true,
                        });
                      }}
                      required
                    />
                    <Label htmlFor="terms" className="text-base font-normal">
                      I agree to the{" "}
                      <Link
                        href="/terms"
                        className="text-teal-600 hover:underline"
                        target="_blank"
                      >
                        terms and conditions
                      </Link>{" "}
                      and{" "}
                      <Link
                        href="/privacy"
                        className="text-teal-600 hover:underline"
                        target="_blank"
                      >
                        privacy policy
                      </Link>
                      .
                    </Label>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 shadow-lg text-lg font-semibold"
                  disabled={!formData.agreeToTerms}
                >
                  <Calendar className="mr-2 h-5 w-5" />
                  {cartItems.length === 0 ? "Schedule Consultation" : "Review & Confirm Order"}
                </Button>
                </form>
                )}
              </div>
            </div>

            <div className="lg:col-span-2">
              <div className="space-y-6">
                <OrderSummary />
                <WhatHappensNext />
                <NeedAssistance />
              </div>
            </div>
          </div>
        </div>
      </main>
      <FooterCustom />
      
      <ConfirmationDialog
        open={showConfirmation}
        onOpenChange={setShowConfirmation}
        onConfirm={() => handleConfirmSubmit({ preventDefault: () => {} } as React.FormEvent<HTMLFormElement>)}
        formData={formData}
        cartItems={cartItems}
        getProductDetails={getProductDetails}
        isSubmitting={isSubmitting}
      />


      {showProcessing && (
        <ProcessingScreen
          customerData={{
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            address: formData.address,
            city: formData.city,
            state: formData.state,
            zip: formData.zip,
            notes: formData.notes,
            contactMethod: formData.contactMethod,
          }}
          cartItems={cartItems}
          onComplete={handleProcessingComplete}
          onError={handleProcessingError}
        />
      )}
      </div>
    </AuthGate>

  );
}
