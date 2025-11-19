"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Check } from "lucide-react";

// Constants
const COMPONENT_NAME = "WhatHappensNext";

const LABELS = {
  title: "What Happens Next?",
} as const;

const STEPS = [
  {
    title: "Appointment Scheduling",
    description: "After completing your order, you'll be redirected to our booking system to select a date and time.",
  },
  {
    title: "Confirmation",
    description: "You'll receive a confirmation email with your appointment details.",
  },
  {
    title: "Arrival",
    description: "Arrive 15 minutes before your appointment for a brief consultation with our medical team.",
  },
] as const;

export default function WhatHappensNext() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{LABELS.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-4">
          {STEPS.map((step, index) => (
            <li key={index} className="flex items-start gap-3">
              <div className="rounded-full bg-teal-100 p-1">
                <Check className="h-4 w-4 text-teal-600" />
              </div>
              <div className="flex-1">
                <h4 className="font-medium">{step.title}</h4>
                <p className="text-sm text-gray-600">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
