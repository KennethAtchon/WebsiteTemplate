import React from "react";
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { Badge } from '@/shared/components/ui/badge';
import { Shield, Lock, Eye } from "lucide-react";

/**
 * Privacy policy page component with hero section and policy content
 * @returns JSX.Element - The complete privacy policy page
 */
export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-50/90 via-white/80 to-blue-50/90 py-16 md:py-24">
        <div className="absolute inset-0 bg-white/60"></div>
        <div className="container relative">
          <div className="mx-auto max-w-4xl text-center">
            <Badge variant="secondary" className="bg-teal-100 text-teal-800 hover:bg-teal-200 px-4 py-2 mb-6">
              <Shield className="w-4 h-4 mr-2" />
              Privacy & Security
            </Badge>

            <h1 className="text-5xl font-bold tracking-tight text-gray-900 md:text-6xl lg:text-7xl leading-tight">
              Privacy{" "}
              <span className="bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                Policy
              </span>
            </h1>

            <p className="mt-6 text-xl text-gray-700 max-w-2xl mx-auto leading-relaxed">
              Your privacy is important to us. Learn how we protect and handle your personal information.
            </p>

            <div className="mt-8 flex items-center justify-center gap-8 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-teal-600" />
                <span>Secure Data</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-teal-600" />
                <span>Protected Information</span>
              </div>
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-teal-600" />
                <span>Transparent Practices</span>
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
              Introduction
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              We value your privacy and are committed to protecting your
              personal information. This Privacy Policy explains how we collect,
              use, and safeguard your data when you use our services.
            </p>
          </section>
          <section className="mb-8">
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              Information We Collect
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              We may collect personal information such as your name, email
              address, and payment details when you use our services. We also
              collect non-personal information such as browser type and usage
              data.
            </p>
          </section>
          <section className="mb-8">
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              How We Use Your Information
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              Your information is used to provide and improve our services,
              process transactions, communicate with you, and comply with legal
              obligations.
            </p>
          </section>
          <section className="mb-8">
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              Data Security
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              We implement appropriate security measures to protect your data
              from unauthorized access, alteration, disclosure, or destruction.
            </p>
          </section>
          <section className="mb-8">
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              Your Rights
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              You have the right to access, correct, or delete your personal
              information. You may also opt out of certain communications.
            </p>
          </section>
          <section>
            <h2 className="text-3xl font-semibold mb-4 text-gray-900">
              Contact Us
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed">
              If you have any questions about this Privacy Policy, please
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
