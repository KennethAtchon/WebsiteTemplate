"use client";

import React, { useState } from "react";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/shared/components/ui/radio-group";
import { Badge } from "@/shared/components/ui/badge";
import { User, Mail, Phone, MessageSquare, AlertCircle, CheckCircle } from "lucide-react";
import { validateField, formatPhoneNumber } from "@/shared/utils/validation/checkout-validation";

// Constants
const COMPONENT_NAME = "ContactInformationForm";

const LABELS = {
  title: "Contact Information",
  stepIndicator: "Step 1 of 3",
  description: "We'll use this information to contact you about your appointment and provide updates on your wellness journey.",
  required: "*",
  fields: {
    fullName: "Full Name",
    email: "Email",
    phone: "Phone",
    preferredContact: "Preferred Contact Method",
  },
  placeholders: {
    name: "Enter your full name",
    email: "your@email.com",
    phone: "(123) 456-7890",
  },
  contactMethodDescription: "How would you like us to reach you for appointment updates?",
  contactMethods: {
    email: "Email",
    phone: "Phone Call",
    text: "Text Message",
  },
} as const;

const FIELD_NAMES = {
  name: "name",
  email: "email",
  phone: "phone",
} as const;

const CONTACT_METHOD_VALUES = {
  email: "email",
  phone: "phone",
  text: "text",
} as const;

const CSS_CLASSES = {
  default: "border-gray-200 focus:border-teal-500",
  error: "border-red-300 focus:border-red-500",
  success: "border-green-300 focus:border-green-500",
} as const;

type ContactInformationFormProps = {
  formData: {
    name: string;
    email: string;
    phone: string;
    contactMethod: string;
  };
  handleChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => void;
  handleRadioChange: (value: string) => void;
  isOAuthUser?: boolean;
};

export default function ContactInformationForm({
  formData,
  handleChange,
  handleRadioChange,
  isOAuthUser = false,
}: ContactInformationFormProps) {
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateAndSetError = (fieldName: string, value: string) => {
    const validation = validateField[fieldName as keyof typeof validateField]?.(value);
    if (validation) {
      setFieldErrors(prev => ({
        ...prev,
        [fieldName]: validation.isValid ? null : validation.error
      }));
    }
  };

  const handleFieldChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    // Skip handling for disabled OAuth email field
    if (name === FIELD_NAMES.email && isOAuthUser) {
      return;
    }

    // Format phone number on change
    let formattedValue = value;
    if (name === FIELD_NAMES.phone) {
      formattedValue = formatPhoneNumber(value);
    }

    // Create a new synthetic event-like object for the parent
    const syntheticEvent = {
      ...e,
      target: {
        ...e.target,
        name,
        value: formattedValue
      }
    } as React.ChangeEvent<HTMLInputElement>;

    // Update the parent form data
    handleChange(syntheticEvent);

    // Validate if field has been touched
    if (touched[name]) {
      validateAndSetError(name, name === FIELD_NAMES.phone ? value : formattedValue);
    }
  };

  const handleFieldBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    // Skip validation for disabled OAuth email field
    if (name === FIELD_NAMES.email && isOAuthUser) {
      return;
    }

    setTouched(prev => ({ ...prev, [name]: true }));
    validateAndSetError(name, value);
  };

  const getFieldIcon = (fieldName: string) => {
    if (!touched[fieldName]) return null;
    const error = fieldErrors[fieldName];
    if (error) {
      return <AlertCircle className="w-4 h-4 text-red-500" />;
    }
    return <CheckCircle className="w-4 h-4 text-green-500" />;
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-gray-100">
        <div className="flex items-center gap-3 mb-4">
          <div className="rounded-full bg-gradient-to-r from-teal-100 to-blue-100 p-3">
            <User className="h-6 w-6 text-teal-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {LABELS.title}
            </h2>
            <Badge variant="outline" className="mt-1 bg-teal-50 text-teal-700 border-teal-200">
              {LABELS.stepIndicator}
            </Badge>
          </div>
        </div>
        <p className="text-lg text-gray-600 leading-relaxed">
          {LABELS.description}
        </p>
      </div>

      <div className="space-y-3">
        <Label htmlFor="name" className="text-base font-medium text-gray-900 flex items-center gap-2">
          {LABELS.fields.fullName} <span className="text-red-500">{LABELS.required}</span>
          {getFieldIcon(FIELD_NAMES.name)}
        </Label>
        <Input
          id="name"
          name="name"
          value={formData.name}
          onChange={handleFieldChange}
          onBlur={handleFieldBlur}
          required
          className={`h-12 text-lg border-2 rounded-lg transition-colors ${
            fieldErrors.name && touched.name
              ? CSS_CLASSES.error
              : !fieldErrors.name && touched.name && formData.name
              ? CSS_CLASSES.success
              : CSS_CLASSES.default
          }`}
          placeholder={LABELS.placeholders.name}
        />
        {fieldErrors.name && touched.name && (
          <p className="text-sm text-red-600 flex items-center gap-1">
            <AlertCircle className="w-4 h-4" />
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          <Label htmlFor="email" className="text-base font-medium text-gray-900 flex items-center gap-2">
            <Mail className="w-4 h-4 text-teal-600" />
            {LABELS.fields.email} <span className="text-red-500">{LABELS.required}</span>
            {getFieldIcon(FIELD_NAMES.email)}
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleFieldChange}
            onBlur={handleFieldBlur}
            required
            disabled={isOAuthUser}
            className={`h-12 text-lg border-2 rounded-lg transition-colors ${
              fieldErrors.email && touched.email
                ? CSS_CLASSES.error
                : !fieldErrors.email && touched.email && formData.email
                ? CSS_CLASSES.success
                : CSS_CLASSES.default
            }`}
            placeholder={LABELS.placeholders.email}
          />
          {isOAuthUser && (
            <p className="text-xs text-muted-foreground">
              Email cannot be changed for Google accounts.
            </p>
          )}
          {fieldErrors.email && touched.email && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {fieldErrors.email}
            </p>
          )}
        </div>
        <div className="space-y-3">
          <Label htmlFor="phone" className="text-base font-medium text-gray-900 flex items-center gap-2">
            <Phone className="w-4 h-4 text-teal-600" />
            {LABELS.fields.phone} <span className="text-red-500">{LABELS.required}</span>
            {getFieldIcon(FIELD_NAMES.phone)}
          </Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleFieldChange}
            onBlur={handleFieldBlur}
            required
            className={`h-12 text-lg border-2 rounded-lg transition-colors ${
              fieldErrors.phone && touched.phone
                ? CSS_CLASSES.error
                : !fieldErrors.phone && touched.phone && formData.phone
                ? CSS_CLASSES.success
                : CSS_CLASSES.default
            }`}
            placeholder={LABELS.placeholders.phone}
          />
          {fieldErrors.phone && touched.phone && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {fieldErrors.phone}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-4 p-6 bg-gray-50 rounded-xl">
        <Label className="text-base font-medium text-gray-900 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-teal-600" />
          {LABELS.fields.preferredContact}
        </Label>
        <p className="text-sm text-gray-600">{LABELS.contactMethodDescription}</p>
        <RadioGroup
          value={formData.contactMethod}
          onValueChange={handleRadioChange}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <div className="flex items-center space-x-3 p-3 rounded-lg bg-white border-2 border-gray-200 hover:border-teal-300 transition-colors">
            <RadioGroupItem value={CONTACT_METHOD_VALUES.email} id="email-contact" />
            <Label htmlFor="email-contact" className="text-base font-normal flex items-center gap-2 cursor-pointer">
              <Mail className="w-4 h-4 text-gray-500" />
              {LABELS.contactMethods.email}
            </Label>
          </div>
          <div className="flex items-center space-x-3 p-3 rounded-lg bg-white border-2 border-gray-200 hover:border-teal-300 transition-colors">
            <RadioGroupItem value={CONTACT_METHOD_VALUES.phone} id="phone-contact" />
            <Label htmlFor="phone-contact" className="text-base font-normal flex items-center gap-2 cursor-pointer">
              <Phone className="w-4 h-4 text-gray-500" />
              {LABELS.contactMethods.phone}
            </Label>
          </div>
          <div className="flex items-center space-x-3 p-3 rounded-lg bg-white border-2 border-gray-200 hover:border-teal-300 transition-colors">
            <RadioGroupItem value={CONTACT_METHOD_VALUES.text} id="text-contact" />
            <Label htmlFor="text-contact" className="text-base font-normal flex items-center gap-2 cursor-pointer">
              <MessageSquare className="w-4 h-4 text-gray-500" />
              {LABELS.contactMethods.text}
            </Label>
          </div>
        </RadioGroup>
      </div>
    </div>
  );
}
