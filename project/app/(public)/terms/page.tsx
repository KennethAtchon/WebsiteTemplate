import React from "react";
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { Badge } from '@/shared/components/ui/badge';
import { FileText, Scale, AlertTriangle } from "lucide-react";

/**
 * Terms of service page component with hero section and terms content
 * @returns JSX.Element - The complete terms of service page
 */
export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-50/90 via-white/80 to-blue-50/90 py-16 md:py-24">
        <div className="absolute inset-0 bg-white/60"></div>
        <div className="container relative">
          <div className="mx-auto max-w-4xl text-center">
            <Badge variant="secondary" className="bg-teal-100 text-teal-800 hover:bg-teal-200 px-4 py-2 mb-6">
              <Scale className="w-4 h-4 mr-2" />
              Legal Terms
            </Badge>

            <h1 className="text-5xl font-bold tracking-tight text-gray-900 md:text-6xl lg:text-7xl leading-tight">
              Terms of{" "}
              <span className="bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                Service
              </span>
            </h1>

            <p className="mt-6 text-xl text-gray-700 max-w-2xl mx-auto leading-relaxed">
              Please read these terms carefully before using our IV therapy services.
            </p>

            <div className="mt-8 flex items-center justify-center gap-8 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-600" />
                <span>Legal Agreement</span>
              </div>
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-teal-600" />
                <span>Fair Terms</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-teal-600" />
                <span>Important Disclaimers</span>
              </div>
            </div>
          </div>
        </div>
      </section>
      
      <main className="flex-1 bg-gradient-to-br from-gray-50 to-white py-16 md:py-24">
        <div className="container mx-auto max-w-4xl px-6">
          <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12">
          <section className="mb-8">
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              Acceptance of Terms
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              By using our services, you agree to comply with and be bound by
              these Terms of Service. If you do not agree, please do not use our
              services.
            </p>
          </section>
          <section className="mb-8">
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              Use of Services
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              You agree to use our services only for lawful purposes and in a
              way that does not infringe the rights of others or restrict their
              use and enjoyment of the services.
            </p>
          </section>
          <section className="mb-8">
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              User Accounts
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              You are responsible for maintaining the confidentiality of your
              account information and for all activities that occur under your
              account.
            </p>
          </section>
          <section className="mb-8">
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              Intellectual Property
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              All content and materials provided through our services are the
              property of the company or its licensors and are protected by
              intellectual property laws.
            </p>
          </section>
          <section className="mb-8">
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              Limitation of Liability
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              We are not liable for any damages arising from the use or
              inability to use our services, except as required by law.
            </p>
          </section>
          <section className="mb-8">
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              Medical Disclaimer
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              All users of this website are responsible for their own medical
              care, treatment, and oversight. All of the content provided on the
              website, including text, treatments, dosages, outcomes, charts,
              profiles, graphics, photographs, images, advice, messages, and
              forum postings, are for informational purposes only and DOES NOT
              CONSTITUTE THE PROVIDING OF MEDICAL ADVICE and is not intended to
              be a substitute for independent professional medical judgment,
              advice, diagnosis, or treatment. You understand and acknowledge
              that you should always seek the advice of your physician or other
              qualified health provider with any questions or concerns you may
              have regarding your health. You also understand and acknowledge
              that you should never disregard or delay seeking medical advice
              relating to treatment or standard of care because of information
              contained in or transmitted through the website. Medical
              information changes constantly. Therefore the information on this
              website or on the linked websites should not be considered
              current, complete or exhaustive, nor should you rely on such
              information to recommend a course of treatment for you or any
              other individual. Reliance on any information provided on this
              website or any linked websites is solely at your own risk.
            </p>
          </section>
          <section>
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              Contact Us
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              If you have any questions about these Terms of Service, please
              contact us at support@acme.com.
            </p>
          </section>
          </div>
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
