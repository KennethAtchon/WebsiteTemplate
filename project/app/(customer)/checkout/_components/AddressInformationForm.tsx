"use client";

import React, { useState } from "react";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Badge } from "@/shared/components/ui/badge";
import { MapPin, Home, AlertCircle, CheckCircle } from "lucide-react";
import { validateField, formatZipCode } from "@/shared/utils/validation/checkout-validation";

// Constants
const COMPONENT_NAME = "AddressInformationForm";
const STATE_MAX_LENGTH = 2;
const ZIP_MAX_LENGTH = 10; // Allows for 12345-1234 format

const LABELS = {
  title: "Address Information",
  stepIndicator: "Step 2 of 3",
  description: "Please provide your address for our records and appointment scheduling.",
  required: "*",
  fields: {
    address: "Street Address",
    city: "City",
    state: "State",
    zip: "ZIP Code",
  },
  placeholders: {
    address: "Enter your street address",
    city: "City",
    state: "CA",
    zip: "12345",
  },
} as const;

const FIELD_NAMES = {
  address: "address",
  city: "city",
  state: "state",
  zip: "zip",
} as const;

const CSS_CLASSES = {
  default: "border-gray-200 focus:border-teal-500",
  error: "border-red-300 focus:border-red-500",
  success: "border-green-300 focus:border-green-500",
} as const;

type AddressInformationFormProps = {
  formData: {
    address: string;
    city: string;
    state: string;
    zip: string;
  };
  handleChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => void;
};

export default function AddressInformationForm({
  formData,
  handleChange,
}: AddressInformationFormProps) {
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

    // Format specific fields
    let formattedValue = value;
    if (name === FIELD_NAMES.state) {
      formattedValue = value.toUpperCase();
    } else if (name === FIELD_NAMES.zip) {
      formattedValue = formatZipCode(value);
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
      // For zip code, validate the raw input before formatting for more accurate validation
      validateAndSetError(name, name === FIELD_NAMES.zip ? value : formattedValue);
    }
  };

  const handleFieldBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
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
            <MapPin className="h-6 w-6 text-teal-600" />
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
        <Label htmlFor="address" className="text-base font-medium text-gray-900 flex items-center gap-2">
          <Home className="w-4 h-4 text-teal-600" />
          {LABELS.fields.address} <span className="text-red-500">{LABELS.required}</span>
          {getFieldIcon(FIELD_NAMES.address)}
        </Label>
        <Input
          id="address"
          name="address"
          value={formData.address}
          onChange={handleFieldChange}
          onBlur={handleFieldBlur}
          required
          className={`h-12 text-lg border-2 rounded-lg transition-colors ${
            fieldErrors.address && touched.address
              ? CSS_CLASSES.error
              : !fieldErrors.address && touched.address && formData.address
              ? CSS_CLASSES.success
              : CSS_CLASSES.default
          }`}
          placeholder={LABELS.placeholders.address}
        />
        {fieldErrors.address && touched.address && (
          <p className="text-sm text-red-600 flex items-center gap-1">
            <AlertCircle className="w-4 h-4" />
            {fieldErrors.address}
          </p>
        )}
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <div className="space-y-3">
          <Label htmlFor="city" className="text-base font-medium text-gray-900 flex items-center gap-2">
            {LABELS.fields.city} <span className="text-red-500">{LABELS.required}</span>
            {getFieldIcon(FIELD_NAMES.city)}
          </Label>
          <Input
            id="city"
            name="city"
            value={formData.city}
            onChange={handleFieldChange}
            onBlur={handleFieldBlur}
            required
            className={`h-12 text-lg border-2 rounded-lg transition-colors ${
              fieldErrors.city && touched.city
                ? CSS_CLASSES.error
                : !fieldErrors.city && touched.city && formData.city
                ? CSS_CLASSES.success
                : CSS_CLASSES.default
            }`}
            placeholder={LABELS.placeholders.city}
          />
          {fieldErrors.city && touched.city && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {fieldErrors.city}
            </p>
          )}
        </div>
        <div className="space-y-3">
          <Label htmlFor="state" className="text-base font-medium text-gray-900 flex items-center gap-2">
            {LABELS.fields.state} <span className="text-red-500">{LABELS.required}</span>
            {getFieldIcon(FIELD_NAMES.state)}
          </Label>
          <Input
            id="state"
            name="state"
            value={formData.state}
            onChange={handleFieldChange}
            onBlur={handleFieldBlur}
            required
            maxLength={STATE_MAX_LENGTH}
            className={`h-12 text-lg border-2 rounded-lg transition-colors ${
              fieldErrors.state && touched.state
                ? CSS_CLASSES.error
                : !fieldErrors.state && touched.state && formData.state
                ? CSS_CLASSES.success
                : CSS_CLASSES.default
            }`}
            placeholder={LABELS.placeholders.state}
          />
          {fieldErrors.state && touched.state && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {fieldErrors.state}
            </p>
          )}
        </div>
        <div className="space-y-3">
          <Label htmlFor="zip" className="text-base font-medium text-gray-900 flex items-center gap-2">
            {LABELS.fields.zip} <span className="text-red-500">{LABELS.required}</span>
            {getFieldIcon(FIELD_NAMES.zip)}
          </Label>
          <Input
            id="zip"
            name="zip"
            type="tel"
            value={formData.zip}
            onChange={handleFieldChange}
            onBlur={handleFieldBlur}
            required
            maxLength={ZIP_MAX_LENGTH}
            className={`h-12 text-lg border-2 rounded-lg transition-colors ${
              fieldErrors.zip && touched.zip
                ? CSS_CLASSES.error
                : !fieldErrors.zip && touched.zip && formData.zip
                ? CSS_CLASSES.success
                : CSS_CLASSES.default
            }`}
            placeholder={LABELS.placeholders.zip}
          />
          {fieldErrors.zip && touched.zip && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {fieldErrors.zip}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
