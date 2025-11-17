import React, { memo, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { ShoppingCart, Calendar, Search, Zap, ArrowRight, Heart } from "lucide-react";
import { Input } from "@/shared/components/ui/input";
import PopularTherapies from "./PopularTherapies";

import { Therapy } from "../types";

// Constants
const LABELS = {
  cartEmpty: "Your Cart is Empty",
  cartEmptyDescription: "You haven't added any IV therapies to your cart yet. Start your wellness journey by exploring our premium treatments.",
  browseTherapies: "Browse All Therapies",
  proceedToBooking: "Proceed to Booking",
  mostPopular: "Most Popular",
  popularTherapies: "Popular Therapies",
  viewAll: "View All →",
  searchPlaceholder: "Search for therapies...",
  search: "Search",
  notSureTitle: "Not Sure Which Therapy Is",
  notSureTitleHighlight: "Right For You?",
  notSureDescription: "You can proceed directly to booking and our medical team will help you select the best treatment for your needs during your personalized consultation.",
  features: {
    freeConsultation: "Free Consultation",
    expertGuidance: "Expert Guidance",
    personalizedPlan: "Personalized Plan",
  },
} as const;

const PATHS = {
  therapies: "/therapies",
  checkout: "/checkout",
} as const;

interface EmptyCartSectionProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  popularTherapies: Therapy[];
  addToCart: (therapy: Therapy) => void;
}

const EmptyCartSection: React.FC<EmptyCartSectionProps> = memo(function EmptyCartSection({
  searchTerm,
  setSearchTerm,
  popularTherapies,
  addToCart,
}) {
  // Memoize search handler to prevent input recreations
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  }, [setSearchTerm]);

  return (
    <>
    <section className="bg-gradient-to-br from-gray-50 to-white py-16 md:py-24">
      <div className="container">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-12 flex flex-col items-center">
            <div className="mb-6 rounded-full bg-gradient-to-r from-teal-100 to-blue-100 p-8">
              <ShoppingCart className="h-16 w-16 text-teal-600" />
            </div>
            <h2 className="text-4xl font-bold text-gray-900 md:text-5xl mb-4">
              {LABELS.cartEmpty}
            </h2>
            <p className="text-xl text-gray-600 leading-relaxed max-w-2xl">
              {LABELS.cartEmptyDescription}
            </p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center">
              <Button asChild size="lg" className="bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 shadow-lg text-lg px-8">
                <Link href={PATHS.therapies}>
                  <Zap className="mr-2 h-5 w-5" />
                  {LABELS.browseTherapies}
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="border-teal-200 text-teal-700 hover:bg-teal-50 text-lg px-8">
                <Link href={PATHS.checkout}>
                  <Calendar className="mr-2 h-5 w-5" />
                  {LABELS.proceedToBooking}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="mt-16">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <Badge variant="outline" className="mb-2 bg-white border-teal-200 text-teal-800">
                  <Heart className="w-4 h-4 mr-2" />
                  {LABELS.mostPopular}
                </Badge>
                <h2 className="text-3xl font-bold text-gray-900">
                  {LABELS.popularTherapies}
                </h2>
              </div>
              <Link
                href={PATHS.therapies}
                className="text-lg font-medium text-teal-600 hover:text-teal-700 transition-colors duration-200"
              >
                {LABELS.viewAll}
              </Link>
            </div>

            <div className="relative mb-8 max-w-2xl mx-auto">
              <Search className="absolute left-4 top-4 h-5 w-5 text-gray-400" />
              <Input
                type="search"
                placeholder={LABELS.searchPlaceholder}
                className="pl-12 h-14 text-lg border-2 border-gray-200 focus:border-teal-500 rounded-xl"
                value={searchTerm}
                onChange={handleSearchChange}
              />
              <Button className="absolute right-2 top-2 bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800" asChild>
                <Link
                  href={`${PATHS.therapies}?search=${encodeURIComponent(searchTerm)}`}
                >
                  <Search className="h-4 w-4 mr-2" />
                  {LABELS.search}
                </Link>
              </Button>
            </div>

            <PopularTherapies
              therapies={popularTherapies}
              addToCart={addToCart}
            />
          </div>
        </div>
      </div>
    </section>

    <section className="relative overflow-hidden bg-gradient-to-br from-teal-600 via-teal-700 to-blue-800 py-16 md:py-24">
      <div className="absolute inset-0 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.white/0.1),transparent)] opacity-20"></div>
      <div className="container relative">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 rounded-full bg-white/10 p-4 w-16 h-16 mx-auto flex items-center justify-center">
            <Calendar className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-4xl font-bold text-white md:text-5xl mb-6 leading-tight">
            {LABELS.notSureTitle}{" "}
            <span className="bg-gradient-to-r from-white to-teal-100 bg-clip-text text-transparent">
              {LABELS.notSureTitleHighlight}
            </span>
          </h2>
          <p className="text-xl text-white/90 leading-relaxed max-w-3xl mx-auto">
            {LABELS.notSureDescription}
          </p>
          <div className="mt-10">
            <Button asChild size="lg" className="bg-white text-teal-700 hover:bg-gray-50 shadow-lg text-lg px-8 font-semibold">
              <Link href={PATHS.checkout}>
                <Calendar className="mr-2 h-5 w-5" />
                {LABELS.proceedToBooking}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
          <div className="mt-8 flex items-center justify-center gap-8 text-sm text-white/70">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-white/50 rounded-full"></div>
              <span>{LABELS.features.freeConsultation}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-white/50 rounded-full"></div>
              <span>{LABELS.features.expertGuidance}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-white/50 rounded-full"></div>
              <span>{LABELS.features.personalizedPlan}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
    </>
  );
});

export default EmptyCartSection;
