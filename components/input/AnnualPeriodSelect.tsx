
"use client";

import { useCallback, useRef } from "react";
import { CalendarDays } from "lucide-react";


import { annualPeriodService } from "@/services/annual-period-service";

import type { AnnualPeriod } from "@/types/annual-period";
import { AsyncDropdown } from "./AsyncDropdown";

/* =========================================================
   TYPES
========================================================= */

interface AnnualPeriodSelectProps {
  value: string | null;

  onChange: (
    periodId: string,
    period: AnnualPeriod
  ) => void;

  disabled?: boolean;
}

/* =========================================================
   CONSTANTS
========================================================= */

const PAGE_SIZE = 20;

/* =========================================================
   COMPONENT
========================================================= */

export function AnnualPeriodSelect({
  value,
  onChange,
  disabled = false,
}: AnnualPeriodSelectProps) {
  /*
   * Prevent selecting the default active period more than once
   * during the initial dropdown loading process.
   */
  const defaultSelectionHandledRef = useRef(false);

  /* =====================================================
     FETCH ANNUAL PERIODS
  ===================================================== */

  const fetchPeriods = useCallback(
    async ({
      search,
      page,
      pageSize,
    }: {
      search: string;
      page: number;
      pageSize: number;
    }) => {
      const response = await annualPeriodService.getAll({
        search: search.trim() || undefined,
        page,
        per_page: pageSize,
        sort_by: "year",
        sort_direction: "desc",
      });

      if (!response.success) {
        throw new Error(
          response.message || "Failed to retrieve annual periods."
        );
      }

      const periods = response.data ?? [];

      /*
       * Automatically select the active period when:
       * - No period is currently selected.
       * - The initial unfiltered page is loaded.
       * - An active period exists in the returned results.
       */
      if (
        page === 1 &&
        !search.trim() &&
        value === null &&
        !defaultSelectionHandledRef.current
      ) {
        const activePeriod = periods.find(
          (period) => period.status === "ACTIVE"
        );

        if (activePeriod) {
          defaultSelectionHandledRef.current = true;

          onChange(activePeriod.id, activePeriod);
        }
      }

      return {
        data: periods,
        total: response.meta?.total ?? periods.length,
      };
    },
    [value, onChange]
  );

  /* =====================================================
     FETCH SELECTED PERIOD
  ===================================================== */

  const fetchPeriodById = useCallback(
    async (id: string): Promise<AnnualPeriod | null> => {
      const response = await annualPeriodService.getById(id);

      if (!response.success || !response.data) {
        return null;
      }

      return response.data;
    },
    []
  );

  /* =====================================================
     HANDLE SELECTION
  ===================================================== */

  const handleSelectionChange = useCallback(
    (periodId: string, period: AnnualPeriod) => {
      defaultSelectionHandledRef.current = true;

      onChange(periodId, period);
    },
    [onChange]
  );

  /* =====================================================
     UI
  ===================================================== */

  return (
    <div className="flex w-full items-center gap-2 sm:w-[260px]">
      <CalendarDays className="size-4 shrink-0 text-muted-foreground" />

      <div className="min-w-0 flex-1">
        <AsyncDropdown<AnnualPeriod, string>
          value={value}
          onChange={handleSelectionChange}
          fetchData={fetchPeriods}
          fetchItemById={fetchPeriodById}
          valueField="id"
          displayField="name"
          placeholder="Select annual period"
          pageSize={PAGE_SIZE}
          debounceTime={300}
          disabled={disabled}
          renderLabel={(period) => period.name}
          renderOption={(period) => (
            <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
              <span className="truncate font-medium">
                {period.name}
              </span>

              <span className="shrink-0 text-xs text-muted-foreground">
                {period.status === "ACTIVE"
                  ? "Active"
                  : period.status === "DRAFT"
                    ? "Draft"
                    : period.status === "CLOSED"
                      ? "Closed"
                      : "Archived"}
              </span>
            </div>
          )}
        />
      </div>
    </div>
  );
}
