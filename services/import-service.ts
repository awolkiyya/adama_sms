
import { api, initializeCsrf } from "@/lib/api/api-client";
import { normalizeApiError } from "@/lib/api/api-error";

import type { ApiResponse } from "@/lib/api/api-types";

import type {
  ConfirmImportRequest,
  ImportBatch,
  ImportFilters,
  ImportRow,
  ImportRowFilters,
  PaginatedData,
} from "@/types/import";

export const importService = {
  /**
   * Retrieve paginated import batches.
   */
  async getImports(
    filters: ImportFilters = {},
  ): Promise<ApiResponse<PaginatedData<ImportBatch>>> {
    try {
      const response = await api.get<
        ApiResponse<PaginatedData<ImportBatch>>
      >("/imports", {
        params: filters,
      });

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Retrieve one import batch.
   */
  async getImport(
    importId: string,
  ): Promise<ApiResponse<ImportBatch>> {
    try {
      const response = await api.get<ApiResponse<ImportBatch>>(
        `/imports/${importId}`,
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Retrieve paginated rows for an import preview.
   *
   * Requires:
   * GET /api/v1/imports/{importId}/rows
   */
  async getImportRows(
    importId: string,
    filters: ImportRowFilters = {},
  ): Promise<ApiResponse<PaginatedData<ImportRow>>> {
    try {
      const response = await api.get<
        ApiResponse<PaginatedData<ImportRow>>
      >(`/imports/${importId}/rows`, {
        params: filters,
      });

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Confirm an import batch and start queued processing.
   *
   * Requires:
   * POST /api/v1/imports/{importId}/confirm
   */
  async confirmImport(
    importId: string,
    payload: ConfirmImportRequest,
  ): Promise<ApiResponse<ImportBatch>> {
    try {
      await initializeCsrf();

      const response = await api.post<ApiResponse<ImportBatch>>(
        `/imports/${importId}/confirm`,
        payload,
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
