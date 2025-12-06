/**
 * Contact Messages Page - Modern SaaS Design
 *
 * Admin page for viewing and managing customer contact messages.
 * Note: Must remain client component due to data fetching and state management.
 */

"use client";

import { useEffect, useState } from "react";
import {
  MoreHorizontal,
  Mail,
  Loader2,
  AlertCircle,
  MessageSquare,
} from "lucide-react";
import { useAuthenticatedFetch } from "@/features/auth/hooks/use-authenticated-fetch";
import { TimeService } from "@/shared/services/timezone/TimeService";
import { debugLog } from "@/shared/utils/debug";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";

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

const DEFAULT_TIMEZONE = "UTC";
const DATE_FORMAT = "MMM d, yyyy h:mm a zzz";

export default function ContactMessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { authenticatedFetchJson } = useAuthenticatedFetch();
  const [adminTimezone, setAdminTimezone] = useState<string>(DEFAULT_TIMEZONE);

  useEffect(() => {
    const detectedTimezone = TimeService.getBrowserTimezone();
    debugLog.info("Detected admin timezone", {
      service: "admin-contact-messages",
      operation: "detectTimezone",
      timezone: detectedTimezone,
    });
    setAdminTimezone(detectedTimezone);
  }, []);

  useEffect(() => {
    async function fetchMessages() {
      try {
        const data = await authenticatedFetchJson<ContactMessagesResponse>(
          "/api/shared/contact-messages"
        );
        setMessages(data.messages);
        debugLog.info("Contact messages loaded successfully", {
          service: "admin-contact-messages",
          operation: "fetchMessages",
          count: data.messages.length,
        });
      } catch (err) {
        const errorMessage = (err as Error).message;
        debugLog.error(
          "Failed to fetch contact messages",
          {
            service: "admin-contact-messages",
            operation: "fetchMessages",
          },
          err
        );
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    }
    fetchMessages();
  }, [authenticatedFetchJson]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Loading contact messages...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <span className="font-medium">Error: {error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <MessageSquare className="h-6 w-6 text-primary" />
          </div>
          Contact Messages
        </h1>
        <p className="text-muted-foreground text-lg">
          View and manage customer inquiries and support requests
        </p>
      </div>

      {/* Messages Table */}
      <Card className="border-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl">All Messages</CardTitle>
              <CardDescription className="mt-1">
                {messages.length}{" "}
                {messages.length === 1 ? "message" : "messages"} received
              </CardDescription>
            </div>
            <Badge variant="secondary" className="text-sm">
              <Mail className="h-3 w-3 mr-1" />
              {messages.length} Total
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">Name</TableHead>
                  <TableHead className="font-semibold">Email</TableHead>
                  <TableHead className="font-semibold">Phone</TableHead>
                  <TableHead className="font-semibold">Subject</TableHead>
                  <TableHead className="font-semibold">Message</TableHead>
                  <TableHead className="font-semibold">Received At</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {messages.length > 0 ? (
                  messages.map((msg) => (
                    <TableRow
                      key={msg.id}
                      className="hover:bg-muted/50 transition-colors"
                    >
                      <TableCell className="font-medium">{msg.name}</TableCell>
                      <TableCell>
                        <a
                          href={`mailto:${msg.email}`}
                          className="text-primary hover:underline"
                        >
                          {msg.email}
                        </a>
                      </TableCell>
                      <TableCell>
                        {msg.phone || (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {msg.subject}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-md">
                        <p className="text-sm line-clamp-2">{msg.message}</p>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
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
                      <div className="flex flex-col items-center justify-center gap-2">
                        <MessageSquare className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">
                          No contact messages found.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
