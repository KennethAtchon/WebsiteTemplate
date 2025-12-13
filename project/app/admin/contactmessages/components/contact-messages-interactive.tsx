/**
 * Contact Messages Interactive Component - Client Component
 *
 * Handles interactive parts of contact messages page: data fetching, filtering, and table rendering
 */

"use client";

import React, {
  useEffect,
  useState,
  useMemo,
  startTransition,
  useCallback,
} from "react";
import {
  MoreHorizontal,
  Mail,
  Loader2,
  AlertCircle,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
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
import type { PaginatedContactMessages } from "@/shared/services/db/services/contact-service";
import { fetchContactMessagesAction } from "../actions";

const DEFAULT_TIMEZONE = "UTC";
const DATE_FORMAT = "MMM d, yyyy h:mm a zzz";

interface ContactMessagesInteractiveProps {
  initialMessages?: PaginatedContactMessages;
}

export function ContactMessagesInteractive({
  initialMessages,
}: ContactMessagesInteractiveProps = {}) {
  const t = useTranslations();
  const [adminTimezone, setAdminTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [messagesData, setMessagesData] =
    useState<PaginatedContactMessages | null>(initialMessages || null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 50;

  // Memoize timezone detection
  useEffect(() => {
    const detectedTimezone = TimeService.getBrowserTimezone();
    debugLog.info("Detected admin timezone", {
      service: "admin-contact-messages",
      operation: "detectTimezone",
      timezone: detectedTimezone,
    });
    // Use startTransition to batch state updates and avoid cascading renders
    startTransition(() => {
      setAdminTimezone(detectedTimezone);
    });
  }, []);

  // Fetch messages for a specific page
  const fetchPage = useCallback(
    async (page: number) => {
      setLoading(true);
      setError(null);

      try {
        const result = await fetchContactMessagesAction({
          page,
          limit: pageSize,
        });

        if (!result.success) {
          setError(result.error || "Failed to fetch messages");
          return;
        }

        if (result.data) {
          setMessagesData(result.data);
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to fetch messages";
        setError(errorMessage);
        debugLog.error(
          "Failed to fetch contact messages",
          {
            service: "admin-contact-messages",
            operation: "fetchPage",
          },
          err
        );
      } finally {
        setLoading(false);
      }
    },
    [pageSize]
  );

  // Log when messages are loaded
  useEffect(() => {
    if (messagesData) {
      debugLog.info("Contact messages loaded successfully", {
        service: "admin-contact-messages",
        operation: "fetchMessages",
        count: messagesData.messages.length,
        page: messagesData.page,
      });
    }
  }, [messagesData]);

  // Extract messages from data - memoize to avoid dependency issues
  const messages = useMemo(() => messagesData?.messages || [], [messagesData]);
  const pagination = useMemo(
    () =>
      messagesData
        ? {
            page: messagesData.page,
            totalPages: messagesData.totalPages,
            total: messagesData.total,
            hasMore: messagesData.hasMore,
            hasPrevious: messagesData.hasPrevious,
            showing: messagesData.showing,
            from: messagesData.from,
            to: messagesData.to,
          }
        : null,
    [messagesData]
  );

  // Memoize formatted messages with timezone conversion
  const formattedMessages = useMemo(() => {
    const messagesArray = messages || [];
    return messagesArray.map((msg) => {
      const createdAtStr =
        msg.createdAt instanceof Date
          ? msg.createdAt.toISOString()
          : msg.createdAt;
      return {
        ...msg,
        phone: msg.phone || undefined,
        createdAt: createdAtStr,
        formattedDate: TimeService.formatWithLabel(
          TimeService.fromUTC(createdAtStr, adminTimezone),
          adminTimezone,
          DATE_FORMAT
        ),
      };
    });
  }, [messages, adminTimezone]);

  if (!messagesData) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">
            {t("admin_contact_messages_loading")}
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
              {t("admin_contact_messages_error", { error })}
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
              {t("admin_contact_messages_all_messages")}
            </CardTitle>
            <CardDescription className="mt-1">
              {pagination
                ? t("common_pagination_showing", {
                    page: pagination.page,
                    totalPages: pagination.totalPages,
                    total: pagination.total,
                    item: t("admin_contact_messages_message_plural"),
                  })
                : t("admin_contact_messages_count", {
                    count: messages.length,
                    message:
                      messages.length === 1
                        ? t("admin_contact_messages_message_singular")
                        : t("admin_contact_messages_message_plural"),
                  })}
            </CardDescription>
          </div>
          <Badge variant="secondary" className="text-sm">
            <Mail className="h-3 w-3 mr-1" />
            {pagination?.total || messages.length}{" "}
            {t("admin_contact_messages_total")}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold">
                  {t("admin_contact_messages_name")}
                </TableHead>
                <TableHead className="font-semibold">
                  {t("admin_contact_messages_email")}
                </TableHead>
                <TableHead className="font-semibold">
                  {t("admin_contact_messages_phone")}
                </TableHead>
                <TableHead className="font-semibold">
                  {t("admin_contact_messages_subject")}
                </TableHead>
                <TableHead className="font-semibold">
                  {t("admin_contact_messages_message")}
                </TableHead>
                <TableHead className="font-semibold">
                  {t("admin_contact_messages_received_at")}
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
                        {t("admin_contact_messages_no_messages")}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t p-4">
            <div className="text-sm text-muted-foreground">
              {t("common_pagination_showing", {
                page: pagination.page,
                totalPages: pagination.totalPages,
                total: pagination.total,
                item: t("admin_contact_messages_message_plural"),
              })}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchPage(pagination.page - 1)}
                disabled={!pagination.hasPrevious || loading}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                {t("common_pagination_previous")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchPage(pagination.page + 1)}
                disabled={!pagination.hasMore || loading}
              >
                {t("common_pagination_next")}
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center py-4 border-t">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            <span className="text-sm text-muted-foreground">
              {t("admin_contact_messages_loading")}
            </span>
          </div>
        )}

        {error && (
          <div className="p-4 border-t">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm font-medium">{error}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Memoized row component to prevent unnecessary re-renders
const ContactMessageRow = React.memo(function ContactMessageRow({
  message,
}: {
  message: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    subject: string;
    message: string;
    createdAt: string;
    formattedDate: string;
  };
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
                {t("admin_contact_messages_actions")}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              {t("admin_contact_messages_actions")}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled className="text-muted-foreground">
              {t("admin_contact_messages_no_actions_available")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
});
