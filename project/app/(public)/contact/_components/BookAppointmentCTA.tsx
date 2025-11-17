import React from "react";
import Link from "next/link";
import { Button } from "@/shared/components/ui/button";
import { Calendar, ArrowRight, Phone } from "lucide-react";

// Constants
const COMPONENT_NAME = "BookAppointmentCTA";

const DEFAULT_PROPS = {
  title: "Ready to Book an Appointment?",
  description: "Schedule your IV therapy session today and take the first step toward improved wellness.",
  buttonText: "Book Now",
  buttonHref: "/checkout",
} as const;

const LABELS = {
  callButton: "Call Now",
  features: {
    sameDayAvailability: "Same Day Availability",
    licensedProfessionals: "Licensed Professionals",
    inHomeService: "In-Home Service",
  },
} as const;

const CONTACT_INFO = {
  phoneHref: "tel:+2192139100",
} as const;

const HIGHLIGHT_WORD = "Appointment?";

interface BookAppointmentCTAProps {
  title?: string;
  description?: string;
  buttonText?: string;
  buttonHref?: string;
}

export default function BookAppointmentCTA({
  title = DEFAULT_PROPS.title,
  description = DEFAULT_PROPS.description,
  buttonText = DEFAULT_PROPS.buttonText,
  buttonHref = DEFAULT_PROPS.buttonHref,
}: BookAppointmentCTAProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-teal-600 via-teal-700 to-blue-800 py-16 md:py-24">
      <div className="absolute inset-0 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.white/0.1),transparent)] opacity-20"></div>
      <div className="absolute inset-y-0 right-1/2 -z-10 mr-16 w-[200%] origin-bottom-left skew-x-[-30deg] bg-white/5 shadow-xl shadow-teal-800/10 ring-1 ring-inset ring-white/10"></div>
      
      <div className="container relative">
        <div className="flex flex-col items-center text-center">
          <div className="mb-6 rounded-full bg-white/10 p-4">
            <Calendar className="h-8 w-8 text-white" />
          </div>
          
          <h2 className="text-4xl font-bold text-white md:text-5xl mb-6 leading-tight">
            {title.split(" ").map((word, index) =>
              word === HIGHLIGHT_WORD ? (
                <span key={index} className="bg-gradient-to-r from-white to-teal-100 bg-clip-text text-transparent">
                  {word}
                </span>
              ) : word + " "
            )}
          </h2>

          <p className="mt-4 max-w-3xl text-xl text-white/90 leading-relaxed">
            {description}
          </p>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="bg-white text-teal-700 hover:bg-gray-50 shadow-lg px-8 text-lg font-semibold"
            >
              <Link href={buttonHref}>
                <Calendar className="mr-2 h-5 w-5" />
                {buttonText}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-2 border-white hover:text-teal-700 hover:bg-white px-8 text-lg font-semibold"
            >
              <Link href={CONTACT_INFO.phoneHref}>
                <Phone className="mr-2 h-5 w-5" />
                {LABELS.callButton}
              </Link>
            </Button>
          </div>

          <div className="mt-8 flex items-center justify-center gap-8 text-sm text-white/70">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-white/50 rounded-full"></div>
              <span>{LABELS.features.sameDayAvailability}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-white/50 rounded-full"></div>
              <span>{LABELS.features.licensedProfessionals}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-white/50 rounded-full"></div>
              <span>{LABELS.features.inHomeService}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
