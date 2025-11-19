"use client";

import React from "react";
import { Phone, MessageCircle, Clock } from "lucide-react";

// Constants
const CONTACT_INFO = {
  PHONE_NUMBER: "(219) 213-9100",
  PHONE_HREF: "tel:+2192139100",
  BUSINESS_HOURS: "Monday - Sunday: 8 AM - 8 PM CST",
} as const;

const ASSISTANCE_CONTENT = {
  TITLE: "Need Assistance?",
  DESCRIPTION: "Our wellness consultants are here to help you with your order and answer any questions.",
  CALL_LABEL: "Call Us",
  CHAT_LABEL: "Live Chat",
  CHAT_DESCRIPTION: "Available on our website",
  HOURS_LABEL: "Business Hours",
} as const;

const STYLES = {
  CONTAINER: "rounded-xl bg-gradient-to-br from-teal-50 to-blue-50 border-2 border-teal-100 p-6 shadow-sm",
  HEADER: "flex items-center gap-3 mb-4",
  ICON_WRAPPER: "rounded-full bg-gradient-to-r from-teal-100 to-blue-100 p-2",
  TITLE: "text-lg font-bold text-gray-900",
  DESCRIPTION: "text-gray-700 mb-4 leading-relaxed",
  CONTACT_ITEM: "flex items-center gap-3 p-3 bg-white rounded-lg border border-teal-100",
  CONTACT_LABEL: "font-medium text-gray-900",
  CONTACT_LINK: "text-teal-600 hover:text-teal-700 font-semibold",
  CONTACT_DESCRIPTION: "text-sm text-gray-600",
  ICON_COLOR: "text-teal-600",
} as const;

/**
 * Component displaying assistance contact information for customers
 * during the checkout process
 */
export default function NeedAssistance() {
  return (
    <div className={STYLES.CONTAINER}>
      <div className={STYLES.HEADER}>
        <div className={STYLES.ICON_WRAPPER}>
          <Phone className={`h-5 w-5 ${STYLES.ICON_COLOR}`} />
        </div>
        <h3 className={STYLES.TITLE}>{ASSISTANCE_CONTENT.TITLE}</h3>
      </div>
      
      <p className={STYLES.DESCRIPTION}>
        {ASSISTANCE_CONTENT.DESCRIPTION}
      </p>
      
      <div className="space-y-3">
        <div className={STYLES.CONTACT_ITEM}>
          <Phone className={`h-4 w-4 ${STYLES.ICON_COLOR}`} />
          <div className="flex-1">
            <p className={STYLES.CONTACT_LABEL}>{ASSISTANCE_CONTENT.CALL_LABEL}</p>
            <a href={CONTACT_INFO.PHONE_HREF} className={STYLES.CONTACT_LINK}>
              {CONTACT_INFO.PHONE_NUMBER}
            </a>
          </div>
        </div>
        
        <div className={STYLES.CONTACT_ITEM}>
          <MessageCircle className={`h-4 w-4 ${STYLES.ICON_COLOR}`} />
          <div className="flex-1">
            <p className={STYLES.CONTACT_LABEL}>{ASSISTANCE_CONTENT.CHAT_LABEL}</p>
            <p className={STYLES.CONTACT_DESCRIPTION}>{ASSISTANCE_CONTENT.CHAT_DESCRIPTION}</p>
          </div>
        </div>
        
        <div className={STYLES.CONTACT_ITEM}>
          <Clock className={`h-4 w-4 ${STYLES.ICON_COLOR}`} />
          <div className="flex-1">
            <p className={STYLES.CONTACT_LABEL}>{ASSISTANCE_CONTENT.HOURS_LABEL}</p>
            <p className={STYLES.CONTACT_DESCRIPTION}>{CONTACT_INFO.BUSINESS_HOURS}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
