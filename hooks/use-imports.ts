
"use client";

import {
  useQuery,
} from "@tanstack/react-query";

import { importService } from "@/services/import-service";

import type {
  ImportFilters,
  ImportRowFilters,
} from "@/types/import";

// ------------------------------------------------------
// QUERY KEYS
// ------------------------------------------------------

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

// ------------------------------------------------------
// IMPORT LIST
// ------------------------------------------------------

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

// ------------------------------------------------------
// IMPORT DETAIL
// ------------------------------------------------------

/**
 * Retrieve one import batch.
 */
export function useImport(importId: string) {
  return useQuery({
    queryKey: importKeys.detail(importId),

    queryFn: () => importService.getImport(importId),

    enabled: Boolean(importId),

    staleTime: 30 * 1000,

    refetchOnWindowFocus: true,
  });
}

// ------------------------------------------------------
// IMPORT ROWS
// ------------------------------------------------------

/**
 * Retrieve paginated rows for an import batch.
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

    refetchOnWindowFocus: true,

    placeholderData: (previousData) => previousData,
  });
}
