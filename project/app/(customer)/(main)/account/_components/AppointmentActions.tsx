"use client";

import { useState, useEffect } from "react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { X, AlertTriangle } from "lucide-react";

import { TimeService } from "@/shared/services/timezone/TimeService";
import { useAuthenticatedFetch } from "@/features/auth/hooks/use-authenticated-fetch";
import { debugLog } from "@/shared/utils/debug";

// Constants
const COMPONENT_NAME = "AppointmentActions";
const API_ENDPOINT = "/api/customer/appointments";
const DEFAULT_TIMEZONE = "UTC";
const MINIMUM_CANCELLATION_HOURS = 24;
const MILLISECONDS_PER_HOUR = 1000 * 60 * 60;

const APPOINTMENT_STATUS = {
  CANCELLED: "cancelled",
  COMPLETED: "completed",
} as const;

const SUCCESS_MESSAGES = {
  CANCELLED: "Appointment cancelled successfully.",
} as const;

const ERROR_MESSAGES = {
  CANCEL_FAILED: "Failed to cancel appointment",
  ELIGIBILITY_CHECK_FAILED: "Error checking cancellation eligibility",
} as const;

const WARNINGS = {
  MODIFICATION_RESTRICTED: "Appointments cannot be modified within 24 hours",
} as const;

const DIALOG_TITLES = {
  CANCEL: "Cancel Appointment",
} as const;

const BUTTON_LABELS = {
  CANCEL: "Cancel",
  KEEP_APPOINTMENT: "Keep Appointment",
  CANCEL_APPOINTMENT: "Cancel Appointment",
  CANCELLING: "Cancelling...",
} as const;

const DATE_FORMAT = "PPP p zzz";

type AppointmentStatus = typeof APPOINTMENT_STATUS[keyof typeof APPOINTMENT_STATUS];

interface AppointmentActionItem {
  id: string;
  status: string;
  appointmentTime?: string;
  appointmentDate?: string;
}

interface AppointmentActionsProps {
  appointment: AppointmentActionItem;
  onSuccess: () => void;
}

/**
 * Component for handling appointment actions (cancel, reschedule)
 * with timezone-aware time display and validation
 */
export function AppointmentActions({
  appointment,
  onSuccess
}: AppointmentActionsProps) {
  const { authenticatedFetch } = useAuthenticatedFetch();
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [customerTimezone, setCustomerTimezone] = useState<string>(DEFAULT_TIMEZONE);

  /**
   * Detect and set customer's timezone on component mount
   */
  useEffect(() => {
    const detectedTimezone = TimeService.getBrowserTimezone();
    setCustomerTimezone(detectedTimezone);
  }, []);

  /**
   * Check if appointment can be modified based on time restrictions
   */
  const canModifyAppointment = (): boolean => {
    const timeField = appointment.appointmentTime || appointment.appointmentDate;
    if (!timeField) return true;

    try {
      const appointmentTime = new Date(timeField);
      if (isNaN(appointmentTime.getTime())) return false;

      const userTimezone = TimeService.getBrowserTimezone();
      const nowInUserTimezone = new Date(
        TimeService.getCurrentTimeInTimezone(userTimezone)
      );

      const hoursUntilAppointment =
        (appointmentTime.getTime() - nowInUserTimezone.getTime()) / MILLISECONDS_PER_HOUR;

      return hoursUntilAppointment >= MINIMUM_CANCELLATION_HOURS;
    } catch (error) {
      debugLog.error(
        ERROR_MESSAGES.ELIGIBILITY_CHECK_FAILED,
        { component: COMPONENT_NAME },
        error
      );
      return false;
    }
  };

  /**
   * Handle appointment cancellation with proper error handling
   */
  const handleCancel = async (): Promise<void> => {
    setLoading(true);
    try {
      debugLog.info(
        "Attempting to cancel appointment",
        { component: COMPONENT_NAME },
        { appointmentId: appointment.id }
      );

      const response = await authenticatedFetch(API_ENDPOINT, {
        method: "PUT",
        body: JSON.stringify({
          appointmentId: appointment.id,
          action: "cancel",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || ERROR_MESSAGES.CANCEL_FAILED);
      }

      debugLog.info(
        "Appointment cancelled successfully",
        { component: COMPONENT_NAME },
        { appointmentId: appointment.id }
      );

      // NOTE: Using alert temporarily - should be replaced with toast notification system
      alert(SUCCESS_MESSAGES.CANCELLED);

      setIsCancelOpen(false);
      onSuccess();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : ERROR_MESSAGES.CANCEL_FAILED;

      debugLog.error(
        "Failed to cancel appointment",
        { component: COMPONENT_NAME },
        error
      );

      // NOTE: Using alert temporarily - should be replaced with toast notification system
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Check if appointment is in a final state (cancelled or completed)
   */
  const isAppointmentFinal = (): boolean => {
    const statusLower = appointment.status.toLowerCase();
    return (
      statusLower === APPOINTMENT_STATUS.CANCELLED ||
      statusLower === APPOINTMENT_STATUS.COMPLETED
    );
  };

  // Don't show actions for finalized appointments
  if (isAppointmentFinal()) {
    return null;
  }

  // Show warning if appointment cannot be modified
  if (!canModifyAppointment()) {
    return (
      <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" />
          {WARNINGS.MODIFICATION_RESTRICTED}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-2">
        {/* Temporarily commented out reschedule functionality */}
        {/* <Button
          onClick={() => setIsRescheduleOpen(true)}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          <Calendar className="h-4 w-4" />
          Reschedule
        </Button> */}
        <Button
          onClick={() => setIsCancelOpen(true)}
          variant="outline"
          size="sm"
          className="flex items-center gap-2 text-destructive hover:bg-destructive hover:text-destructive-foreground"
        >
          <X className="h-4 w-4" />
          {BUTTON_LABELS.CANCEL}
        </Button>
      </div>

      {/* Reschedule Dialog - Temporarily commented out */}
      {/* <Dialog open={isRescheduleOpen} onOpenChange={setIsRescheduleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Reschedule Appointment
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">
                Current appointment: {appointment.appointmentTime 
                  ? TimeService.formatWithLabel(
                      TimeService.fromUTC(appointment.appointmentTime, customerTimezone),
                      customerTimezone,
                      'PPP p zzz'
                    )
                  : 'Not scheduled'
                }
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-date">New Date</Label>
                <Input
                  id="new-date"
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  min={TimeService.getCurrentTimeInTimezone(TimeService.getBrowserTimezone()).split('T')[0]}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-time">New Time</Label>
                <Input
                  id="new-time"
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                />
              </div>
            </div>

            <div className="text-sm text-muted-foreground bg-blue-50 dark:bg-blue-950 p-3 rounded-lg">
              <p className="font-medium mb-1">Please Note:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Your new appointment time will need admin confirmation</li>
                <li>You'll receive an email once confirmed</li>
                <li>Appointments must be scheduled at least 24 hours in advance</li>
              </ul>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsRescheduleOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button onClick={handleReschedule} disabled={loading}>
              {loading ? 'Rescheduling...' : 'Reschedule Appointment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog> */}

      {/* Cancel Dialog */}
      <Dialog open={isCancelOpen} onOpenChange={setIsCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              {DIALOG_TITLES.CANCEL}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-lg">
              <p className="text-sm">
                Are you sure you want to cancel your appointment scheduled for{' '}
                <strong>
                  {(appointment.appointmentTime || appointment.appointmentDate)
                    ? TimeService.formatWithLabel(
                        TimeService.fromUTC(
                          (appointment.appointmentTime || appointment.appointmentDate)!,
                          customerTimezone
                        ),
                        customerTimezone,
                        DATE_FORMAT
                      )
                    : "TBD"
                  }
                </strong>?
              </p>
            </div>

            <div className="text-sm text-muted-foreground space-y-2">
              <p className="font-medium">Cancellation Policy:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Cancellations must be made at least 24 hours in advance</li>
                <li>You can reschedule instead of cancelling if you prefer</li>
                <li>Cancelled appointments can be rebooked later</li>
              </ul>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCancelOpen(false)}
              disabled={loading}
            >
              {BUTTON_LABELS.KEEP_APPOINTMENT}
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={loading}
            >
              {loading ? BUTTON_LABELS.CANCELLING : BUTTON_LABELS.CANCEL_APPOINTMENT}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}