'use client'

import { useAuth } from '@/features/auth/components/firebase-provider'
import NavBar from '@/shared/components/layout/navbar'
import FooterCustom from '@/shared/components/layout/footer-custom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { Calculator, CreditCard, TrendingUp, User, Package, Settings } from 'lucide-react'
import { SubscriptionManagement } from './_components/SubscriptionManagement'
import { UsageDashboard } from './_components/UsageDashboard'
import { CalculatorInterface } from './_components/CalculatorInterface'

export default function AccountPage() {
  const { user } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-7xl">
          {/* Header Section */}
          <div className="mb-8 space-y-2">
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
              Account Dashboard
            </h1>
            <p className="text-lg text-muted-foreground">
              Manage your subscription, view usage, and access calculators
            </p>
          </div>

          {/* Tabs Navigation */}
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
                    <p className="text-lg font-medium text-foreground mb-2">No orders yet</p>
                    <p className="text-muted-foreground">
                      Your order history will appear here once you make a purchase
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="profile" className="space-y-6 mt-6">
              <Card className="border-2">
                <CardHeader>
                  <CardTitle className="text-2xl flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Profile Settings
                  </CardTitle>
                  <CardDescription>
                    Manage your account information and preferences
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="rounded-lg border bg-muted/30 p-4">
                      <p className="text-sm font-medium text-muted-foreground mb-1">Display Name</p>
                      <p className="text-lg font-semibold">{user?.displayName || 'Not set'}</p>
                    </div>
                    <div className="rounded-lg border bg-muted/30 p-4">
                      <p className="text-sm font-medium text-muted-foreground mb-1">Email Address</p>
                      <p className="text-lg font-semibold">{user?.email || 'Not set'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <FooterCustom />
    </div>
  )
}
