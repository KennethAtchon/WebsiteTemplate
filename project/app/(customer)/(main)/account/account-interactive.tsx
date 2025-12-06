/**
 * Account Interactive Component - Client Component
 *
 * Handles interactive parts of account page: tabs and tab content
 */

"use client";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import {
  Calculator,
  CreditCard,
  TrendingUp,
  Package,
  User,
} from "lucide-react";
import { SubscriptionManagement } from "@/features/account/components/subscription-management";
import { UsageDashboard } from "@/features/account/components/usage-dashboard";
import { CalculatorInterface } from "@/features/account/components/calculator-interface";
import { ProfileEditor } from "@/features/account/components/profile-editor";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";

export function AccountInteractive() {
  return (
    <Tabs defaultValue="calculator" className="space-y-6">
      <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 h-auto p-1 bg-muted/50">
        <TabsTrigger
          value="calculator"
          className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          <Calculator className="h-4 w-4" />
          <span className="hidden sm:inline">Calculator</span>
          <span className="sm:hidden">Calc</span>
        </TabsTrigger>
        <TabsTrigger
          value="subscription"
          className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          <CreditCard className="h-4 w-4" />
          <span className="hidden sm:inline">Subscription</span>
          <span className="sm:hidden">Plan</span>
        </TabsTrigger>
        <TabsTrigger
          value="usage"
          className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          <TrendingUp className="h-4 w-4" />
          Usage
        </TabsTrigger>
        <TabsTrigger
          value="orders"
          className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          <Package className="h-4 w-4" />
          Orders
        </TabsTrigger>
        <TabsTrigger
          value="profile"
          className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          <User className="h-4 w-4" />
          Profile
        </TabsTrigger>
      </TabsList>

      {/* Tab Content */}
      <TabsContent value="calculator" className="space-y-6 mt-6">
        <CalculatorInterface />
      </TabsContent>

      <TabsContent value="subscription" className="space-y-6 mt-6">
        <SubscriptionManagement />
      </TabsContent>

      <TabsContent value="usage" className="space-y-6 mt-6">
        <UsageDashboard />
      </TabsContent>

      <TabsContent value="orders" className="space-y-6 mt-6">
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-2xl">Order History</CardTitle>
            <CardDescription>
              View your past orders and subscriptions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium text-foreground mb-2">
                No orders yet
              </p>
              <p className="text-muted-foreground">
                Your order history will appear here once you make a purchase
              </p>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="profile" className="space-y-6 mt-6">
        <ProfileEditor />
      </TabsContent>
    </Tabs>
  );
}
