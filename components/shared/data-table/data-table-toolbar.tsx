
"use client";

import type { ReactNode } from "react";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { DataTableFilterSheet } from "./data-table-filter-sheet";

export interface DataTableFilterOption {
  label: string;
  value: string;
}

export interface DataTableFilter {
  id: string;
  label: string;
  value: string;
  options: DataTableFilterOption[];
  onChange: (value: string) => void;
}

interface DataTableToolbarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: DataTableFilter[];
  actions?: ReactNode;
  onReset?: () => void;
  className?: string;
}

export function DataTableToolbar({
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search records...",
  filters = [],
  actions,
  onReset,
  className,
}: DataTableToolbarProps) {
  const activeFilters = filters.filter(
    (filter) =>
      filter.value !== "ALL" &&
      filter.value !== "all" &&
      filter.value !== "",
  );

  const hasActiveFilters =
    searchValue.trim().length > 0 ||
    activeFilters.length > 0;

  return (
    <div className={cn("w-full", className)}>
      <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
        {/* Search and Filter Controls */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {/* Search */}
          {onSearchChange && (
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={searchValue}
                onChange={(event) =>
                  onSearchChange(event.target.value)
                }
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-9 w-full rounded-md pl-9 pr-9 text-sm"
              />

              {searchValue && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          )}

          {/* Filter Sheet */}
          {filters.length > 0 && (
            <DataTableFilterSheet
              filters={filters}
              onReset={onReset}
            />
          )}

          {/* Reset */}
          {hasActiveFilters && onReset && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-9 shrink-0 gap-1 px-2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
              <span className="hidden sm:inline">
                Reset
              </span>
            </Button>
          )}
        </div>

        {/* Page Actions */}
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
