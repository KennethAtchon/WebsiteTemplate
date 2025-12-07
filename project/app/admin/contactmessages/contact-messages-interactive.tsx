/**
 * Contact Messages Interactive Component - Client Component
 *
 * Handles interactive parts of contact messages page: data fetching, filtering, and table rendering
 */

"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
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
import { useTranslations } from "next-intl";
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

export function ContactMessagesInteractive() {
  const t = useTranslations();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { authenticatedFetchJson } = useAuthenticatedFetch();
  const [adminTimezone, setAdminTimezone] = useState<string>(DEFAULT_TIMEZONE);

  // Memoize timezone detection
  useEffect(() => {
    const detectedTimezone = TimeService.getBrowserTimezone();
    debugLog.info("Detected admin timezone", {
      service: "admin-contact-messages",
      operation: "detectTimezone",
      timezone: detectedTimezone,
    });
    setAdminTimezone(detectedTimezone);
  }, []);

  // Memoize fetch function
  const fetchMessages = useCallback(async () => {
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
  }, [authenticatedFetchJson]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Memoize formatted messages with timezone conversion
  const formattedMessages = useMemo(() => {
    return messages.map((msg) => ({
      ...msg,
      formattedDate: TimeService.formatWithLabel(
        TimeService.fromUTC(msg.createdAt, adminTimezone),
        adminTimezone,
        DATE_FORMAT
      ),
    }));
  }, [messages, adminTimezone]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">
            {t("admin.contact.messages.loading")}
          </p>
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
            <span className="font-medium">
              {t("admin.contact.messages.error", { error })}
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl">
              {t("admin.contact.messages.all.messages")}
            </CardTitle>
            <CardDescription className="mt-1">
              {t("admin.contact.messages.count", {
                count: messages.length,
                message:
                  messages.length === 1
                    ? t("admin.contact.messages.message.singular")
                    : t("admin.contact.messages.message.plural"),
              })}
            </CardDescription>
          </div>
          <Badge variant="secondary" className="text-sm">
            <Mail className="h-3 w-3 mr-1" />
            {messages.length} {t("admin.contact.messages.total")}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold">
                  {t("admin.contact.messages.name")}
                </TableHead>
                <TableHead className="font-semibold">
                  {t("admin.contact.messages.email")}
                </TableHead>
                <TableHead className="font-semibold">
                  {t("admin.contact.messages.phone")}
                </TableHead>
                <TableHead className="font-semibold">
                  {t("admin.contact.messages.subject")}
                </TableHead>
                <TableHead className="font-semibold">
                  {t("admin.contact.messages.message")}
                </TableHead>
                <TableHead className="font-semibold">
                  {t("admin.contact.messages.received.at")}
                </TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {formattedMessages.length > 0 ? (
                formattedMessages.map((msg) => (
                  <ContactMessageRow key={msg.id} message={msg} />
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <MessageSquare className="h-8 w-8 text-muted-foreground" />
                      <p className="text-muted-foreground">
                        {t("admin.contact.messages.no.messages")}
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
  );
}

// Memoized row component to prevent unnecessary re-renders
const ContactMessageRow = React.memo(function ContactMessageRow({
  message,
}: {
  message: ContactMessage & { formattedDate: string };
}) {
  const t = useTranslations();

  return (
    <TableRow className="hover:bg-muted/50 transition-colors">
      <TableCell className="font-medium">{message.name}</TableCell>
      <TableCell>
        <a
          href={`mailto:${message.email}`}
          className="text-primary hover:underline"
        >
          {message.email}
        </a>
      </TableCell>
      <TableCell>
        {message.phone || <span className="text-muted-foreground">-</span>}
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="capitalize">
          {message.subject}
        </Badge>
      </TableCell>
      <TableCell className="max-w-md">
        <p className="text-sm line-clamp-2">{message.message}</p>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {message.formattedDate}
      </TableCell>
      <TableCell>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
              <span className="sr-only">
                {t("admin.contact.messages.actions")}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              {t("admin.contact.messages.actions")}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled className="text-muted-foreground">
              {t("admin.contact.messages.no.actions.available")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
});
