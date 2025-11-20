"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group';
import { Textarea } from '@/shared/components/ui/textarea';
import { AlertCircle, CheckCircle } from "lucide-react";
import { debugLog } from "@/shared/utils/debug";
import { validateContactField, formatContactPhoneNumber, validateContactForm } from "@/shared/utils/validation/contact-validation";

const CONTACT_SUBJECTS = {
  GENERAL: "general",
  SUBSCRIPTION: "subscription",
  BILLING: "billing",
  TECHNICAL: "technical",
  OTHER: "other",
} as const;

interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

interface ContactFormProps {
  onSuccess: () => void;
}

export default function ContactForm({ onSuccess }: ContactFormProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [formData, setFormData] = useState<ContactFormData>(() => ({
    name: "",
    email: "",
    phone: "",
    subject: CONTACT_SUBJECTS.GENERAL,
    message: "",
  }));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const validateAndSetError = (fieldName: string, value: string) => {
    const validation = validateContactField[fieldName as keyof typeof validateContactField]?.(value);
    if (validation) {
      setFieldErrors(prev => ({
        ...prev,
        [fieldName]: validation.isValid ? null : validation.error
      }));
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    // Format phone number on change
    let formattedValue = value;
    if (name === 'phone') {
      formattedValue = formatContactPhoneNumber(value);
    }

    setFormData((prev) => ({ ...prev, [name]: formattedValue }));

    // Validate if field has been touched
    if (touched[name]) {
      validateAndSetError(name, name === 'phone' ? value : formattedValue);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    validateAndSetError(name, value);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      subject: CONTACT_SUBJECTS.GENERAL,
      message: "",
    });
    setFieldErrors({});
    setTouched({});
  };

  const getFieldIcon = (fieldName: string) => {
    if (!touched[fieldName]) return null;
    const error = fieldErrors[fieldName];
    if (error) {
      return <AlertCircle className="w-4 h-4 text-red-500" />;
    }
    return <CheckCircle className="w-4 h-4 text-green-500" />;
  };

  const getFieldClasses = (fieldName: string) => {
    const baseClasses = "h-12 text-lg border-2 rounded-lg transition-colors";
    if (fieldErrors[fieldName] && touched[fieldName]) {
      return `${baseClasses} border-red-300 focus:border-red-500`;
    }
    if (!fieldErrors[fieldName] && touched[fieldName] && formData[fieldName as keyof ContactFormData]) {
      return `${baseClasses} border-green-300 focus:border-green-500`;
    }
    return `${baseClasses} border-gray-200 focus:border-teal-500`;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    debugLog.info("Contact form submission started", {
      component: "ContactForm",
      subject: formData.subject
    });

    // Validate all fields before submission
    const validation = validateContactForm(formData);
    if (!validation.isValid) {
      // Mark all fields as touched to show errors
      const allFieldsTouched = Object.keys(formData).reduce((acc, key) => {
        acc[key] = true;
        return acc;
      }, {} as Record<string, boolean>);

      setTouched(allFieldsTouched);
      setFieldErrors(validation.errors);
      setIsSubmitting(false);
      toast.error("Please fix the errors below before submitting.");
      return;
    }

    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const response = await fetch("/api/shared/contact-messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-timezone": timezone,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to submit form: ${response.status}`);
      }

      debugLog.info("Contact form submitted successfully", {
        component: "ContactForm"
      });

      toast.success("Your message has been sent successfully! We'll get back to you soon.");
      onSuccess();
      resetForm();
    } catch (error) {
      debugLog.error("Contact form submission failed", {
        component: "ContactForm"
      }, error);
      toast.error("There was an error submitting the form. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isMounted) {
    return (
      <div className="bg-white p-8 rounded-2xl shadow-xl border-0">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Get in Touch</h2>
          <p className="text-lg text-gray-600 leading-relaxed">
            Fill out the form below and one of our team members will get back to you
            as soon as possible.
          </p>
        </div>
        <div className="animate-pulse space-y-6">
          <div className="h-12 bg-gray-200 rounded"></div>
          <div className="h-12 bg-gray-200 rounded"></div>
          <div className="h-12 bg-gray-200 rounded"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
          <div className="h-12 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-8 rounded-2xl shadow-xl border-0">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Get in Touch</h2>
        <p className="text-lg text-gray-600 leading-relaxed">
          Fill out the form below and one of our team members will get back to you
          as soon as possible.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="name" className="text-base flex items-center gap-2">
            Your Name <span className="text-red-500">*</span>
            {getFieldIcon("name")}
          </Label>
          <Input
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="John Smith"
            required
            className={getFieldClasses("name")}
          />
          {fieldErrors.name && touched.name && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {fieldErrors.name}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-base flex items-center gap-2">
            Email Address <span className="text-red-500">*</span>
            {getFieldIcon("email")}
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="john@example.com"
            required
            className={getFieldClasses("email")}
          />
          {fieldErrors.email && touched.email && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {fieldErrors.email}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone" className="text-base flex items-center gap-2">
            Phone Number (Optional)
            {getFieldIcon("phone")}
          </Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="(123) 456-7890"
            className={getFieldClasses("phone")}
          />
          {fieldErrors.phone && touched.phone && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {fieldErrors.phone}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label className="text-base flex items-center gap-2">
            What are you contacting us about? <span className="text-red-500">*</span>
            {getFieldIcon("subject")}
          </Label>
          <RadioGroup
            name="subject"
            value={formData.subject}
            onValueChange={(value) => {
              setFormData((prev) => ({ ...prev, subject: value }));
              // Validate if field has been touched
              if (touched.subject) {
                validateAndSetError("subject", value);
              }
            }}
            className="flex flex-col space-y-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value={CONTACT_SUBJECTS.GENERAL} id="general" />
              <Label htmlFor="general" className="text-base font-normal">
                General Inquiry
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value={CONTACT_SUBJECTS.SUBSCRIPTION} id="subscription" />
              <Label htmlFor="subscription" className="text-base font-normal">
                Subscription Question
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value={CONTACT_SUBJECTS.BILLING} id="billing" />
              <Label htmlFor="billing" className="text-base font-normal">
                Billing & Payment
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value={CONTACT_SUBJECTS.TECHNICAL} id="technical" />
              <Label htmlFor="technical" className="text-base font-normal">
                Technical Support
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value={CONTACT_SUBJECTS.OTHER} id="other" />
              <Label htmlFor="other" className="text-base font-normal">
                Other
              </Label>
            </div>
          </RadioGroup>
          {fieldErrors.subject && touched.subject && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {fieldErrors.subject}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="message" className="text-base flex items-center gap-2">
            Your Message <span className="text-red-500">*</span>
            {getFieldIcon("message")}
          </Label>
          <Textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Please provide any additional details or questions you have..."
            required
            className={`min-h-[150px] text-lg border-2 rounded-lg transition-colors ${
              fieldErrors.message && touched.message
                ? 'border-red-300 focus:border-red-500'
                : !fieldErrors.message && touched.message && formData.message
                ? 'border-green-300 focus:border-green-500'
                : 'border-gray-200 focus:border-teal-500'
            }`}
          />
          {fieldErrors.message && touched.message && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {fieldErrors.message}
            </p>
          )}
        </div>
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="w-full bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 shadow-lg text-lg font-semibold disabled:opacity-50"
        >
          {isSubmitting ? "Sending..." : "Send Message"}
        </Button>
      </form>
    </div>
  );
}
