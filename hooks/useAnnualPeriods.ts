
"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";


import type {
  AnnualPeriodFilters,
  CreateAnnualPeriodPayload,
  UpdateAnnualPeriodPayload,
} from "@/types/annual-period";
import { annualPeriodService } from "@/services/annual-period-service";

/*
|--------------------------------------------------------------------------
| QUERY KEYS
|--------------------------------------------------------------------------
*/

export const annualPeriodKeys = {
  all: ["annual-periods"] as const,

  lists: () => [...annualPeriodKeys.all, "list"] as const,

  list: (filters: AnnualPeriodFilters) =>
    [...annualPeriodKeys.lists(), filters] as const,

  details: () => [...annualPeriodKeys.all, "detail"] as const,

  detail: (id: string) =>
    [...annualPeriodKeys.details(), id] as const,
};

/*
|--------------------------------------------------------------------------
| QUERIES
|--------------------------------------------------------------------------
*/

/**
 * Get paginated annual periods.
 */
export function useAnnualPeriods(
  filters: AnnualPeriodFilters = {}
) {
  return useQuery({
    queryKey: annualPeriodKeys.list(filters),
    queryFn: () => annualPeriodService.getAll(filters),
  });
}

/**
 * Get one annual period by ID.
 */
export function useAnnualPeriod(id: string) {
  return useQuery({
    queryKey: annualPeriodKeys.detail(id),
    queryFn: () => annualPeriodService.getById(id),
    enabled: Boolean(id),
  });
}

/*
|--------------------------------------------------------------------------
| MUTATIONS
|--------------------------------------------------------------------------
*/

/**
 * Create an annual period.
 */
export function useCreateAnnualPeriod() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAnnualPeriodPayload) =>
      annualPeriodService.create(payload),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: annualPeriodKeys.all,
      });
    },
  });
}

/**
 * Update a draft annual period.
 */
export function useUpdateAnnualPeriod() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateAnnualPeriodPayload;
    }) => annualPeriodService.update(id, payload),

    onSuccess: async (_response, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: annualPeriodKeys.all,
        }),
        queryClient.invalidateQueries({
          queryKey: annualPeriodKeys.detail(variables.id),
        }),
      ]);
    },
  });
}

/**
 * Activate an annual period.
 */
export function useActivateAnnualPeriod() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      annualPeriodService.activate(id),

    onSuccess: async (_response, id) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: annualPeriodKeys.all,
        }),
        queryClient.invalidateQueries({
          queryKey: annualPeriodKeys.detail(id),
        }),
      ]);
    },
  });
}

/**
 * Close an annual period.
 */
export function useCloseAnnualPeriod() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      annualPeriodService.close(id),

    onSuccess: async (_response, id) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: annualPeriodKeys.all,
        }),
        queryClient.invalidateQueries({
          queryKey: annualPeriodKeys.detail(id),
        }),
      ]);
    },
  });
}

/**
 * Archive an annual period.
 */
export function useArchiveAnnualPeriod() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      annualPeriodService.archive(id),

    onSuccess: async (_response, id) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: annualPeriodKeys.all,
        }),
        queryClient.invalidateQueries({
          queryKey: annualPeriodKeys.detail(id),
        }),
      ]);
    },
  });
}
