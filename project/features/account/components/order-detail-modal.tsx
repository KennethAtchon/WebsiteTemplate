"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Separator } from "@/shared/components/ui/separator";
import { Package, Phone, Mail, Download } from "lucide-react";
import { formatDateWithTimezone } from "@/shared/utils/helpers/date";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { toast } from "sonner";
import { debugLog } from "@/shared/utils/debug";

// Constants
const COMPONENT_NAME = "OrderDetailModal";
const COMPANY_NAME = "CalcPro";
const COMPANY_TAGLINE = "Professional Calculator Suite";
const SUPPORT_EMAIL = "support@calcpro.com";
const SUPPORT_PHONE = "+1 (555) 123-4567";
const DEFAULT_PRICE = 0;
const TAX_LABEL = "Included";
const ORDER_ID_DISPLAY_LENGTH = 8;

const STATUS_COLORS = {
  completed: "default",
  confirmed: "default",
  pending: "secondary",
  cancelled: "destructive",
  processing: "secondary",
} as const;

const MESSAGES = {
  pdfError: "Failed to generate PDF receipt",
  needHelp: "Need Help?",
  helpDescription: "If you have any questions about your order, please contact our support team.",
} as const;

// Order interface for modal - SaaS model, no products
interface Order {
  id: string;
  totalAmount: number | string | { toNumber: () => number };
  status: string;
  createdAt: string;
}

interface OrderDetailModalProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Extract numeric price value from various price formats
 */
const extractPrice = (priceValue: number | string | { toNumber: () => number } | undefined): number => {
  if (typeof priceValue === "number") return priceValue;
  if (typeof priceValue === "string") return parseFloat(priceValue) || DEFAULT_PRICE;
  if (priceValue && typeof priceValue === "object" && "toNumber" in priceValue) {
    return priceValue.toNumber();
  }
  return DEFAULT_PRICE;
};

/**
 * Get badge color for order status
 */
const getStatusColor = (status: string) => {
  const statusLower = status.toLowerCase() as keyof typeof STATUS_COLORS;
  return STATUS_COLORS[statusLower] || "secondary";
};


export function OrderDetailModal({ order, open, onOpenChange }: OrderDetailModalProps) {
  const router = useRouter();

  if (!order) return null;

  const subtotal = extractPrice(order.totalAmount);

  const handleDownloadReceipt = async () => {
    try {
      // Create a new PDF document
      const pdfDoc = await PDFDocument.create()
      const page = pdfDoc.addPage([612, 792]) // Letter size
      const { width, height } = page.getSize()
      
      // Load fonts
      const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica)
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
      const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique)
      
      // Enhanced color palette
      const primaryBlue = rgb(0.1, 0.4, 0.8)
      const accentTeal = rgb(0.2, 0.7, 0.6)
      const darkGray = rgb(0.2, 0.2, 0.2)
      const mediumGray = rgb(0.4, 0.4, 0.4)
      const lightGray = rgb(0.7, 0.7, 0.7)
      const white = rgb(1, 1, 1)
      const green = rgb(0.2, 0.7, 0.3)
      
      // Background header box
      page.drawRectangle({
        x: 0,
        y: height - 120,
        width: width,
        height: 120,
        color: primaryBlue,
      })
      
      // Company header
      let yPosition = height - 45;
      page.drawText(COMPANY_NAME, {
        x: 50,
        y: yPosition,
        size: 28,
        font: boldFont,
        color: white,
      });

      page.drawText(COMPANY_TAGLINE, {
        x: 50,
        y: yPosition - 25,
        size: 12,
        font: italicFont,
        color: white,
      });
      
      // Receipt badge
      page.drawRectangle({
        x: width - 140,
        y: yPosition - 15,
        width: 90,
        height: 30,
        color: accentTeal,
      })
      
      page.drawText('RECEIPT', {
        x: width - 125,
        y: yPosition - 7,
        size: 14,
        font: boldFont,
        color: white,
      })
      
      // Order information section
      yPosition = height - 160
      
      // Order info box background
      page.drawRectangle({
        x: 40,
        y: yPosition - 40,
        width: width - 80,
        height: 70,
        color: rgb(0.98, 0.98, 0.98),
        borderColor: lightGray,
        borderWidth: 1,
      })
      
      // Order details
      yPosition -= 15;
      page.drawText(`Order #${order.id.slice(-ORDER_ID_DISPLAY_LENGTH)}`, {
        x: 60,
        y: yPosition,
        size: 18,
        font: boldFont,
        color: darkGray,
      });
      
      page.drawText(`Date: ${formatDateWithTimezone(order.createdAt, "MMM dd, yyyy")}`, {
        x: width - 180,
        y: yPosition,
        size: 12,
        font: regularFont,
        color: mediumGray,
      });
      
      const statusColor = order.status.toLowerCase() === 'completed' ? green : mediumGray
      page.drawText(`Status: ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}`, {
        x: width - 180,
        y: yPosition - 18,
        size: 12,
        font: boldFont,
        color: statusColor,
      })
      
      // Summary section
      yPosition -= 60
      
      // Summary box background
      page.drawRectangle({
        x: 320,
        y: yPosition - 80,
        width: 250,
        height: 100,
        color: rgb(0.98, 0.98, 0.98),
        borderColor: lightGray,
        borderWidth: 1,
      })
      
      yPosition -= 15
      
      // Subtotal
      page.drawText('Subtotal:', { 
        x: 340, 
        y: yPosition, 
        size: 12, 
        font: regularFont, 
        color: mediumGray 
      })
      page.drawText(`$${subtotal.toFixed(2)}`, { 
        x: 490, 
        y: yPosition, 
        size: 12, 
        font: regularFont, 
        color: mediumGray 
      })
      
      // Tax
      yPosition -= 20
      page.drawText('Tax:', { 
        x: 340, 
        y: yPosition, 
        size: 12, 
        font: regularFont, 
        color: mediumGray 
      })
      page.drawText('Included', { 
        x: 490, 
        y: yPosition, 
        size: 12, 
        font: italicFont, 
        color: mediumGray 
      })
      
      // Separator line
      yPosition -= 15
      page.drawLine({
        start: { x: 340, y: yPosition },
        end: { x: 550, y: yPosition },
        thickness: 1,
        color: lightGray,
      })
      
      // Total
      yPosition -= 25
      const totalAmount = (() => {
        const amount = order.totalAmount;
        if (typeof amount === 'number') return amount;
        if (typeof amount === 'string') return parseFloat(amount);
        if (amount && typeof amount === 'object' && 'toNumber' in amount) return amount.toNumber();
        return 0;
      })()
      
      page.drawRectangle({
        x: 320,
        y: yPosition - 8,
        width: 250,
        height: 25,
        color: primaryBlue,
      })
      
      page.drawText('TOTAL:', { 
        x: 340, 
        y: yPosition, 
        size: 14, 
        font: boldFont, 
        color: white 
      })
      page.drawText(`$${totalAmount.toFixed(2)}`, { 
        x: 490, 
        y: yPosition, 
        size: 14, 
        font: boldFont, 
        color: white 
      })
      
      // Footer section
      yPosition -= 80
      
      // Footer background
      page.drawRectangle({
        x: 0,
        y: 0,
        width: width,
        height: 100,
        color: rgb(0.97, 0.97, 0.97),
      })
      
      // Thank you message
      page.drawText('Thank you for choosing CalcPro!', {
        x: 50,
        y: yPosition,
        size: 16,
        font: boldFont,
        color: primaryBlue,
      })
      
      page.drawText('We appreciate your business and trust in our professional calculator services.', {
        x: 50,
        y: yPosition - 25,
        size: 11,
        font: regularFont,
        color: mediumGray,
      })
      
      // Contact information
      yPosition -= 50
      page.drawText('NEED SUPPORT?', {
        x: 50,
        y: yPosition,
        size: 12,
        font: boldFont,
        color: darkGray,
      })
      
      page.drawText('Email: support@calcpro.com', {
        x: 50,
        y: yPosition - 20,
        size: 10,
        font: regularFont,
        color: mediumGray,
      })
      
      page.drawText('Phone: +1 (555) 123-4567', {
        x: 50,
        y: yPosition - 35,
        size: 10,
        font: regularFont,
        color: mediumGray,
      })
      
      // Receipt footer info
      page.drawText(`Receipt generated on ${new Date().toLocaleDateString()}`, {
        x: width - 200,
        y: yPosition - 20,
        size: 9,
        font: italicFont,
        color: lightGray,
      })
      
      // Generate PDF bytes
      const pdfBytes = await pdfDoc.save()
      
      // Download the PDF
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `receipt-${order.id.slice(-8)}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (error) {
      debugLog.error(
        MESSAGES.pdfError,
        { component: COMPONENT_NAME },
        error
      );
      // Fallback to JSON if PDF generation fails
      const receiptData = {
        orderId: order.id,
        date: order.createdAt,
        total: order.totalAmount
      }
      
      const blob = new Blob([JSON.stringify(receiptData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `receipt-${order.id.slice(-8)}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }
  }


  const handleContactSupport = (method: "phone" | "email") => {
    if (method === "phone") {
      window.open(`tel:${SUPPORT_PHONE}`, "_self");
    } else {
      const subject = `Order Support - ${order.id.slice(-ORDER_ID_DISPLAY_LENGTH)}`;
      window.open(`mailto:${SUPPORT_EMAIL}?subject=${subject}`, "_self");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Order #{order.id.slice(-ORDER_ID_DISPLAY_LENGTH)}
            </span>
            <Badge variant={getStatusColor(order.status)}>
              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Order Details */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Order Date</p>
              <p className="font-medium">{formatDateWithTimezone(order.createdAt, "MMM dd, yyyy")}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Order ID</p>
              <p className="font-medium">{order.id}</p>
            </div>
          </div>

          <Separator />


          {/* Order Summary */}
          <div className="space-y-3">
            <h3 className="font-semibold">Order Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Tax</span>
                <span>{TAX_LABEL}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold text-lg">
                <span>Total</span>
                <span>${extractPrice(order.totalAmount).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button 
              variant="outline" 
              className="flex-1 flex items-center gap-2 relative z-10" 
              onClick={handleDownloadReceipt}
            >
              <Download className="h-4 w-4" />
              Download Receipt
            </Button>
          </div>

          {/* Contact Support */}
          <div className="bg-muted/50 p-4 rounded-lg space-y-2">
            <h4 className="font-medium">{MESSAGES.needHelp}</h4>
            <p className="text-sm text-muted-foreground">
              {MESSAGES.helpDescription}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 mt-3">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2 relative z-10"
                onClick={() => handleContactSupport("phone")}
              >
                <Phone className="h-4 w-4" />
                Call Support
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2 relative z-10"
                onClick={() => handleContactSupport("email")}
              >
                <Mail className="h-4 w-4" />
                Email Support
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

