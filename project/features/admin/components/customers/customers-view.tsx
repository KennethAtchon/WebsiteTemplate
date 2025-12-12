/**
 * Customers View Component - Modern SaaS Design
 *
 * Customer management view with search and filtering capabilities.
 */

"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";

import { CustomersList } from "@/features/admin/components/customers/customers-list";
import { useTranslations } from "next-intl";
import type { PaginatedUsers } from "@/shared/services/db/services/user-service";

const MAX_SEARCH_WIDTH = "max-w-sm";
const ENTER_KEY = "Enter";

interface CustomersViewProps {
  initialUsers?: PaginatedUsers;
}

export function CustomersView({ initialUsers }: CustomersViewProps = {}) {
  const t = useTranslations();
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  const handleSearch = (): void => {
    setSearch(searchInput);
  };

  return (
    <>
      {/* Search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className={`relative flex-1 ${MAX_SEARCH_WIDTH}`}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder={t("admin_customers_search_placeholder")}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === ENTER_KEY) {
                handleSearch();
              }
            }}
            className="pl-9 h-11"
          />
        </div>
        <Button onClick={handleSearch} className="shadow-sm">
          {t("admin_customers_search")}
        </Button>
      </div>

      {/* Status Tabs */}
      <Tabs
        value={statusFilter}
        onValueChange={(value) =>
          setStatusFilter(value as "all" | "active" | "inactive")
        }
        className="space-y-6"
      >
        <TabsList className="grid w-full grid-cols-3 h-auto p-1 bg-muted/50">
          <TabsTrigger
            value="all"
            className="data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            {t("admin_customers_all")}
          </TabsTrigger>
          <TabsTrigger
            value="active"
            className="data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            {t("admin_customers_active")}
          </TabsTrigger>
          <TabsTrigger
            value="inactive"
            className="data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            {t("admin_customers_inactive")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4 mt-6">
          <CustomersList
            search={search}
            status="all"
            initialUsers={initialUsers}
          />
        </TabsContent>
        <TabsContent value="active" className="space-y-4 mt-6">
          <CustomersList
            search={search}
            status="active"
            initialUsers={initialUsers}
          />
        </TabsContent>
        <TabsContent value="inactive" className="space-y-4 mt-6">
          <CustomersList
            search={search}
            status="inactive"
            initialUsers={initialUsers}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
