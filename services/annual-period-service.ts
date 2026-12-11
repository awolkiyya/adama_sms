
import { api, initializeCsrf } from "@/lib/api/api-client";
import { normalizeApiError } from "@/lib/api/api-error";

import type {
  AnnualPeriod,
  AnnualPeriodFilters,
  AnnualPeriodListResponse,
  AnnualPeriodResponse,
  CreateAnnualPeriodPayload,
  UpdateAnnualPeriodPayload,
} from "@/types/annual-period";

const BASE_URL = "/annual-periods";

export const annualPeriodService = {
  /**
   * Retrieve annual periods with pagination and filters.
   */
  async getAll(
    filters: AnnualPeriodFilters = {}
  ): Promise<AnnualPeriodListResponse> {
    try {
      const response = await api.get<AnnualPeriodListResponse>(
        BASE_URL,
        { params: filters }
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Retrieve a single annual period.
   */
  async getById(id: string): Promise<AnnualPeriodResponse> {
    try {
      const response = await api.get<AnnualPeriodResponse>(
        `${BASE_URL}/${id}`
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Create a new annual period.
   */
  async create(
    payload: CreateAnnualPeriodPayload
  ): Promise<AnnualPeriodResponse> {
    try {
      await initializeCsrf();

      const response = await api.post<AnnualPeriodResponse>(
        BASE_URL,
        payload
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Update a draft annual period.
   */
  async update(
    id: string,
    payload: UpdateAnnualPeriodPayload
  ): Promise<AnnualPeriodResponse> {
    try {
      await initializeCsrf();

      const response = await api.put<AnnualPeriodResponse>(
        `${BASE_URL}/${id}`,
        payload
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Activate a draft annual period.
   */
  async activate(id: string): Promise<AnnualPeriodResponse> {
    try {
      await initializeCsrf();

      const response = await api.post<AnnualPeriodResponse>(
        `${BASE_URL}/${id}/activate`
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Close an active annual period.
   */
  async close(id: string): Promise<AnnualPeriodResponse> {
    try {
      await initializeCsrf();

      const response = await api.post<AnnualPeriodResponse>(
        `${BASE_URL}/${id}/close`
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  /**
   * Archive a closed annual period.
   */
  async archive(id: string): Promise<AnnualPeriodResponse> {
    try {
      await initializeCsrf();

      const response = await api.post<AnnualPeriodResponse>(
        `${BASE_URL}/${id}/archive`
      );

      return response.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
