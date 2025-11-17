'use client'

import { useEffect, useState, Suspense } from 'react'
import { useAuth } from '@/features/auth/components/firebase-provider'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch'
import NavBar from '@/shared/components/layout/navbar'
import FooterCustom from '@/shared/components/layout/footer-custom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { OrderDetailModal } from '@/app/(customer)/account/_components/OrderDetailModal'
import { ProfileEditor } from '@/app/(customer)/account/_components/ProfileEditor'
import { CustomerAppointmentView } from '@/features/appointments/components/customer/customer-appointment-view'
import { CustomerReviewsList } from '@/app/(customer)/account/_components/CustomerReviewsList'
import {
  User,
  Package,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Trash2,
  Plus,
  Star
} from 'lucide-react'
import { formatDateWithTimezone } from '@/shared/utils/date'
import { Therapy } from '@/shared/types'
import { debugLog } from '@/shared/utils/debug'

// Define local types for API responses that differ from Prisma types
interface OrderTherapy {
  id: string
  quantity: number
  therapy: Therapy
}

interface OrderAppointment {
  id: string
  appointmentTime: string
  status: string
}

interface Order {
  id: string
  totalAmount: number | string | { toNumber: () => number }
  status: string
  createdAt: string
  orderTherapies: OrderTherapy[]
  appointments?: OrderAppointment[]
}


const getStatusIcon = (status: string) => {
  switch (status.toLowerCase()) {
    case 'completed':
    case 'confirmed':
      return <CheckCircle className="h-4 w-4 text-green-500" />
    case 'pending':
    case 'processing':
      return <Clock className="h-4 w-4 text-yellow-500" />
    case 'cancelled':
      return <XCircle className="h-4 w-4 text-red-500" />
    default:
      return <AlertCircle className="h-4 w-4 text-gray-500" />
  }
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'completed':
    case 'confirmed':
      return 'default'
    case 'pending':
    case 'processing':
      return 'secondary'
    case 'cancelled':
      return 'destructive'
    default:
      return 'secondary'
  }
}

// Component that uses useSearchParams - needs to be wrapped in Suspense
function AccountContent() {
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { authenticatedFetch } = useAuthenticatedFetch()
  const [orders, setOrders] = useState<Order[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [showOrderModal, setShowOrderModal] = useState(false)
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [activeTab, setActiveTab] = useState('orders')

  // Check for tab query parameter
  useEffect(() => {
    const tab = searchParams.get('tab')
    if (tab && ['orders', 'appointments', 'reviews', 'profile'].includes(tab)) {
      setActiveTab(tab)
    }
  }, [searchParams])

  // Redirect if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.push('/sign-in')
    }
  }, [loading, user, router])

  // Fetch user's orders
  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) return

      try {
        const response = await authenticatedFetch('/api/customer/orders')

        if (response.ok) {
          const data = await response.json()
          // Transform API response to match expected interface
          const transformedOrders = (data.orders || []).map((order: any) => ({
            ...order,
            orderTherapies: order.therapies || order.orderTherapies || []
          }))
          setOrders(transformedOrders)
        } else {
          debugLog.error('Failed to fetch orders', {
            service: 'customer-account',
            operation: 'fetchOrders'
          });
        }
      } catch (error) {
        debugLog.error('Error fetching orders', {
          service: 'customer-account',
          operation: 'fetchOrders'
        }, error);
      } finally {
        setLoadingOrders(false)
      }
    }

    if (user) {
      fetchOrders()
    }
  }, [user])


  const handleViewOrderDetails = (order: Order) => {
    setSelectedOrder(order)
    setShowOrderModal(true)
  }

  const handleAddAppointment = (orderId: string) => {
    router.push(`/booking?order_id=${orderId}`)
  }

  const handleDeleteAccount = async () => {
    if (!user) return

    setIsDeletingAccount(true)
    try {
      const response = await authenticatedFetch('/api/users/delete-account', {
        method: 'DELETE'
      })

      if (response.ok) {
        // Success - clear client-side auth state before redirecting
        try {
          await logout()
          debugLog.info('Client-side logout successful after account deletion', {
            service: 'customer-account',
            operation: 'deleteAccount'
          });
        } catch (logoutError) {
          // If logout fails, the Firebase user is already deleted server-side
          // Force clear the auth state by refreshing
          debugLog.warn('Client logout failed after account deletion', {
            service: 'customer-account',
            operation: 'deleteAccount'
          }, logoutError);
        }

        // Redirect to home page
        router.push('/')
      } else {
        const errorData = await response.json()
        alert(`Failed to delete account: ${errorData.error}`)
      }
    } catch (error) {
      debugLog.error('Error deleting account', {
        service: 'customer-account',
        operation: 'deleteAccount'
      }, error);
      alert('An unexpected error occurred while deleting your account.')
    } finally {
      setIsDeletingAccount(false)
      setShowDeleteConfirm(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col">
        <NavBar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
            <p className="text-sm text-muted-foreground">Loading your account...</p>
          </div>
        </main>
        <FooterCustom />
      </div>
    )
  }

  if (!user) {
    return null // Will redirect
  }

  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">My Account</h1>
          <p className="text-muted-foreground">
            Manage your orders, appointments, and profile settings
          </p>
        </div>

        {/* Account Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="orders" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Orders
            </TabsTrigger>
            <TabsTrigger value="appointments" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Appointments
            </TabsTrigger>
            <TabsTrigger value="reviews" className="flex items-center gap-2">
              <Star className="h-4 w-4" />
              Reviews
            </TabsTrigger>
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Profile
            </TabsTrigger>
          </TabsList>

          {/* Orders Tab */}
          <TabsContent value="orders" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Order History</CardTitle>
                <CardDescription>
                  View your past orders and download receipts
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingOrders ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-teal-600"></div>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No orders found</p>
                    <Button className="mt-4" onClick={() => router.push('/therapies')}>
                      Browse Therapies
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <Card key={order.id} className="cursor-pointer hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">
                                  Order #{order.id.slice(-8)}
                                </span>
                                <Badge variant={getStatusColor(order.status)}>
                                  {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {formatDateWithTimezone(order.createdAt, 'MMM dd, yyyy')}
                              </p>
                              <p className="text-sm">
                                {(order.orderTherapies || []).length} therapy{(order.orderTherapies || []).length !== 1 ? 'ies' : ''}
                              </p>
                            </div>
                            <div className="text-right space-y-2">
                              <p className="font-semibold">
                                ${(() => {
                                  const amount = order.totalAmount;
                                  if (typeof amount === 'number') return amount.toFixed(2);
                                  if (typeof amount === 'string') return parseFloat(amount).toFixed(2);
                                  if (amount && typeof amount === 'object' && 'toNumber' in amount) return amount.toNumber().toFixed(2);
                                  return '0.00';
                                })()}
                              </p>
                              <div className="flex flex-col gap-2">
                                {(!order.appointments || order.appointments.length === 0) && (
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => handleAddAppointment(order.id)}
                                    className="flex items-center gap-1"
                                  >
                                    <Plus className="h-3 w-3" />
                                    Add Appointment
                                  </Button>
                                )}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleViewOrderDetails(order)}
                                >
                                  View Details
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appointments Tab */}
          <TabsContent value="appointments" className="space-y-4">
            <CustomerAppointmentView />
          </TabsContent>

          {/* Reviews Tab */}
          <TabsContent value="reviews" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>My Reviews</CardTitle>
                <CardDescription>
                  View and manage your therapy reviews
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CustomerReviewsList />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Profile Settings</CardTitle>
                <CardDescription>
                  Update your personal information and preferences
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ProfileEditor />
              </CardContent>
            </Card>

            {/* Danger Zone */}
            <Card className="border-destructive/50">
              <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>
                  Irreversible and destructive actions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-destructive/20 rounded-lg">
                  <div className="space-y-1">
                    <h4 className="font-medium text-destructive">Delete Account</h4>
                    <p className="text-sm text-muted-foreground">
                      Permanently delete your account and all associated data. This action cannot be undone.
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setShowDeleteConfirm(true)}
                    disabled={isDeletingAccount}
                    className="flex items-center gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Account
                  </Button>
                </div>

                {/* Confirmation Dialog */}
                {showDeleteConfirm && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-background border rounded-lg p-6 max-w-md w-full space-y-4">
                      <div className="space-y-2">
                        <h3 className="font-semibold text-destructive">Confirm Account Deletion</h3>
                        <p className="text-sm text-muted-foreground">
                          Are you absolutely sure you want to delete your account? This will:
                        </p>
                        <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                          <li>Permanently delete your personal information</li>
                          <li>Remove access to your account</li>
                          <li>Preserve order history for business records (anonymized)</li>
                        </ul>
                        <p className="text-sm font-medium text-destructive">
                          This action cannot be undone.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => setShowDeleteConfirm(false)}
                          disabled={isDeletingAccount}
                          className="flex-1"
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={handleDeleteAccount}
                          disabled={isDeletingAccount}
                          className="flex-1"
                        >
                          {isDeletingAccount ? 'Deleting...' : 'Delete Account'}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        </div>

        {/* Order Detail Modal */}
        <OrderDetailModal
          order={selectedOrder}
          open={showOrderModal}
          onOpenChange={(open) => {
            setShowOrderModal(open)
            if (!open) setSelectedOrder(null)
          }}
        />
        </div>
      </main>
      <FooterCustom />
    </div>
  )
}

export default function AccountPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen flex-col">
        <NavBar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
            <p className="text-sm text-muted-foreground">Loading account...</p>
          </div>
        </main>
        <FooterCustom />
      </div>
    }>
      <AccountContent />
    </Suspense>
  )
}