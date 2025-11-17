"use client";

import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import {
  MoreHorizontal,
  Trash,
  Calendar,
  Clock,
  User,
  RefreshCw,
  AlertTriangle,
  Ban,
  UserCheck,
} from "lucide-react";
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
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
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import debugLog from '@/shared/utils/debug';

interface TimeSlot {
  id: string;
  staffId: string;
  startTime: Date;
  endTime: Date;
  type: "BOOKED" | "BLOCKED";
  blockReason?: string;
  staff: {
    id: string;
    name: string;
    email: string;
  };
  appointment?: {
    id: string;
    customer: {
      name: string;
      email: string;
    };
    serviceName: string;
    status: string;
  };
}

interface TimeSlotsListProps {
  onRefresh?: () => void;
}

export function TimeSlotsList({ onRefresh }: TimeSlotsListProps) {
  const { authenticatedFetchJson } = useAuthenticatedFetch();
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [filterStatus, setFilterStatus] = useState<"all" | "booked" | "blocked">("all");

  const fetchTimeSlots = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data : { timeslots: {
        id: string;
        staffId: string;
        startTime: Date;
        endTime: Date;
        type: "BOOKED" | "BLOCKED";
        blockReason?: string;
        staff: { id: string; name: string; email: string };
        appointment?: {
          id: string;
          customer: { name: string; email: string };
          serviceName: string;
          status: string;
        };
      }[] } = await authenticatedFetchJson("/api/admin/timeslots");
      setTimeSlots(data.timeslots || []);
    } catch (err: any) {
      setError(err.message || "Failed to fetch time slots");
      debugLog.error('Failed to fetch time slots', { component: 'TimeSlotsList', operation: 'fetchTimeSlots' }, err);
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetchJson]);

  useEffect(() => {
    fetchTimeSlots();
  }, [fetchTimeSlots]);

  const handleDeleteTimeSlot = async (timeSlotId: string) => {
    if (!confirm("Are you sure you want to delete this time slot?")) return;

    try {
      await authenticatedFetchJson(`/api/admin/timeslots/${timeSlotId}`, {
        method: "DELETE",
      });
      await fetchTimeSlots();
      onRefresh?.();
    } catch (err: any) {
      debugLog.error('Failed to delete time slot', { component: 'TimeSlotsList', operation: 'delete' }, err);
      alert("Failed to delete time slot");
    }
  };

  const getStatusBadge = (timeSlot: TimeSlot) => {
    if (timeSlot.type === "BOOKED") {
      return (
        <Badge className="bg-blue-500 hover:bg-blue-600">
          <UserCheck className="h-3 w-3 mr-1" />
          Booked
        </Badge>
      );
    }
    return (
      <Badge className="bg-red-500 hover:bg-red-600">
        <Ban className="h-3 w-3 mr-1" />
        Blocked
      </Badge>
    );
  };

  const groupByStaff = (timeSlots: TimeSlot[]) => {
    const grouped = timeSlots.reduce((acc, timeSlot) => {
      const staffId = timeSlot.staffId;
      if (!acc[staffId]) {
        acc[staffId] = {
          staff: timeSlot.staff || {
            id: staffId,
            name: 'Unknown Staff',
            email: 'unknown@example.com'
          },
          timeSlots: [],
        };
      }
      acc[staffId].timeSlots.push(timeSlot);
      return acc;
    }, {} as Record<string, { staff: TimeSlot['staff']; timeSlots: TimeSlot[] }>);

    return Object.values(grouped);
  };

  const sortTimeSlots = (timeSlots: TimeSlot[]) => {
    return timeSlots.sort((a, b) => {
      // Handle cases where startTime might be undefined or not a Date
      const aTime = a.startTime ? new Date(a.startTime).getTime() : 0;
      const bTime = b.startTime ? new Date(b.startTime).getTime() : 0;
      return aTime - bTime;
    });
  };

  const getTimeDisplay = (timeSlot: TimeSlot) => {
    if (!timeSlot.startTime || !timeSlot.endTime) {
      return 'Invalid time';
    }
    try {
      const startDate = new Date(timeSlot.startTime);
      const endDate = new Date(timeSlot.endTime);
      
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return 'Invalid time';
      }
      
      const startTime = format(startDate, 'HH:mm');
      const endTime = format(endDate, 'HH:mm');
      return `${startTime} - ${endTime}`;
    } catch {
      return 'Invalid time';
    }
  };

  const getFilteredTimeSlots = () => {
    switch (filterStatus) {
      case "booked":
        return timeSlots.filter(slot => slot.type === "BOOKED");
      case "blocked":
        return timeSlots.filter(slot => slot.type === "BLOCKED");
      default:
        return timeSlots;
    }
  };

  const filteredTimeSlots = getFilteredTimeSlots();
  const staffGroups = groupByStaff(filteredTimeSlots);

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center space-y-2">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto" />
            <p>Loading time slots...</p>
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
                onClick={fetchTimeSlots}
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

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-2">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setFilterStatus("all")}
            className={filterStatus === "all" ? "bg-primary text-primary-foreground" : ""}
          >
            All ({timeSlots.length})
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setFilterStatus("booked")}
            className={filterStatus === "booked" ? "bg-primary text-primary-foreground" : ""}
          >
            Booked ({timeSlots.filter(s => s.type === "BOOKED").length})
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setFilterStatus("blocked")}
            className={filterStatus === "blocked" ? "bg-primary text-primary-foreground" : ""}
          >
            Blocked ({timeSlots.filter(s => s.type === "BLOCKED").length})
          </Button>
        </div>
        
        <div className="text-sm text-muted-foreground">
          Note: Available slots are generated on-demand from availability patterns
        </div>
      </div>

      {staffGroups.length === 0 ? (
        <Card>
          <CardContent className="py-8">
            <div className="text-center text-muted-foreground">
              <div className="space-y-2">
                <p>No {filterStatus === "all" ? "" : filterStatus} time slots found.</p>
                <p className="text-sm">
                  {filterStatus === "blocked" 
                    ? "Staff can block time slots from their 'My Schedule' tab."
                    : "Time slots are created when appointments are booked or time is blocked."
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {staffGroups.map(({ staff, timeSlots: staffTimeSlots }) => (
            <Card key={staff.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  {staff.name}
                  <Badge variant="secondary" className="ml-2">
                    {staffTimeSlots.length} slot{staffTimeSlots.length !== 1 ? 's' : ''}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Details</TableHead>
                        <TableHead className="w-[100px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortTimeSlots(staffTimeSlots).map((timeSlot) => (
                        <TableRow key={timeSlot.id}>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                {(() => {
                                  if (!timeSlot.startTime) return 'Invalid date';
                                  try {
                                    const date = new Date(timeSlot.startTime);
                                    return isNaN(date.getTime()) ? 'Invalid date' : format(date, "EEE, MMM d, yyyy");
                                  } catch {
                                    return 'Invalid date';
                                  }
                                })()}
                              </div>
                              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                                <Clock className="h-3 w-3 mt-0.5 flex-shrink-0" />
                                <div className="break-all">
                                  {getTimeDisplay(timeSlot)}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(timeSlot)}
                          </TableCell>
                          <TableCell>
                            {timeSlot.type === "BOOKED" && timeSlot.appointment ? (
                              <div className="space-y-1">
                                <div className="font-medium text-sm">
                                  {timeSlot.appointment.customer.name}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {timeSlot.appointment.serviceName}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {timeSlot.appointment.customer.email}
                                </div>
                                <Badge variant="secondary" className="text-xs">
                                  {timeSlot.appointment.status}
                                </Badge>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                {timeSlot.blockReason && (
                                  <div className="font-medium text-sm">{timeSlot.blockReason}</div>
                                )}
                              </div>
                            )}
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
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleDeleteTimeSlot(timeSlot.id)}
                                  disabled={timeSlot.type === "BOOKED"}
                                  className="text-destructive"
                                >
                                  <Trash className="h-4 w-4 mr-2" />
                                  {timeSlot.type === "BOOKED" ? "Cannot Delete Booking" : "Delete Block"}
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
    </>
  );
}