"use client";

import React, { useState } from "react";
import { Textarea } from "@/shared/components/ui/textarea";
import { Label } from "@/shared/components/ui/label";
import { Badge } from "@/shared/components/ui/badge";
import { FileText, Heart, AlertCircle } from "lucide-react";

// Constants
const COMPONENT_NAME = "AdditionalInformationForm";
const MAX_LENGTH = 1000;
const WARNING_THRESHOLD = 0.9;

const LABELS = {
  title: "Additional Information",
  stepIndicator: "Step 3 of 3",
  description: "Please let us know if you have any special requests or notes.",
  fieldLabel: "Notes",
  placeholder: "Any special requests, preferences, or questions you'd like to share...",
  charactersLabel: "characters",
  remainingLabel: "characters remaining",
} as const;

type AdditionalInformationFormProps = {
  formData: {
    notes: string;
  };
  handleChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => void;
};

export default function AdditionalInformationForm({
  formData,
  handleChange,
}: AdditionalInformationFormProps) {
  const [characterCount, setCharacterCount] = useState(formData.notes.length);

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const { value } = e.target;
    setCharacterCount(value.length);
    handleChange(e);
  };

  const isNearLimit = characterCount > MAX_LENGTH * WARNING_THRESHOLD;
  const remainingCharacters = MAX_LENGTH - characterCount;

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-gray-100">
        <div className="flex items-center gap-3 mb-4">
          <div className="rounded-full bg-gradient-to-r from-teal-100 to-blue-100 p-3">
            <Heart className="h-6 w-6 text-teal-600" />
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

      <div className="space-y-4">
        <Label htmlFor="notes" className="text-base font-medium text-gray-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-teal-600" />
          {LABELS.fieldLabel}
          <span className="text-sm text-gray-500 ml-auto">
            {characterCount}/{MAX_LENGTH} {LABELS.charactersLabel}
          </span>
        </Label>
        <div className="relative">
          <Textarea
            id="notes"
            name="notes"
            value={formData.notes}
            onChange={handleNotesChange}
            maxLength={MAX_LENGTH}
            className={`min-h-[120px] text-lg border-2 rounded-lg resize-none transition-colors ${
              isNearLimit
                ? "border-yellow-300 focus:border-yellow-500"
                : "border-gray-200 focus:border-teal-500"
            }`}
            placeholder={LABELS.placeholder}
          />
        </div>
        {isNearLimit && (
          <p className="text-sm text-yellow-600 flex items-center gap-1">
            <AlertCircle className="w-4 h-4" />
            {remainingCharacters} {LABELS.remainingLabel}
          </p>
        )}
      </div>
    </div>
  );
}
