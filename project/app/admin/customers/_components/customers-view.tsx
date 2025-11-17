"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';

import { CustomersList } from "@/app/admin/customers/_components/customers-list";

// Constants
const COMPONENT_NAME = "CustomersView";
const ENTER_KEY = "Enter";
const SEARCH_PLACEHOLDER = "Search customers...";
const MAX_SEARCH_WIDTH = "max-w-sm";

type CustomerStatus = "all" | "active" | "inactive";

/**
 * Customer management view with search and filtering capabilities
 */
export function CustomersView() {
  const [listKey, setListKey] = useState(0);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  /**
   * Handle search execution
   */
  const handleSearch = (): void => {
    setSearch(searchInput);
    setListKey((previousKey) => previousKey + 1);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
        <p className="text-muted-foreground">
          Manage and track all customer information, history, and engagement metrics.
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className={`relative flex-1 ${MAX_SEARCH_WIDTH}`}>
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder={SEARCH_PLACEHOLDER}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === ENTER_KEY) {
                handleSearch();
              }
            }}
            className="pl-8"
          />
        </div>
        <Button onClick={handleSearch}>
          Search
        </Button>
      </div>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Customers</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="inactive">Inactive</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="space-y-4">
          <CustomersList key={listKey} search={search} />
        </TabsContent>
        <TabsContent value="active" className="space-y-4">
          <CustomersList key={listKey} search={search} />
        </TabsContent>
        <TabsContent value="inactive" className="space-y-4">
          <CustomersList key={listKey} search={search} />
        </TabsContent>
      </Tabs>
    </div>
  );
}