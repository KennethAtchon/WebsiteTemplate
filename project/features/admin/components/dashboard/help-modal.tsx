/**
 * Help Modal Component - Modern SaaS Design
 *
 * Help modal for admin dashboard with guidance on using each section.
 */

import React from "react";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import {
  HelpCircle,
  LayoutDashboard,
  CreditCard,
  ShoppingCart,
  Users,
  Mail,
  Code,
  Settings,
} from "lucide-react";

interface HelpItem {
  section: string;
  description: string;
  icon: React.ElementType;
}

const HELP_ITEMS: HelpItem[] = [
  {
    section: "Dashboard",
    description:
      "View a summary of your business, including subscription metrics, revenue, and recent activity.",
    icon: LayoutDashboard,
  },
  {
    section: "Subscriptions",
    description:
      "Manage customer subscriptions, view analytics, and track subscription metrics.",
    icon: CreditCard,
  },
  {
    section: "Orders",
    description:
      "Track and manage customer orders. You can add, edit, or view order details.",
    icon: ShoppingCart,
  },
  {
    section: "Customers",
    description:
      "View and manage your customer list. Click a customer to see their profile, subscription, and order history.",
    icon: Users,
  },
  {
    section: "Contact Messages",
    description:
      "Read and respond to messages sent by customers through your contact form.",
    icon: Mail,
  },
  {
    section: "Developer",
    description:
      "Access developer tools and settings for advanced configuration.",
    icon: Code,
  },
  {
    section: "Settings",
    description:
      "Update your account, business information, and dashboard preferences.",
    icon: Settings,
  },
];

function HelpListItem({ section, description, icon: Icon }: HelpItem) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-sm mb-1">{section}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

export function HelpModal() {
  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle className="text-2xl flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <HelpCircle className="h-5 w-5 text-primary" />
          </div>
          Dashboard Help
        </DialogTitle>
        <DialogDescription className="text-base pt-2">
          Quick guide on how to use each section of the admin dashboard
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
        {HELP_ITEMS.map((item) => (
          <HelpListItem key={item.section} {...item} />
        ))}
      </div>

      <div className="pt-4 border-t">
        <p className="text-sm text-muted-foreground">
          If you need further assistance, please contact support or refer to the
          documentation.
        </p>
      </div>
    </DialogContent>
  );
}
