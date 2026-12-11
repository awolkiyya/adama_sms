import { api, initializeCsrf } from "@/lib/api/api-client";
import { normalizeApiError } from "@/lib/api/api-error";

import type {
  TraderFilters,
  TraderListResponse,
  TraderResponse,
} from "@/types/trader";

const BASE_URL = "/traders";

export const traderService = {
  /**
   * Retrieve paginated traders with optional filters.
   */
  async getAll(
    filters: TraderFilters = {},
  ): Promise<TraderListResponse> {
    try {
      const response = await api.get<TraderListResponse>(BASE_URL, {
        params: filters,
      });

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Retrieve one trader with annual registration history.
   */
  async getById(id: string): Promise<TraderResponse> {
    try {
      const response = await api.get<TraderResponse>(
        `${BASE_URL}/${id}`,
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};