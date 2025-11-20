/**
 * Subscriptions View Component
 * 
 * Main admin view for subscriptions with list, filters, and analytics.
 */

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';
import { authenticatedFetchJson } from '@/shared/services/api/authenticated-fetch';
import { useAuth } from '@/features/auth/components/firebase-provider';
import { Loader2 } from 'lucide-react';
import { SubscriptionsList } from './subscriptions-list';
import { SubscriptionAnalytics } from './subscription-analytics';

interface SubscriptionStats {
  total: number;
  active: number;
  trialing: number;
  canceled: number;
  pastDue: number;
  byTier: {
    basic: number;
    pro: number;
    enterprise: number;
  };
}

export function SubscriptionsView() {
  const { user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<SubscriptionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !user) return;

    loadStats();
  }, [user, authLoading]);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await authenticatedFetchJson<SubscriptionStats>('/api/admin/subscriptions/analytics');
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load subscription statistics');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Subscriptions</h1>
        <p className="text-muted-foreground">
          Manage subscriptions and view subscription analytics
        </p>
      </div>

      {error && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {stats && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Subscriptions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Active
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Trialing
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{stats.trialing}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Past Due
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.pastDue}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Canceled
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-600">{stats.canceled}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="list" className="space-y-4">
        <TabsList>
          <TabsTrigger value="list">Subscriptions List</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-4">
          <SubscriptionsList />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <SubscriptionAnalytics />
        </TabsContent>
      </Tabs>
    </div>
  );
}

