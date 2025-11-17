"use client";

import { useEffect, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { TimeService } from '@/shared/services/timezone/TimeService';
import { debugLog } from '@/shared/utils/debug';

import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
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
import { Button } from '@/shared/components/ui/button';

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  createdAt: string;
}

interface ContactMessagesResponse {
  messages: ContactMessage[];
  pagination: {
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  };
}

// Constants
const DEFAULT_TIMEZONE = 'UTC';
const DATE_FORMAT = 'MMM d, yyyy h:mm a zzz';

/**
 * Contact messages admin page component
 * @returns JSX.Element - The contact messages page
 */
export default function ContactMessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { authenticatedFetchJson } = useAuthenticatedFetch();
  const [adminTimezone, setAdminTimezone] = useState<string>(DEFAULT_TIMEZONE);

  // Detect admin's timezone
  useEffect(() => {
    const detectedTimezone = TimeService.getBrowserTimezone();
    debugLog.info('Detected admin timezone', {
      service: 'admin-contact-messages',
      operation: 'detectTimezone',
      timezone: detectedTimezone
    });
    setAdminTimezone(detectedTimezone);
  }, []);

  useEffect(() => {
    /**
     * Fetches contact messages from the API
     */
    async function fetchMessages() {
      try {
        const data = await authenticatedFetchJson<ContactMessagesResponse>("/api/shared/contact-messages");
        setMessages(data.messages);
        debugLog.info('Contact messages loaded successfully', {
          service: 'admin-contact-messages',
          operation: 'fetchMessages',
          count: data.messages.length
        });
      } catch (err) {
        const errorMessage = (err as Error).message;
        debugLog.error('Failed to fetch contact messages', {
          service: 'admin-contact-messages',
          operation: 'fetchMessages'
        }, err);
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    }
    fetchMessages();
  }, [authenticatedFetchJson]);

  if (loading) {
    return <div>Loading contact messages...</div>;
  }

  if (error) {
    return <div className="text-red-600">Error: {error}</div>;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Contact Messages</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Received At</TableHead>
                <TableHead className="w-[40px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {messages.length > 0 ? (
                messages.map((msg) => (
                  <TableRow
                    key={msg.id}
                    className="odd:bg-white even:bg-gray-50"
                  >
                    <TableCell>{msg.name}</TableCell>
                    <TableCell>{msg.email}</TableCell>
                    <TableCell>{msg.phone || "-"}</TableCell>
                    <TableCell>{msg.subject}</TableCell>
                    <TableCell>{msg.message}</TableCell>
                    <TableCell>
                      {TimeService.formatWithLabel(
                        TimeService.fromUTC(msg.createdAt, adminTimezone),
                        adminTimezone,
                        DATE_FORMAT
                      )}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          {/* Add any actions here if needed */}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            disabled
                            className="text-muted-foreground"
                          >
                            No actions available
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    No contact messages found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
