/**
 * Contact Info Component - Modern SaaS Design
 *
 * Contact information display component with modern SaaS styling.
 */

import React from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";

const CONTACT_INFO = {
  EMAIL: {
    address: "support@calcpro.com",
    href: "mailto:support@calcpro.com",
  },
  PHONE: {
    number: "(123) 456-7890",
    href: "tel:+1234567890",
  },
  HOURS: "24/7 Email Support",
} as const;

const CONTACT_CARDS = [
  {
    id: "email",
    icon: Mail,
    title: "Email Us",
    content: (
      <p className="text-lg">
        <a
          href={CONTACT_INFO.EMAIL.href}
          className="text-foreground hover:text-primary font-medium transition-colors duration-200 break-all"
        >
          {CONTACT_INFO.EMAIL.address}
        </a>
      </p>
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
          className="text-foreground hover:text-primary font-medium transition-colors duration-200"
        >
          {CONTACT_INFO.PHONE.number}
        </a>
      </p>
    ),
  },
  {
    id: "hours",
    icon: Clock,
    title: "Support Hours",
    content: (
      <p className="text-lg text-muted-foreground">{CONTACT_INFO.HOURS}</p>
    ),
  },
] as const;

export default function ContactInfo() {
  return (
    <div>
      <div className="mb-8">
        <Badge
          variant="outline"
          className="mb-4 bg-primary/10 border-primary/20 text-primary"
        >
          Contact Details
        </Badge>
        <h2 className="text-3xl font-bold mb-4">Contact Information</h2>
        <p className="text-lg text-muted-foreground leading-relaxed">
          Reach out to us directly using the contact information below. We're
          here to help!
        </p>
      </div>

      <div className="grid gap-6">
        {CONTACT_CARDS.map(({ id, icon: Icon, title, content }) => (
          <Card
            key={id}
            className="group border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg"
          >
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-3">
                <div className="rounded-xl bg-primary/10 p-2">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                {title}
              </CardTitle>
            </CardHeader>
            <CardContent>{content}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
