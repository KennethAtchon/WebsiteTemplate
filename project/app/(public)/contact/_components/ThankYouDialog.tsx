"use client";

import React from 'react';
import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/shared/components/ui/dialog';

const DIALOG_CONTENT = {
  TITLE: "Thank You!",
  DESCRIPTION: "Your message has been successfully sent. We will get back to you shortly.",
  CLOSE_BUTTON: "Close",
} as const;

interface ThankYouDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ThankYouDialog({ isOpen, onOpenChange }: ThankYouDialogProps) {
  const handleClose = () => onOpenChange(false);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{DIALOG_CONTENT.TITLE}</DialogTitle>
        </DialogHeader>
        <DialogDescription>
          {DIALOG_CONTENT.DESCRIPTION}
        </DialogDescription>
        <DialogFooter>
          <DialogClose asChild>
            <Button onClick={handleClose}>{DIALOG_CONTENT.CLOSE_BUTTON}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
