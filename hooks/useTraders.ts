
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
  return useQuery<TraderListResponse, Error>({
    queryKey: traderKeys.list(filters),

    queryFn: () => traderService.getAll(filters),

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
