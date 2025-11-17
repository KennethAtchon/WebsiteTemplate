import React, { useState, useEffect, useCallback } from "react";

import { Input } from '@/shared/components/ui/input';
import { Button } from '@/shared/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { debugLog } from '@/shared/utils/debug';
import { Therapy } from "@/shared/types";

// Constants
const MIN_QUANTITY = 1;
const DEFAULT_QUANTITY = 1;
const EMPTY_SELECT_VALUE = "";
const QUANTITY_INPUT_WIDTH = "w-20";
const LOADING_ITEM_VALUE = "loading...";

const PLACEHOLDERS = {
  LOADING: "Loading...",
  ADD_THERAPY: "Add therapy...",
} as const;

const STYLES = {
  SELECTED_ITEM: "flex items-center gap-2 bg-blue-50 rounded px-2 py-1",
  REMOVE_BUTTON: "ml-1 text-xs text-red-500",
  THERAPY_NAME: "flex-1 text-sm",
} as const;

interface TherapySelection {
  therapyId: string;
  quantity: number;
}

interface TherapySelectorProps {
  value: TherapySelection[];
  onChange: (selections: TherapySelection[]) => void;
}

/**
 * Component for selecting therapies with quantities for orders
 */
export function TherapySelector({
  value,
  onChange,
}: TherapySelectorProps) {
  const { authenticatedFetchJson } = useAuthenticatedFetch();
  const [therapies, setTherapies] = useState<Therapy[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  /**
   * Fetch therapies from API with pagination and search support
   */
  const fetchTherapies = useCallback(async (searchTerm = '') => {
    setLoading(true);
    try {
      // Build URL with search parameter
      const params = new URLSearchParams();
      if (searchTerm.trim()) {
        params.set('search', searchTerm.trim());
      }
      params.set('page', '1');
      params.set('limit', '50');

      const url = `/api/public/therapies?${params.toString()}`;

      debugLog.info("Fetching therapies for therapy selector", {}, { searchTerm, url });

      const data = await authenticatedFetchJson<{ therapies: Therapy[]; pagination?: any }>(url);

      if (Array.isArray(data.therapies)) {
        setTherapies(data.therapies);
        debugLog.info("Therapies fetched successfully", {}, {
          count: data.therapies.length,
          searchTerm,
          firstTherapy: data.therapies[0]?.name
        });
      } else {
        debugLog.warn("Invalid therapies data structure");
        setTherapies([]);
      }
    } catch (error) {
      debugLog.error("Failed to fetch therapies", {}, error);
      setTherapies([]);
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetchJson]);

  // Initial fetch
  useEffect(() => {
    fetchTherapies();
  }, [fetchTherapies]);

  // Debounced therapy search effect - always search when searchTerm changes
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchTherapies(searchTerm);
    }, searchTerm.length > 0 ? 300 : 0); // Instant for initial load, 300ms delay for search

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, fetchTherapies]);

  /**
   * Get list of currently selected therapy IDs
   */
  const getSelectedTherapyIds = (): string[] => {
    return value.map((selection) => selection.therapyId);
  };

  const selectedIds = getSelectedTherapyIds();

  /**
   * Add a therapy to the selection
   */
  const handleAddTherapy = (therapyId: string): void => {
    if (!selectedIds.includes(therapyId)) {
      const newSelection: TherapySelection = {
        therapyId,
        quantity: DEFAULT_QUANTITY,
      };
      onChange([...value, newSelection]);
    }
  };

  /**
   * Remove a therapy from the selection
   */
  const handleRemoveTherapy = (therapyId: string): void => {
    const filteredSelections = value.filter(
      (selection) => selection.therapyId !== therapyId
    );
    onChange(filteredSelections);
  };

  /**
   * Update quantity for a specific therapy
   */
  const handleQuantityChange = (therapyId: string, quantity: number): void => {
    const validatedQuantity = Math.max(MIN_QUANTITY, quantity);
    const updatedSelections = value.map((selection) =>
      selection.therapyId === therapyId
        ? { ...selection, quantity: validatedQuantity }
        : selection
    );
    onChange(updatedSelections);
  };

  /**
   * Get therapy name for display
   */
  const getTherapyDisplayName = (therapyId: string): string => {
    const therapy = therapies.find((option) => option.id === therapyId);
    return therapy ? therapy.name : therapyId;
  };

  /**
   * Get available therapy options (not already selected)
   */
  const getAvailableOptions = (): Therapy[] => {
    return therapies.filter((therapy) => !selectedIds.includes(therapy.id));
  };

  const availableOptions = getAvailableOptions();

  return (
    <div className="flex flex-col gap-2">
      {/* Selected therapies display */}
      <div className="flex flex-col gap-2">
        {value.map((selection) => (
          <div key={selection.therapyId} className={STYLES.SELECTED_ITEM}>
            <span className={STYLES.THERAPY_NAME}>
              {getTherapyDisplayName(selection.therapyId)}
            </span>
            <Input
              type="number"
              min={MIN_QUANTITY}
              value={selection.quantity}
              onChange={(event) =>
                handleQuantityChange(
                  selection.therapyId,
                  Number(event.target.value)
                )
              }
              className={QUANTITY_INPUT_WIDTH}
            />
            <button
              type="button"
              className={STYLES.REMOVE_BUTTON}
              onClick={() => handleRemoveTherapy(selection.therapyId)}
              aria-label={`Remove ${getTherapyDisplayName(selection.therapyId)}`}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Add therapy selector */}
      <Popover open={searchOpen} onOpenChange={setSearchOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            className="w-full justify-between"
            disabled={loading}
          >
            {loading ? PLACEHOLDERS.LOADING : PLACEHOLDERS.ADD_THERAPY}
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start" side="bottom" sideOffset={4}>
          <div className="flex items-center border-b px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <Input
              placeholder="Type therapy name to search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border-0 focus-visible:ring-0 shadow-none"
            />
          </div>
          <div className="max-h-60 overflow-auto">
            {loading ? (
              <div className="p-3 text-sm text-muted-foreground">
                {PLACEHOLDERS.LOADING}
              </div>
            ) : availableOptions.length === 0 && searchTerm ? (
              <div className="p-3 text-sm text-muted-foreground">
                No therapies found matching "{searchTerm}"
              </div>
            ) : availableOptions.length === 0 ? (
              <div className="p-3 text-sm text-muted-foreground">
                {selectedIds.length === therapies.length && therapies.length > 0
                  ? "All available therapies have been selected"
                  : "Start typing to search therapies..."
                }
              </div>
            ) : (
              availableOptions.map((therapy) => (
                <div
                  key={therapy.id}
                  className="flex items-center px-3 py-2 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground"
                  onClick={() => {
                    handleAddTherapy(therapy.id);
                    setSearchOpen(false);
                    setSearchTerm('');
                  }}
                >
                  <Check className="mr-2 h-4 w-4 opacity-0" />
                  <div className="flex flex-col">
                    <span className="font-medium">{therapy.name}</span>
                    {therapy.description && (
                      <span className="text-xs text-muted-foreground line-clamp-1">
                        {therapy.description}
                      </span>
                    )}
                    <span className="text-xs text-green-600 font-medium">
                      ${therapy.price.toString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
