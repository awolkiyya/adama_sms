
import { api } from "@/lib/api/api-client";
import { normalizeApiError } from "@/lib/api/api-error";

import type {
  DashboardFilters,
  DashboardResponse,
} from "@/types/dashboard";

const BASE_URL = "/dashboard";

/* =========================================================
   DASHBOARD SERVICE
========================================================= */

export const dashboardService = {
  /**
   * Retrieve dashboard summary.
   *
   * @param filters Optional annual period filter.
   */
  async getDashboard(
    filters: DashboardFilters = {}
  ): Promise<DashboardResponse> {
    try {
      const response = await api.get<DashboardResponse>(BASE_URL, {
        params: {
          annual_period_id: filters.annual_period_id || undefined,
        },
      });

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
