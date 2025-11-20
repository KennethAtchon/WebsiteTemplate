import React from "react";
import { DialogContent } from '@/shared/components/ui/dialog';

interface HelpItem {
  section: string;
  description: string;
}

const HELP_ITEMS: HelpItem[] = [
  {
    section: "Dashboard",
    description: "View a summary of your business, including subscription metrics, revenue, and recent activity."
  },
  {
    section: "Subscriptions",
    description: "Manage customer subscriptions, view analytics, and track subscription metrics."
  },
  {
    section: "Orders",
    description: "Track and manage customer orders. You can add, edit, or view order details."
  },
  {
    section: "Customers",
    description: "View and manage your customer list. Click a customer to see their profile, subscription, and order history."
  },
  {
    section: "Contact Messages",
    description: "Read and respond to messages sent by customers through your contact form."
  },
  {
    section: "Developer",
    description: "Access developer tools and settings for advanced configuration."
  },
  {
    section: "Settings",
    description: "Update your account, business information, and dashboard preferences."
  }
];

const DIALOG_STYLES = "max-w-full sm:max-w-2xl w-[95%] sm:w-full p-3 xs:p-4 sm:p-6 overflow-y-auto max-h-[90vh] sm:max-h-[85vh]";
const CONTENT_SPACING = "flex flex-col gap-3 sm:gap-4";
const LIST_STYLES = "list-disc ml-5 sm:ml-6 space-y-1 sm:space-y-2 text-sm sm:text-base";
const TEXT_STYLES = "text-sm sm:text-base";

function HelpListItem({ section, description }: HelpItem) {
  return (
    <li>
      <strong>{section}:</strong> {description}
    </li>
  );
}

export function HelpModal() {
  return (
    <DialogContent className={DIALOG_STYLES}>
      <div className={CONTENT_SPACING}>
        <h2 className="text-xl sm:text-2xl font-bold">Dashboard Help</h2>

        <p className={TEXT_STYLES}>
          Welcome to the Admin Dashboard! Here is a quick guide on how to use each section:
        </p>

        <ul className={LIST_STYLES}>
          {HELP_ITEMS.map((item) => (
            <HelpListItem key={item.section} {...item} />
          ))}
        </ul>

        <p className={TEXT_STYLES}>
          If you need further assistance, please contact support or refer to the documentation.
        </p>
      </div>
    </DialogContent>
  );
}
