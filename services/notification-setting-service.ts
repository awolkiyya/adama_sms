
import {
    api,
    initializeCsrf,
  } from "@/lib/api/api-client";
  
  import { normalizeApiError } from "@/lib/api/api-error";
  
  import type {
    CreateNotificationSettingPayload,
    NotificationSettingFilters,
    NotificationSettingListResponse,
    NotificationSettingResponse,
    UpdateNotificationSettingPayload,
  } from "@/types/notification-setting";
  
  const BASE_URL = "/notification-settings";
  
  export const notificationSettingService = {
    async getAll(
      filters: NotificationSettingFilters = {},
    ): Promise<NotificationSettingListResponse> {
      try {
        const response = await api.get<NotificationSettingListResponse>(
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
  
    async getById(id: number): Promise<NotificationSettingResponse> {
      try {
        const response = await api.get<NotificationSettingResponse>(
          `${BASE_URL}/${id}`,
        );
  
        return response.data;
      } catch (error) {
        throw normalizeApiError(error);
      }
    },
  
    async create(
      payload: CreateNotificationSettingPayload,
    ): Promise<NotificationSettingResponse> {
      try {
        await initializeCsrf();
  
        const response = await api.post<NotificationSettingResponse>(
          BASE_URL,
          payload,
        );
  
        return response.data;
      } catch (error) {
        throw normalizeApiError(error);
      }
    },
  
    async update(
      id: number,
      payload: UpdateNotificationSettingPayload,
    ): Promise<NotificationSettingResponse> {
      try {
        await initializeCsrf();
  
        const response = await api.patch<NotificationSettingResponse>(
          `${BASE_URL}/${id}`,
          payload,
        );
  
        return response.data;
      } catch (error) {
        throw normalizeApiError(error);
      }
    },
  
    async delete(id: number): Promise<void> {
      try {
        await initializeCsrf();
  
        await api.delete(`${BASE_URL}/${id}`);
      } catch (error) {
        throw normalizeApiError(error);
      }
    },
  };
  