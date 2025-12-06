"use client";

import React from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
const FIELD_IDS = {
  NAME: "edit-customer-name",
  EMAIL: "edit-customer-email",
  PHONE: "edit-customer-phone",
  ADDRESS: "edit-customer-address",
} as const;

const FIELD_LABELS = {
  NAME: "Name",
  EMAIL: "Email",
  PHONE: "Phone",
  ADDRESS: "Address",
} as const;

const FIELD_PLACEHOLDERS = {
  NAME: "Enter customer name",
  EMAIL: "Enter email address",
  PHONE: "Enter phone number",
  ADDRESS: "Enter address",
} as const;

interface CustomerFormData {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  status?: string;
}

interface EditCustomerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: CustomerFormData;
  onFormChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: () => Promise<void> | void;
}

/**
 * Modal component for editing customer information
 */
export function EditCustomerModal({
  open,
  onOpenChange,
  form,
  onFormChange,
  onSave,
}: EditCustomerModalProps) {
  const t = useTranslations();
  
  /**
   * Handle form submission
   */
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSave();
  };

  /**
   * Handle modal close
   */
  const handleClose = (): void => {
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("admin.customers")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor={FIELD_IDS.NAME}>{FIELD_LABELS.NAME}</Label>
            <Input
              id={FIELD_IDS.NAME}
              name="name"
              value={form.name}
              onChange={onFormChange}
              placeholder={FIELD_PLACEHOLDERS.NAME}
              required
            />
          </div>
          <div>
            <Label htmlFor={FIELD_IDS.EMAIL}>{FIELD_LABELS.EMAIL}</Label>
            <Input
              id={FIELD_IDS.EMAIL}
              name="email"
              type="email"
              value={form.email}
              onChange={onFormChange}
              placeholder={FIELD_PLACEHOLDERS.EMAIL}
              required
            />
          </div>
          <div>
            <Label htmlFor={FIELD_IDS.PHONE}>{FIELD_LABELS.PHONE}</Label>
            <Input
              id={FIELD_IDS.PHONE}
              name="phone"
              type="tel"
              value={form.phone || ""}
              onChange={onFormChange}
              placeholder={FIELD_PLACEHOLDERS.PHONE}
            />
          </div>
          <div>
            <Label htmlFor={FIELD_IDS.ADDRESS}>{FIELD_LABELS.ADDRESS}</Label>
            <Input
              id={FIELD_IDS.ADDRESS}
              name="address"
              value={form.address || ""}
              onChange={onFormChange}
              placeholder={FIELD_PLACEHOLDERS.ADDRESS}
            />
          </div>
          <DialogFooter>
            <Button type="submit">{t("common.save")}</Button>
            <Button type="button" variant="outline" onClick={handleClose}>
              {t("common.cancel")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
