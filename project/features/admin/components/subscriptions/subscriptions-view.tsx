/**
 * Subscriptions View Component - Modern SaaS Design
 *
 * Main admin view for subscriptions with list, filters, and analytics.
 */

"use client";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { CreditCard, AlertCircle } from "lucide-react";
import { SubscriptionsList } from "./subscriptions-list";
import { SubscriptionAnalytics } from "./subscription-analytics";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import type { SubscriptionAnalytics as SubscriptionAnalyticsType } from "@/shared/services/db/services/subscription-service";

interface SubscriptionsViewProps {
  /**
   * Initial subscription analytics data fetched in Server Component.
   */
  initialAnalytics?: SubscriptionAnalyticsType | null;
}

export function SubscriptionsView({
  initialAnalytics,
}: SubscriptionsViewProps = {}) {

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <CreditCard className="h-6 w-6 text-primary" />
          </div>
          Subscriptions
        </h1>
        <p className="text-muted-foreground text-lg">
          Manage subscriptions and view subscription analytics
        </p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="list" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 h-auto p-1 bg-muted/50">
          <TabsTrigger
            value="list"
            className="data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            Subscription List
          </TabsTrigger>
          <TabsTrigger
            value="analytics"
            className="data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-6 mt-6">
          <SubscriptionsList />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6 mt-6">
          <SubscriptionAnalytics initialAnalytics={initialAnalytics} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
