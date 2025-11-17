"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { Button } from '../ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Input } from '../ui/input';
import { Check, ChevronDown, Search, Loader2 } from 'lucide-react';
import { cn } from '@/shared/utils/utils';
import { debugLog } from '@/shared/utils/debug';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role?: string;
  isActive?: boolean;
}

interface SearchableStaffDropdownProps {
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function SearchableStaffDropdown({
  value,
  onValueChange,
  placeholder = "Search staff by name or email...",
  disabled = false,
  className
}: SearchableStaffDropdownProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { authenticatedFetch } = useAuthenticatedFetch();

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce((term: string) => {
      searchStaff(term);
    }, 300),
    []
  );

  // Search staff members via API
  const searchStaff = async (search: string) => {
    try {
      setLoading(true);
      setError(null);

      debugLog.info('Searching staff members', {
        service: 'searchable-staff-dropdown',
        operation: 'search'
      }, { search });

      const params = new URLSearchParams({
        page: '1',
        limit: '20'
      });

      if (search.trim()) {
        params.set('search', search);
      }
      const url = `/api/staff?${params.toString()}`;
      const response = await authenticatedFetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to search staff members');
      }

      const data = await response.json();

      if (data.staff && Array.isArray(data.staff)) {
        setStaff(data.staff);
        debugLog.info('Staff search successful', {
          service: 'searchable-staff-dropdown',
          operation: 'search'
        }, { count: data.staff.length });
      } else {
        setStaff([]);
      }
    } catch (err) {
      debugLog.error('Staff search failed', {
        component: 'SearchableStaffDropdown',
        operation: 'searchStaff'
      }, err);
      setError('Failed to search staff members');
      setStaff([]);
    } finally {
      setLoading(false);
    }
  };

  // Load all staff when dropdown opens
  useEffect(() => {
    if (open) {
      debouncedSearch(''); // Load all staff initially
    }
  }, [open, debouncedSearch]);

  // Handle search term changes
  useEffect(() => {
    if (open) {
      debouncedSearch(searchTerm);
    }

    return () => {
      debouncedSearch.cancel?.();
    };
  }, [searchTerm, debouncedSearch, open]);

  // Find selected staff member for display
  const selectedStaff = staff.find(s => s.id === value);

  return (
    <Popover open={open && !disabled} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          className={cn(
            "w-full justify-between",
            disabled && "opacity-75 cursor-not-allowed",
            className
          )}
          disabled={disabled}
        >
          {selectedStaff ? (
            <span className="truncate">
              {selectedStaff.name} ({selectedStaff.email})
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <div className="flex items-center border-b px-3">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Input
            placeholder="Type name or email to search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border-0 focus-visible:ring-0 shadow-none"
          />
        </div>
        <div className="max-h-60 overflow-auto">
          {loading && (
            <div className="p-3 text-sm text-muted-foreground flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Searching...
            </div>
          )}

          {error && (
            <div className="p-3 text-sm text-red-500">
              {error}
            </div>
          )}

          {!loading && !error && staff.length === 0 && searchTerm && (
            <div className="p-3 text-sm text-muted-foreground">
              No staff members found matching "{searchTerm}"
            </div>
          )}

          {!loading && !error && staff.length === 0 && !searchTerm && (
            <div className="p-3 text-sm text-muted-foreground">
              No staff members available
            </div>
          )}

          {!loading && !error && staff.length > 0 && staff.map((member) => (
            <div
              key={member.id}
              className={cn(
                "flex items-center px-3 py-2 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground",
                value === member.id && "bg-accent text-accent-foreground"
              )}
              onClick={() => {
                onValueChange(member.id);
                setOpen(false);
                setSearchTerm('');
              }}
            >
              <Check
                className={cn(
                  "mr-2 h-4 w-4",
                  value === member.id ? "opacity-100" : "opacity-0"
                )}
              />
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-medium truncate">{member.name}</span>
                <span className="text-xs text-muted-foreground truncate">{member.email}</span>
                {member.role && (
                  <span className="text-xs text-muted-foreground capitalize">{member.role}</span>
                )}
              </div>
              {!member.isActive && (
                <span className="ml-2 text-xs text-orange-500">Inactive</span>
              )}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Debounce utility function
function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): T & { cancel: () => void } {
  let timeoutId: NodeJS.Timeout | undefined;

  const debounced = ((...args: Parameters<T>) => {
    const later = () => {
      clearTimeout(timeoutId);
      func(...args);
    };

    clearTimeout(timeoutId);
    timeoutId = setTimeout(later, wait);
  }) as T & { cancel: () => void };

  debounced.cancel = () => {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
      timeoutId = undefined;
    }
  };

  return debounced;
}