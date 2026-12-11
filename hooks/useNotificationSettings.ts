
"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { notificationSettingService } from "@/services/notification-setting-service";

import type {
  CreateNotificationSettingPayload,
  NotificationSettingFilters,
  UpdateNotificationSettingPayload,
} from "@/types/notification-setting";

export const notificationSettingKeys = {
  all: ["notification-settings"] as const,

  lists: () =>
    [...notificationSettingKeys.all, "list"] as const,

  list: (filters: NotificationSettingFilters) =>
    [...notificationSettingKeys.lists(), filters] as const,

  details: () =>
    [...notificationSettingKeys.all, "detail"] as const,

  detail: (id: number) =>
    [...notificationSettingKeys.details(), id] as const,
};

/*
|--------------------------------------------------------------------------
| LIST NOTIFICATION SETTINGS
|--------------------------------------------------------------------------
*/

export function useNotificationSettings(
  filters: NotificationSettingFilters = {},
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: notificationSettingKeys.list(filters),

    queryFn: () =>
      notificationSettingService.getAll(filters),

    enabled: options.enabled ?? true,

    placeholderData: (previousData) => previousData,

    staleTime: 30 * 1000,
  });
}

/*
|--------------------------------------------------------------------------
| SINGLE NOTIFICATION SETTING
|--------------------------------------------------------------------------
*/

export function useNotificationSetting(
  id: number,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: notificationSettingKeys.detail(id),

    queryFn: () =>
      notificationSettingService.getById(id),

    enabled: Boolean(id) && (options.enabled ?? true),

    staleTime: 60 * 1000,
  });
}

/*
|--------------------------------------------------------------------------
| CREATE NOTIFICATION SETTING
|--------------------------------------------------------------------------
*/

export function useCreateNotificationSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      payload: CreateNotificationSettingPayload,
    ) => notificationSettingService.create(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: notificationSettingKeys.all,
      });
    },
  });
}

/*
|--------------------------------------------------------------------------
| UPDATE NOTIFICATION SETTING
|--------------------------------------------------------------------------
*/

export function useUpdateNotificationSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: UpdateNotificationSettingPayload;
    }) =>
      notificationSettingService.update(id, payload),

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: notificationSettingKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: notificationSettingKeys.detail(
          variables.id,
        ),
      });
    },
  });
}

/*
|--------------------------------------------------------------------------
| DELETE NOTIFICATION SETTING
|--------------------------------------------------------------------------
*/

export function useDeleteNotificationSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      notificationSettingService.delete(id),

    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({
        queryKey: notificationSettingKeys.all,
      });

      queryClient.removeQueries({
        queryKey: notificationSettingKeys.detail(id),
      });
    },
  });
}
