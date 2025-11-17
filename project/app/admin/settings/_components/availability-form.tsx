"use client";

import { useState, useEffect, useCallback } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { TimeService } from '@/shared/services/timezone/TimeService';

import { Button } from '@/shared/components/ui/button';
import { Calendar } from '@/shared/components/ui/calendar';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/shared/components/ui/form';
import { Input } from '@/shared/components/ui/input';
import { Switch } from '@/shared/components/ui/switch';
import { DialogHeader, DialogTitle } from '@/shared/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { toast } from "sonner";
import debugLog from '@/shared/utils/debug';
import { parse, format } from 'date-fns';
import { Availability } from "@/shared/types";

const availabilityFormSchema = z.object({
  staffId: z.string().min(1, "Staff member selection is required"),
  daysOfWeek: z.array(z.number().min(0).max(6)).min(1, { message: "At least one day must be selected." }),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  validFrom: z.date({ required_error: "Start date is required." }),
  isIndefinite: z.boolean(),
  validUntil: z.date().optional(),
  isActive: z.boolean(),
  title: z.string().optional(),
  notes: z.string().optional(),
  hasValidityPeriod: z.boolean().optional(),
}).superRefine((data, ctx) => {
  // Validate time range
  if (data.startTime && data.endTime && data.startTime >= data.endTime) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "End time must be after start time",
      path: ["endTime"],
    });
  }

  // Validate date range
  if (!data.isIndefinite && data.validUntil && data.validFrom > data.validUntil) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "End date must be after start date",
      path: ["validUntil"],
    });
  }
});

type AvailabilityFormValues = z.infer<typeof availabilityFormSchema>;

interface Staff {
  id: string;
  name: string;
  email: string;
}

interface AvailabilityFormProps {
  availability?: Availability;
  onSubmit: () => void;
  onClose: () => void;
}

const DAYS_OF_WEEK = [
  { label: "Sunday", value: 0 },
  { label: "Monday", value: 1 },
  { label: "Tuesday", value: 2 },
  { label: "Wednesday", value: 3 },
  { label: "Thursday", value: 4 },
  { label: "Friday", value: 5 },
  { label: "Saturday", value: 6 },
];

export function AvailabilityForm({ availability, onSubmit, onClose }: AvailabilityFormProps) {
  const { authenticatedFetchJson } = useAuthenticatedFetch();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminTimezone, setAdminTimezone] = useState<string>('UTC');

  // Detect admin's timezone
  useEffect(() => {
    const detectedTimezone = TimeService.getBrowserTimezone();
    setAdminTimezone(detectedTimezone);
  }, []);

  const isEditing = !!availability;


  const form = useForm<AvailabilityFormValues>({
    resolver: zodResolver(availabilityFormSchema),
    defaultValues: {
      staffId: availability?.staffId || "",
      daysOfWeek: Array.isArray(availability?.daysOfWeek) 
        ? availability.daysOfWeek as number[]
        : [1], // Default to Monday
      startTime: availability?.startTime ? 
      format(availability.startTime, 'HH:mm') : "09:00",
      endTime: availability?.endTime ? 
      format(availability.endTime, 'HH:mm') : "17:00",
      validFrom: availability?.validFrom ? new Date(availability.validFrom) : new Date(),
      isIndefinite: availability?.isIndefinite ?? true,
      validUntil: availability?.validUntil ? new Date(availability.validUntil) : undefined,
      isActive: availability?.isActive ?? true,
      title: availability?.title || "",
      notes: availability?.notes || "",
      hasValidityPeriod: !!availability?.validUntil,
    },
  });

  const watchDaysOfWeek = form.watch("daysOfWeek");
  const watchHasValidityPeriod = form.watch("hasValidityPeriod");

  const fetchStaff = useCallback(async () => {
    try {
      const data = await authenticatedFetchJson("/api/staff");
      setStaff(data.staff || []);
    } catch (err) {
      debugLog.error('Failed to fetch staff members', { component: 'AvailabilityForm', operation: 'fetchStaff' }, err);
      toast.error("Failed to load staff members");
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetchJson]);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);


  // Update isIndefinite based on hasValidityPeriod
  useEffect(() => {
    if (watchHasValidityPeriod) {
      form.setValue("isIndefinite", false);
    } else {
      form.setValue("isIndefinite", true);
      form.setValue("validUntil", undefined);
    }
  }, [watchHasValidityPeriod, form]);

  const handleSubmit = async (values: AvailabilityFormValues) => {
    try {
      debugLog.debug('Form values submitted', { component: 'AvailabilityForm', operation: 'handleSubmit' }, values);
      
      const baseDate = new Date();
      const startDateTime = parse(values.startTime, 'HH:mm', baseDate);
      const endDateTime = parse(values.endTime, 'HH:mm', baseDate);

      // Create a properly typed AvailabilityFrontend object
      const payloadAvailability: Availability = {
        id: isEditing ? availability.id : "", // Temporary ID for new records
        staffId: values.staffId,
        daysOfWeek: values.daysOfWeek,
        startTime: startDateTime,
        endTime: endDateTime,
        validFrom: values.validFrom,
        validUntil: values.hasValidityPeriod && values.validUntil 
          ? values.validUntil
          : null,
        timezone: adminTimezone,
        isIndefinite: !values.hasValidityPeriod,
        isActive: values.isActive,
        title: values.title || null,
        notes: values.notes || null,
        // Dummy values for required fields (backend will set these)
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      // Remove id field for new records (backend will generate it)
      const finalPayload = isEditing 
        ? payloadAvailability 
        : { ...payloadAvailability, id: undefined };
      
      debugLog.debug('Type-safe payload prepared', { component: 'AvailabilityForm', operation: 'handleSubmit' }, finalPayload);

      await authenticatedFetchJson("/api/admin/availabilities", {
        method: isEditing ? "PUT" : "POST",
        body: JSON.stringify(finalPayload),
      });

      toast.success(isEditing ? "Availability pattern updated successfully" : "Availability pattern created successfully");
      onSubmit();
    } catch (err: any) {
      console.log(err)
      debugLog.error('Failed to save availability pattern', { component: 'AvailabilityForm', operation: 'handleSubmit' }, err);
      toast.error(err.message || "Failed to save availability pattern");
    }
  };

  if (loading) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>Loading...</DialogTitle>
        </DialogHeader>
        <div className="py-8 text-center">Loading form data...</div>
      </>
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {isEditing ? "Edit Availability Pattern" : "Create Availability Pattern"}
        </DialogTitle>
      </DialogHeader>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 pt-4">
          {/* Staff Selection */}
          <FormField
            control={form.control}
            name="staffId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Staff Member</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select staff member" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {staff.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name} ({member.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Days of Week Selection */}
          <FormField
            control={form.control}
            name="daysOfWeek"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Days of Week</FormLabel>
                <FormDescription>
                  Select the days when this availability pattern applies.
                </FormDescription>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
                  {DAYS_OF_WEEK.map((day) => (
                    <div key={day.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`day-${day.value}`}
                        checked={field.value?.includes(day.value) || false}
                        onCheckedChange={(checked) => {
                          const currentDays = field.value || [];
                          if (checked) {
                            field.onChange([...currentDays, day.value]);
                          } else {
                            field.onChange(currentDays.filter((d) => d !== day.value));
                          }
                        }}
                      />
                      <label
                        htmlFor={`day-${day.value}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        {day.label}
                      </label>
                    </div>
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />


          {/* Time Range */}
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="startTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start Time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="endTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End Time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Validity Period Toggle */}
          <FormField
            control={form.control}
            name="hasValidityPeriod"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Set Validity Period</FormLabel>
                  <FormDescription>
                    Optionally set a date range when this availability pattern is active.
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          {/* Validity Date Range */}
          {watchHasValidityPeriod && (
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="validFrom"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Valid From</FormLabel>
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                      className="rounded-md border w-fit"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="validUntil"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Valid Until</FormLabel>
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      disabled={(date) => {
                        const validFrom = form.getValues("validFrom");
                        return validFrom ? date < validFrom : date < new Date(new Date().setHours(0, 0, 0, 0));
                      }}
                      className="rounded-md border w-fit"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

          {/* Active Status */}
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Active Pattern</FormLabel>
                  <FormDescription>
                    When enabled, this availability pattern will be used to generate time slots.
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {isEditing ? "Update Pattern" : "Create Pattern"}
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
}