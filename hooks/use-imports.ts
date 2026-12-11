
"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { importService } from "@/services/import-service";

import type {
  ConfirmImportRequest,
  ImportFilters,
  ImportRowFilters,
} from "@/types/import";

export const importKeys = {
  all: ["imports"] as const,

  lists: () => [...importKeys.all, "list"] as const,

  list: (filters: ImportFilters) =>
    [...importKeys.lists(), filters] as const,

  details: () => [...importKeys.all, "detail"] as const,

  detail: (id: string) =>
    [...importKeys.details(), id] as const,

  rows: (id: string, filters: ImportRowFilters) =>
    [...importKeys.all, "rows", id, filters] as const,
};

/**
 * Retrieve paginated import batches.
 */
export function useImports(filters: ImportFilters = {}) {
  return useQuery({
    queryKey: importKeys.list(filters),

    queryFn: () => importService.getImports(filters),

    staleTime: 30 * 1000,

    refetchOnWindowFocus: true,

    placeholderData: (previousData) => previousData,
  });
}

/**
 * Retrieve one import batch.
 */
export function useImport(importId: string) {
  return useQuery({
    queryKey: importKeys.detail(importId),

    queryFn: () => importService.getImport(importId),

    enabled: Boolean(importId),

    staleTime: 30 * 1000,
  });
}

/**
 * Retrieve paginated rows for an import preview.
 */
export function useImportRows(
  importId: string,
  filters: ImportRowFilters = {},
) {
  return useQuery({
    queryKey: importKeys.rows(importId, filters),

    queryFn: () =>
      importService.getImportRows(importId, filters),

    enabled: Boolean(importId),

    staleTime: 30 * 1000,
  });
}

/**
 * Confirm an import batch.
 */
export function useConfirmImport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      importId,
      payload,
    }: {
      importId: string;
      payload: ConfirmImportRequest;
    }) =>
      importService.confirmImport(importId, payload),

    onSuccess: async (_response, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: importKeys.lists(),
        }),

        queryClient.invalidateQueries({
          queryKey: importKeys.detail(variables.importId),
        }),

        queryClient.invalidateQueries({
          queryKey: importKeys.rows(variables.importId, {}),
        }),
      ]);
    },
  });
}
