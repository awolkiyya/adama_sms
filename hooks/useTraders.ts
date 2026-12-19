
"use client";

import { useQuery } from "@tanstack/react-query";

import type {
  TraderFilters,
  TraderListResponse,
  TraderResponse,
} from "@/types/trader";

import { traderService } from "@/services/trader-service";

/*
|--------------------------------------------------------------------------
| Query Keys
|--------------------------------------------------------------------------
*/

export const traderKeys = {
  all: ["traders"] as const,

  lists: () => [...traderKeys.all, "list"] as const,

  list: (filters: TraderFilters) =>
    [...traderKeys.lists(), filters] as const,

  details: () => [...traderKeys.all, "detail"] as const,

  detail: (id: string) =>
    [...traderKeys.details(), id] as const,
};

/*
|--------------------------------------------------------------------------
| Normalize Trader Filters
|--------------------------------------------------------------------------
*/

function normalizeTraderFilters(
  filters: TraderFilters,
): TraderFilters {
  return {
    ...filters,

    search: filters.search?.trim() || undefined,

    min_license_count:
      filters.min_license_count ?? undefined,

    max_license_count:
      filters.max_license_count ?? undefined,

    cursor: filters.cursor || undefined,

    per_page: filters.per_page ?? 10,

    sort_by: filters.sort_by ?? "created_at",

    sort_direction: filters.sort_direction ?? "desc",
  };
}

/*
|--------------------------------------------------------------------------
| Trader List
|--------------------------------------------------------------------------
*/

interface UseTradersOptions {
  enabled?: boolean;
}

export function useTraders(
  filters: TraderFilters = {},
  options: UseTradersOptions = {},
) {
  const normalizedFilters =
    normalizeTraderFilters(filters);

  return useQuery<TraderListResponse, Error>({
    queryKey: traderKeys.list(normalizedFilters),

    queryFn: () =>
      traderService.getAll(normalizedFilters),

    enabled: options.enabled ?? true,

    // Keep previous records visible during pagination.
    placeholderData: (previousData) => previousData,

    staleTime: 30 * 1000,
  });
}

/*
|--------------------------------------------------------------------------
| Trader Details
|--------------------------------------------------------------------------
*/

interface UseTraderOptions {
  enabled?: boolean;
}

export function useTrader(
  id: string,
  options: UseTraderOptions = {},
) {
  return useQuery<TraderResponse, Error>({
    queryKey: traderKeys.detail(id),

    queryFn: () => traderService.getById(id),

    enabled: Boolean(id) && (options.enabled ?? true),

    staleTime: 60 * 1000,
  });
}
