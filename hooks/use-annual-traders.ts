
"use client";

import { useQuery } from "@tanstack/react-query";

import type {
  AnnualTraderFilters,
  AnnualTraderListResponse,
  AnnualTraderResponse,
} from "@/types/annual-trader";
import { annualTraderService } from "@/services/annual-trader.service";


/*
|--------------------------------------------------------------------------
| Query Keys
|--------------------------------------------------------------------------
*/

export const annualTraderKeys = {
  all: ["annual-traders"] as const,

  lists: () => [...annualTraderKeys.all, "list"] as const,

  list: (filters: AnnualTraderFilters) =>
    [...annualTraderKeys.lists(), filters] as const,

  details: () => [...annualTraderKeys.all, "detail"] as const,

  detail: (id: string) =>
    [...annualTraderKeys.details(), id] as const,
};

/*
|--------------------------------------------------------------------------
| Normalize Annual Trader Filters
|--------------------------------------------------------------------------
*/

function normalizeAnnualTraderFilters(
  filters: AnnualTraderFilters,
): AnnualTraderFilters {
  return {
    ...filters,

    annual_period_id:
      filters.annual_period_id || undefined,

    search:
      filters.search?.trim() || undefined,

    payment_status:
      filters.payment_status || undefined,

    min_license_count:
      filters.min_license_count ?? undefined,

    max_license_count:
      filters.max_license_count ?? undefined,

    cursor:
      filters.cursor || undefined,

    per_page:
      filters.per_page ?? 10,
  };
}

/*
|--------------------------------------------------------------------------
| Annual Trader List
|--------------------------------------------------------------------------
*/

interface UseAnnualTradersOptions {
  enabled?: boolean;
}

export function useAnnualTraders(
  filters: AnnualTraderFilters = {},
  options: UseAnnualTradersOptions = {},
) {
  const normalizedFilters =
    normalizeAnnualTraderFilters(filters);

  return useQuery<AnnualTraderListResponse, Error>({
    queryKey: annualTraderKeys.list(normalizedFilters),

    queryFn: () =>
      annualTraderService.getAll(normalizedFilters),

    // Annual period is required by the backend.
    enabled:
      Boolean(normalizedFilters.annual_period_id) &&
      (options.enabled ?? true),

    // Keep previous records visible while changing cursors.
    placeholderData: (previousData) => previousData,

    staleTime: 30 * 1000,
  });
}

/*
|--------------------------------------------------------------------------
| Annual Trader Details
|--------------------------------------------------------------------------
*/

interface UseAnnualTraderOptions {
  enabled?: boolean;
}

export function useAnnualTrader(
  id: string,
  options: UseAnnualTraderOptions = {},
) {
  return useQuery<AnnualTraderResponse, Error>({
    queryKey: annualTraderKeys.detail(id),

    queryFn: () =>
      annualTraderService.getById(id),

    enabled:
      Boolean(id) &&
      (options.enabled ?? true),

    staleTime: 60 * 1000,
  });
}
