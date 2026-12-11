
export type NotificationType =
  | "PAYMENT_REMINDER"
  | "PENALTY_NOTICE";

export type NotificationTimingType =
  | "BEFORE"
  | "AFTER";

export interface NotificationSetting {
  id: number;
  name: string;
  notification_type: NotificationType;
  timing_type: NotificationTimingType;
  days_offset: number;
  is_enabled: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface NotificationSettingFilters {
  search?: string;
  notification_type?: NotificationType;
  timing_type?: NotificationTimingType;
  is_enabled?: boolean;
  sort_by?:
    | "name"
    | "notification_type"
    | "timing_type"
    | "days_offset"
    | "is_enabled"
    | "sort_order"
    | "created_at";
  sort_direction?: "asc" | "desc";
  per_page?: number;
  page?: number;
}

export interface NotificationSettingPaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
  has_more: boolean;
}

export interface NotificationSettingListResponse {
  success: boolean;
  message: string;
  data: NotificationSetting[];
  errors: unknown | null;
  meta: NotificationSettingPaginationMeta;
}

export interface NotificationSettingResponse {
  success: boolean;
  message: string;
  data: NotificationSetting;
  errors: unknown | null;
  meta: Record<string, unknown>;
}

export interface CreateNotificationSettingPayload {
  name: string;
  notification_type: NotificationType;
  timing_type: NotificationTimingType;
  days_offset: number;
  is_enabled?: boolean;
  sort_order?: number;
}

export type UpdateNotificationSettingPayload =
  Partial<CreateNotificationSettingPayload>;
