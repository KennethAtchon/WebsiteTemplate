"use client";

import { useState } from "react";
import ContactForm from "./ContactForm";
import ContactInfo from "./ContactInfo";
import BookAppointmentCTA from "./BookAppointmentCTA";
import ThankYouDialog from "./ThankYouDialog";

export default function ContactPageClient() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const handleFormSuccess = () => setIsModalOpen(true);

  return (
    <>
      <section className="bg-gradient-to-br from-gray-50 to-white py-16 md:py-24">
        <div className="container">
          <div className="grid gap-12 lg:grid-cols-2 max-w-6xl mx-auto">
            <ContactForm onSuccess={handleFormSuccess} />
            <ContactInfo />
          </div>
        </div>
      </section>
      <BookAppointmentCTA />
      <ThankYouDialog isOpen={isModalOpen} onOpenChange={setIsModalOpen} />
    </>
  );
}