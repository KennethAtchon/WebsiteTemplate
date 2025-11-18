'use client'

import { useState, useEffect } from 'react'
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Button } from '@/shared/components/ui/button'
import { Badge } from '@/shared/components/ui/badge'
import { Textarea } from '@/shared/components/ui/textarea'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/shared/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Star, Edit, Trash2, AlertCircle, CheckCircle, Clock } from 'lucide-react'
import { formatDateWithTimezone } from '@/shared/utils/helpers/date'
import { debugLog } from '@/shared/utils/debug'
// Review types removed - reviews feature not in schema
type ReviewStatus = 'APPROVED' | 'PENDING' | 'REJECTED' | 'FLAGGED'

interface Review {
  id: string
  productId: string
  productName?: string
  rating: number
  title: string | null
  comment: string
  status: ReviewStatus
  isVerifiedPurchase: boolean
  createdAt: string
  updatedAt: string
  // Legacy support
  therapyId?: string
  therapyName?: string
}

const getStatusIcon = (status: ReviewStatus) => {
  switch (status) {
    case 'APPROVED':
      return <CheckCircle className="h-4 w-4 text-green-500" />
    case 'PENDING':
      return <Clock className="h-4 w-4 text-yellow-500" />
    case 'REJECTED':
    case 'FLAGGED':
      return <AlertCircle className="h-4 w-4 text-red-500" />
    default:
      return null
  }
}

const getStatusColor = (status: ReviewStatus): 'default' | 'secondary' | 'destructive' => {
  switch (status) {
    case 'APPROVED':
      return 'default'
    case 'PENDING':
      return 'secondary'
    case 'REJECTED':
    case 'FLAGGED':
      return 'destructive'
    default:
      return 'secondary'
  }
}

export function CustomerReviewsList() {
  const { authenticatedFetch } = useAuthenticatedFetch()
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [editingReview, setEditingReview] = useState<Review | null>(null)
  const [deletingReview, setDeletingReview] = useState<Review | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  // Edit form state
  const [editRating, setEditRating] = useState(5)
  const [editTitle, setEditTitle] = useState('')
  const [editComment, setEditComment] = useState('')

  useEffect(() => {
    fetchReviews()
  }, [])

  const fetchReviews = async () => {
    try {
      setLoading(true)
      const response = await authenticatedFetch('/api/customer/reviews/my-reviews')

      if (response.ok) {
        const data = await response.json()
        setReviews(data.reviews || [])
      } else {
        debugLog.error('Failed to fetch reviews', {
          service: 'customer-reviews',
          operation: 'fetchReviews',
        })
      }
    } catch (error) {
      debugLog.error('Error fetching reviews', {
        service: 'customer-reviews',
        operation: 'fetchReviews',
      }, error)
    } finally {
      setLoading(false)
    }
  }

  const handleEditClick = (review: Review) => {
    setEditingReview(review)
    setEditRating(review.rating)
    setEditTitle(review.title || '')
    setEditComment(review.comment)
  }

  const handleSaveEdit = async () => {
    if (!editingReview) return

    try {
      setIsSaving(true)
      const response = await authenticatedFetch(
        `/api/customer/reviews/${editingReview.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rating: editRating,
            title: editTitle || null,
            comment: editComment,
          }),
        }
      )

      if (response.ok) {
        // Refresh reviews list
        await fetchReviews()
        setEditingReview(null)
      } else {
        const errorData = await response.json()
        alert(`Failed to update review: ${errorData.error}`)
      }
    } catch (error) {
      debugLog.error('Error updating review', {
        service: 'customer-reviews',
        operation: 'updateReview',
      }, error)
      alert('An error occurred while updating your review')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteClick = (review: Review) => {
    setDeletingReview(review)
  }

  const handleConfirmDelete = async () => {
    if (!deletingReview) return

    try {
      setIsDeleting(true)
      const response = await authenticatedFetch(
        `/api/customer/reviews/${deletingReview.id}`,
        {
          method: 'DELETE',
        }
      )

      if (response.ok) {
        // Refresh reviews list
        await fetchReviews()
        setDeletingReview(null)
      } else {
        const errorData = await response.json()
        alert(`Failed to delete review: ${errorData.error}`)
      }
    } catch (error) {
      debugLog.error('Error deleting review', {
        service: 'customer-reviews',
        operation: 'deleteReview',
      }, error)
      alert('An error occurred while deleting your review')
    } finally {
      setIsDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-teal-600"></div>
      </div>
    )
  }

  if (reviews.length === 0) {
    return (
      <div className="text-center py-8">
        <Star className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No reviews yet</p>
        <p className="text-sm text-muted-foreground mt-2">
          Reviews you write will appear here
        </p>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-4">
        {reviews.map((review) => (
          <Card key={review.id}>
            <CardContent className="p-4">
              {/* Review Content */}
              <div className="space-y-2">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h4 className="font-medium">{review.productName || review.therapyName || 'Unknown Product'}</h4>
                    <div className="flex items-center gap-2">
                      {/* Star Rating */}
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= review.rating
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                      {/* Status Badge */}
                      <Badge variant={getStatusColor(review.status)} className="flex items-center gap-1">
                        {getStatusIcon(review.status)}
                        {review.status}
                      </Badge>
                      {review.isVerifiedPurchase && (
                        <Badge variant="outline" className="text-xs">
                          Verified Purchase
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditClick(review)}
                      disabled={review.status === 'REJECTED'}
                      className="flex items-center gap-1"
                    >
                      <Edit className="h-3 w-3" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(review)}
                      className="flex items-center gap-1 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </Button>
                  </div>
                </div>

                {/* Review Title */}
                {review.title && (
                  <h5 className="font-medium">{review.title}</h5>
                )}

                {/* Review Comment */}
                <p className="text-sm text-muted-foreground">{review.comment}</p>

                {/* Review Date */}
                <p className="text-xs text-muted-foreground">
                  Reviewed on {formatDateWithTimezone(review.createdAt, 'MMM dd, yyyy')}
                  {review.updatedAt !== review.createdAt && (
                    <span> (edited {formatDateWithTimezone(review.updatedAt, 'MMM dd, yyyy')})</span>
                  )}
                </p>

                {/* Status Message */}
                {review.status === 'PENDING' && (
                  <div className="text-xs text-yellow-600 bg-yellow-50 p-2 rounded">
                    Your review is pending approval
                  </div>
                )}
                {review.status === 'REJECTED' && (
                  <div className="text-xs text-red-600 bg-red-50 p-2 rounded">
                    This review was rejected and cannot be edited
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingReview} onOpenChange={(open) => !open && setEditingReview(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Review</DialogTitle>
            <DialogDescription>
              Editing your review will set it back to pending status for re-approval
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Rating */}
            <div className="space-y-2">
              <Label>Rating</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setEditRating(star)}
                    className="focus:outline-none"
                  >
                    <Star
                      className={`h-6 w-6 cursor-pointer ${
                        star <= editRating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300 hover:text-yellow-200'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title (optional)</Label>
              <Input
                id="edit-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Summarize your experience"
                maxLength={100}
              />
            </div>

            {/* Comment */}
            <div className="space-y-2">
              <Label htmlFor="edit-comment">Review</Label>
              <Textarea
                id="edit-comment"
                value={editComment}
                onChange={(e) => setEditComment(e.target.value)}
                placeholder="Share your thoughts about this product"
                rows={4}
                maxLength={1000}
              />
              <p className="text-xs text-muted-foreground text-right">
                {editComment.length}/1000
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditingReview(null)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={isSaving || !editComment.trim() || editComment.length > 1000}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingReview} onOpenChange={(open) => !open && setDeletingReview(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Review</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this review? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
