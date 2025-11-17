"use client";

import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import {
  Plus,
  MoreHorizontal,
  Edit,
  Trash,
  Clock,
  User,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { TimeService } from '@/shared/services/timezone/TimeService';

import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { Dialog, DialogContent } from '@/shared/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table';
import { Alert, AlertDescription } from '@/shared/components/ui/alert';
import { Switch } from '@/shared/components/ui/switch';
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { AvailabilityForm } from "./availability-form";
import debugLog from '@/shared/utils/debug';
import { Availability } from "@/shared/types";
interface AvailabilityWithStaff extends Availability {
  staff: {
    id: string;
    name: string;
    email: string;
  };
}

interface AvailabilitySettingsProps {
  onRefresh?: () => void;
}

const DAYS_OF_WEEK = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"
];

export function AvailabilitySettings({ onRefresh }: AvailabilitySettingsProps) {
  const { authenticatedFetchJson } = useAuthenticatedFetch();
  const [availabilities, setAvailabilities] = useState<AvailabilityWithStaff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingAvailability, setEditingAvailability] = useState<AvailabilityWithStaff | null>(null);

  const fetchAvailabilities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data : { availabilities: (AvailabilityWithStaff & { staff: { id: string; name: string; email: string } })[] } = await authenticatedFetchJson("/api/admin/availabilities");
      setAvailabilities( data.availabilities || []);
    } catch (err: any) {
      setError(err.message || "Failed to fetch availabilities");
      debugLog.error('Failed to fetch availabilities', { component: 'AvailabilitySettings', operation: 'fetchAvailabilities' }, err);
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetchJson]);

  useEffect(() => {
    fetchAvailabilities();
  }, [fetchAvailabilities]);

  const handleCreateAvailability = async () => {
    setIsCreateDialogOpen(false);
    await fetchAvailabilities();
    onRefresh?.();
  };

  const handleEditAvailability = async () => {
    setIsEditDialogOpen(false);
    setEditingAvailability(null);
    await fetchAvailabilities();
    onRefresh?.();
  };

  const handleDeleteAvailability = async (availabilityId: string) => {
    if (!confirm("Are you sure you want to delete this availability pattern? This will not delete existing time slots.")) return;

    try {
      await authenticatedFetchJson(`/api/admin/availabilities?id=${availabilityId}`, {
        method: "DELETE",
      });
      await fetchAvailabilities();
      onRefresh?.();
    } catch (err: any) {
      debugLog.error('Failed to delete availability', { component: 'AvailabilitySettings', operation: 'delete' }, err);
      alert("Failed to delete availability pattern");
    }
  };

  const handleToggleActive = async (availability: AvailabilityWithStaff) => {
    try {
      await authenticatedFetchJson("/api/admin/availabilities", {
        method: "PUT",
        body: JSON.stringify({
          id: availability.id,
          isActive: !availability.isActive,
        }),
      });
      await fetchAvailabilities();
      onRefresh?.();
    } catch (err: any) {
      debugLog.error('Failed to toggle availability status', { component: 'AvailabilitySettings', operation: 'toggleActive' }, err);
      alert("Failed to update availability status");
    }
  };

  const groupByStaff = (availabilities: AvailabilityWithStaff[]) => {
    const grouped = availabilities.reduce((acc, availability) => {
      const staffId = availability.staffId;
      if (!acc[staffId]) {
        acc[staffId] = {
          staff: availability.staff,
          availabilities: [],
        };
      }
      acc[staffId].availabilities.push(availability);
      return acc;
    }, {} as Record<string, { staff: AvailabilityWithStaff['staff']; availabilities: AvailabilityWithStaff[] }>);

    return Object.values(grouped);
  };

  const sortAvailabilities = (availabilities: AvailabilityWithStaff[]) => {
    return availabilities.sort((a, b) => {
      // First sort by first day of week in daysOfWeek array
      const aDaysOfWeek = Array.isArray(a.daysOfWeek) ? a.daysOfWeek as number[] : [];
      const bDaysOfWeek = Array.isArray(b.daysOfWeek) ? b.daysOfWeek as number[] : [];
      const aFirstDay = Math.min(...aDaysOfWeek);
      const bFirstDay = Math.min(...bDaysOfWeek);
      if (aFirstDay !== bFirstDay) {
        return aFirstDay - bFirstDay;
      }
      // Then by start time - convert to Date if it's a string
      const aStartTime = typeof a.startTime === 'string' ? new Date(a.startTime) : a.startTime;
      const bStartTime = typeof b.startTime === 'string' ? new Date(b.startTime) : b.startTime;
      return aStartTime.getTime() - bStartTime.getTime();
    });
  };

  const getDaysDisplay = (daysOfWeek: number[]) => {
    return daysOfWeek
      .sort((a, b) => a - b)
      .map((day) => DAYS_OF_WEEK[day])
      .join(", ");
  };

  const getTimeDisplay = (availability: AvailabilityWithStaff) => {
    // Since availability times are already in local format (AvailabilityFrontend),
    // we just need to extract the time portion for display
    const startTime = format(typeof availability.startTime === 'string' ? new Date(availability.startTime) : availability.startTime, 'HH:mm');
    const endTime = format(typeof availability.endTime === 'string' ? new Date(availability.endTime) : availability.endTime, 'HH:mm');
    const timezoneAbbr = TimeService.getTimezoneAbbreviation(availability.timezone);
    return `${startTime} - ${endTime} (${timezoneAbbr})`;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center space-y-2">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto" />
            <p>Loading availability patterns...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-8">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {error}
              <Button 
                variant="outline" 
                size="sm" 
                onClick={fetchAvailabilities}
                className="ml-4"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const staffGroups = groupByStaff(availabilities);

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Availability Pattern
        </Button>
      </div>

      {staffGroups.length === 0 ? (
        <Card>
          <CardContent className="py-8">
            <div className="text-center text-muted-foreground">
              No availability patterns found.{" "}
              <Button 
                variant="link" 
                onClick={() => setIsCreateDialogOpen(true)}
                className="p-0 h-auto"
              >
                Create your first availability pattern
              </Button>
              .
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {staffGroups.map(({ staff, availabilities: staffAvailabilities }) => (
            <Card key={staff.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  {staff.name}
                  <Badge variant="secondary" className="ml-2">
                    {staffAvailabilities.length} pattern{staffAvailabilities.length !== 1 ? 's' : ''}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Day & Time</TableHead>
                        <TableHead>Valid Period</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-[100px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortAvailabilities(staffAvailabilities).map((availability) => (
                        <TableRow key={availability.id}>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="font-medium">
                                {getDaysDisplay(Array.isArray(availability.daysOfWeek) ? availability.daysOfWeek as number[] : [])}
                              </div>
                              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                                <Clock className="h-3 w-3 mt-0.5 flex-shrink-0" />
                                <div className="break-all">
                                  {getTimeDisplay(availability)}
                                </div>
                              </div>
                              {availability.title && (
                                <div className="text-xs text-muted-foreground font-medium">
                                  {availability.title}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="text-sm">
                                From: {format(new Date(availability.validFrom), "MMM d, yyyy")}
                              </div>
                              {availability.isIndefinite ? (
                                <div className="text-sm text-green-600 font-medium">
                                  Indefinite
                                </div>
                              ) : availability.validUntil ? (
                                <div className="text-sm">
                                  Until: {format(new Date(availability.validUntil), "MMM d, yyyy")}
                                </div>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Switch
                                checked={availability.isActive}
                                onCheckedChange={() => handleToggleActive(availability)}
                              />
                              <Badge variant={availability.isActive ? "default" : "secondary"}>
                                {availability.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <span className="sr-only">Open menu</span>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setEditingAvailability(availability);
                                    setIsEditDialogOpen(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleDeleteAvailability(availability.id)}
                                  className="text-destructive"
                                >
                                  <Trash className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Availability Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <AvailabilityForm
            onSubmit={handleCreateAvailability}
            onClose={() => setIsCreateDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Availability Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          {editingAvailability && (
            <AvailabilityForm
              availability={editingAvailability}
              onSubmit={handleEditAvailability}
              onClose={() => {
                setIsEditDialogOpen(false);
                setEditingAvailability(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}