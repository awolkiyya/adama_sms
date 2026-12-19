
import { api } from "@/lib/api/api-client";
import { normalizeApiError } from "@/lib/api/api-error";

import type {
  AnnualTraderFilters,
  AnnualTraderListResponse,
  AnnualTraderResponse,
} from "@/types/annual-trader";

const BASE_URL = "/annual-traders";

export const annualTraderService = {
  /**
   * Retrieve cursor-paginated annual traders.
   */
  async getAll(
    filters: AnnualTraderFilters = {},
  ): Promise<AnnualTraderListResponse> {
    try {
      const response = await api.get<AnnualTraderListResponse>(
        BASE_URL,
        {
          params: filters,
        },
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Retrieve one annual trader with license details.
   */
  async getById(id: string): Promise<AnnualTraderResponse> {
    try {
      const response = await api.get<AnnualTraderResponse>(
        `${BASE_URL}/${id}`,
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
