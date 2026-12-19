
import { api } from "@/lib/api/api-client";
import { normalizeApiError } from "@/lib/api/api-error";

import type { ApiResponse } from "@/lib/api/api-types";

import type {
  ImportBatch,
  ImportFilters,
  ImportRow,
  ImportRowFilters,
  ImportUpload,
  PaginatedData,
} from "@/types/import";

export const importService = {
  /**
   * Retrieve paginated import batches.
   *
   * GET /api/v1/imports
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
   *
   * GET /api/v1/imports/{importId}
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
   * Retrieve paginated rows for an import batch.
   *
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
   * Cancel an upload session that is still accepting chunks.
   *
   * DELETE /api/v1/imports/uploads/{uploadId}
   *
   * The backend is responsible for:
   * - Verifying upload ownership.
   * - Rejecting uploads that are already assembling or completed.
   * - Marking the upload as CANCELLED.
   * - Removing associated chunk records and cleaning up files.
   *
   * This method does not modify browser state. The caller must only
   * clear its local session after the server confirms cancellation.
   */
  async cancelUpload(
    uploadId: string,
  ): Promise<ApiResponse<ImportUpload>> {
    try {
      const response = await api.delete<
        ApiResponse<ImportUpload>
      >(`/imports/uploads/${encodeURIComponent(uploadId)}`);

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
