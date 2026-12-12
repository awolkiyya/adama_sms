
export type NotificationType =
  | "PAYMENT_REMINDER"
  | "PENALTY_NOTICE";

export type NotificationTimingType =
  | "BEFORE"
  | "AFTER";

/**
 * Daily notification time in 24-hour HH:mm format.
 * Example: "08:00"
 */
export type NotificationTime = string;

/**
 * Notification setting returned by the API.
 */
export interface NotificationSetting {
  id: number;
  name: string;
  notification_type: NotificationType;
  timing_type: NotificationTimingType;
  days_offset: number;

  /**
   * Daily sending times.
   * Example: ["08:00", "12:00", "17:00"]
   *
   * Optional for backward compatibility with existing records.
   */
  notification_times?: NotificationTime[] | null;

  is_enabled: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/**
 * Filters for listing notification settings.
 */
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

/**
 * Pagination metadata.
 */
export interface NotificationSettingPaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
  has_more: boolean;
}

/**
 * Paginated notification settings response.
 */
export interface NotificationSettingListResponse {
  success: boolean;
  message: string;
  data: NotificationSetting[];
  errors: unknown | null;
  meta: NotificationSettingPaginationMeta;
}

/**
 * Single notification setting response.
 */
export interface NotificationSettingResponse {
  success: boolean;
  message: string;
  data: NotificationSetting;
  errors: unknown | null;
  meta: Record<string, unknown>;
}

/**
 * Payload for creating a notification setting.
 *
 * notification_times is required when creating a new rule.
 */
export interface CreateNotificationSettingPayload {
  name: string;
  notification_type: NotificationType;
  timing_type: NotificationTimingType;
  days_offset: number;

  /**
   * One or more unique daily sending times.
   * Example: ["08:00", "12:00", "17:00"]
   */
  notification_times: NotificationTime[];

  is_enabled?: boolean;
  sort_order?: number;
}

/**
 * Payload for updating an existing notification setting.
 */
export type UpdateNotificationSettingPayload =
  Partial<CreateNotificationSettingPayload>;
