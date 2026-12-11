
"use client";

import { useMemo, useState } from "react";
import {
  Check,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import type { DataTableFilter } from "./data-table-toolbar";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface DataTableFilterSheetProps {
  filters: DataTableFilter[];
  onReset?: () => void;
  triggerLabel?: string;
  title?: string;
  description?: string;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function DataTableFilterSheet({
  filters,
  onReset,
  triggerLabel = "Filters",
  title = "Filter Records",
  description = "Choose the filters you want to apply to the records.",
  className,
}: DataTableFilterSheetProps) {
  const [open, setOpen] = useState(false);

  const [draftValues, setDraftValues] = useState<
    Record<string, string>
  >({});

  /* ------------------------------------------------------------------------ */
  /* Active filter count                                                      */
  /* ------------------------------------------------------------------------ */

  const activeFilterCount = useMemo(() => {
    return filters.filter(
      (filter) =>
        filter.value !== "ALL" &&
        filter.value !== "all" &&
        filter.value !== "",
    ).length;
  }, [filters]);

  const hasActiveFilters = activeFilterCount > 0;

  /* ------------------------------------------------------------------------ */
  /* Initialize draft values                                                  */
  /* ------------------------------------------------------------------------ */

  function initializeDraftValues() {
    const initialValues: Record<string, string> = {};

    filters.forEach((filter) => {
      initialValues[filter.id] = filter.value;
    });

    setDraftValues(initialValues);
  }

  /* ------------------------------------------------------------------------ */
  /* Handle sheet visibility                                                  */
  /* ------------------------------------------------------------------------ */

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      initializeDraftValues();
    }

    setOpen(nextOpen);
  }

  /* ------------------------------------------------------------------------ */
  /* Update draft value                                                       */
  /* ------------------------------------------------------------------------ */

  function handleFilterChange(
    filterId: string,
    value: string,
  ) {
    setDraftValues((previous) => ({
      ...previous,
      [filterId]: value,
    }));
  }

  /* ------------------------------------------------------------------------ */
  /* Apply filters                                                            */
  /* ------------------------------------------------------------------------ */

  function handleApply() {
    filters.forEach((filter) => {
      const nextValue =
        draftValues[filter.id] ?? filter.value;

      if (nextValue !== filter.value) {
        filter.onChange(nextValue);
      }
    });

    setOpen(false);
  }

  /* ------------------------------------------------------------------------ */
  /* Reset filters                                                            */
  /* ------------------------------------------------------------------------ */

  function handleReset() {
    const resetValues: Record<string, string> = {};

    filters.forEach((filter) => {
      const defaultOption =
        filter.options.find(
          (option) =>
            option.value === "ALL" ||
            option.value === "all" ||
            option.value === "",
        ) ?? filter.options[0];

      resetValues[filter.id] = defaultOption?.value ?? "";
    });

    setDraftValues(resetValues);

    if (onReset) {
      onReset();
    } else {
      filters.forEach((filter) => {
        const resetValue = resetValues[filter.id] ?? "";

        if (filter.value !== resetValue) {
          filter.onChange(resetValue);
        }
      });
    }

    setOpen(false);
  }

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <Sheet
      open={open}
      onOpenChange={handleOpenChange}
    >
      <SheetTrigger
        className={cn(
          "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          hasActiveFilters &&
            "border-primary/50 bg-primary/5 text-primary",
          className,
        )}
      >
        <SlidersHorizontal className="size-4" />

        <span>{triggerLabel}</span>

        {hasActiveFilters && (
          <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
            {activeFilterCount}
          </span>
        )}
      </SheetTrigger>

      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 sm:max-w-md"
      >
        {/* Header */}
        <SheetHeader className="border-b px-5 py-5 text-left">
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-md bg-primary/10">
              <SlidersHorizontal className="size-4 text-primary" />
            </div>

            <div className="min-w-0">
              <SheetTitle>{title}</SheetTitle>

              <SheetDescription className="mt-1">
                {description}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Filter controls */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {filters.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <SlidersHorizontal className="mb-3 size-8 text-muted-foreground" />

              <p className="text-sm font-medium">
                No filters available
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                There are currently no filters to display.
              </p>
            </div>
          ) : (
            filters.map((filter) => (
              <div key={filter.id} className="space-y-2">
                <label
                  htmlFor={`sheet-filter-${filter.id}`}
                  className="text-sm font-medium"
                >
                  {filter.label}
                </label>

                <select
                  id={`sheet-filter-${filter.id}`}
                  value={
                    draftValues[filter.id] ?? filter.value
                  }
                  onChange={(event) =>
                    handleFilterChange(
                      filter.id,
                      event.target.value,
                    )
                  }
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {filter.options.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <SheetFooter className="border-t px-5 py-4 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={!hasActiveFilters}
            className="gap-2"
          >
            <RotateCcw className="size-4" />
            Reset filters
          </Button>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              className="gap-2"
            >
              <X className="size-4" />
              Cancel
            </Button>

            <Button
              type="button"
              onClick={handleApply}
              className="gap-2"
            >
              <Check className="size-4" />
              Apply Filters
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
