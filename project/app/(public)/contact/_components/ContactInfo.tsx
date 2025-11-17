import React from 'react';
import { Clock, Mail, MapPin, Phone, Info } from "lucide-react";
import { Badge } from '@/shared/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';

const CONTACT_INFO = {
  ADDRESS: {
    street: "479 O'Hagan Dr",
    city: "Crown Point, IN 46307",
  },
  PHONE: {
    number: "(219) 213-9100",
    href: "tel:+2192139100",
  },
  EMAIL: {
    address: "support@acme.com",
    href: "mailto:support@acme.com",
  },
  HOURS: "8 AM - 8 PM CST",
} as const;

const CONTACT_CARDS = [
  {
    id: "address",
    icon: MapPin,
    title: "Visit Us",
    content: (
      <>
        <p className="text-lg text-gray-700 font-medium">
          {CONTACT_INFO.ADDRESS.street}
        </p>
        <p className="text-lg text-gray-700">
          {CONTACT_INFO.ADDRESS.city}
        </p>
      </>
    ),
  },
  {
    id: "phone",
    icon: Phone,
    title: "Call Us",
    content: (
      <p className="text-lg">
        <a
          href={CONTACT_INFO.PHONE.href}
          className="text-gray-700 hover:text-teal-600 font-medium transition-colors duration-200"
        >
          {CONTACT_INFO.PHONE.number}
        </a>
      </p>
    ),
  },
  {
    id: "email",
    icon: Mail,
    title: "Email Us",
    content: (
      <p className="text-lg">
        <a
          href={CONTACT_INFO.EMAIL.href}
          className="text-gray-700 hover:text-teal-600 font-medium transition-colors duration-200 break-all"
        >
          {CONTACT_INFO.EMAIL.address}
        </a>
      </p>
    ),
  },
  {
    id: "hours",
    icon: Clock,
    title: "Hours of Operation",
    content: (
      <ul className="space-y-2 text-lg text-gray-700">
        <li className="flex justify-between">
          <span>Monday - Sunday:</span>
          <span className="font-medium">{CONTACT_INFO.HOURS}</span>
        </li>
      </ul>
    ),
  },
] as const;

export default function ContactInfo() {
  return (
    <div>
      <div className="mb-8">
        <Badge variant="outline" className="mb-4 bg-white border-teal-200 text-teal-800">
          <Info className="w-4 h-4 mr-2" />
          Contact Details
        </Badge>
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          Contact Information
        </h2>
        <p className="text-lg text-gray-600 leading-relaxed">
          You can also reach us directly using the contact information
          below. We're here to help!
        </p>
      </div>

      <div className="grid gap-6">
        {CONTACT_CARDS.map(({ id, icon: Icon, title, content }) => (
          <Card key={id} className="group border-0 bg-white shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 will-change-transform">
            <div className="absolute inset-0 bg-gradient-to-br from-teal-50 to-blue-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg will-change-opacity pointer-events-none"></div>
            <CardHeader className="relative pb-2">
              <CardTitle className="flex items-center gap-3">
                <div className="rounded-full bg-gradient-to-r from-teal-100 to-blue-100 p-2">
                  <Icon className="h-5 w-5 text-teal-600" />
                </div>
                {title}
              </CardTitle>
            </CardHeader>
            <CardContent className="relative">
              {content}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
