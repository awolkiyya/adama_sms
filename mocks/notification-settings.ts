
export type NotificationType =
  | "PAYMENT_REMINDER"
  | "PENALTY_NOTICE";

export type TimingType = "BEFORE" | "AFTER";

export type NotificationRule = {
  id: number;
  name: string;
  notification_type: NotificationType;
  timing_type: TimingType;
  days_offset: number;
  is_enabled: boolean;
  sort_order: number;
};

export type NotificationPlaceholder = {
  value: string;
  description: string;
};

export const notificationRulesMockData: NotificationRule[] = [
  {
    id: 1,
    name: "First payment reminder",
    notification_type: "PAYMENT_REMINDER",
    timing_type: "BEFORE",
    days_offset: 10,
    is_enabled: true,
    sort_order: 1,
  },
  {
    id: 2,
    name: "Second payment reminder",
    notification_type: "PAYMENT_REMINDER",
    timing_type: "BEFORE",
    days_offset: 5,
    is_enabled: true,
    sort_order: 2,
  },
  {
    id: 3,
    name: "Third payment reminder",
    notification_type: "PAYMENT_REMINDER",
    timing_type: "BEFORE",
    days_offset: 3,
    is_enabled: true,
    sort_order: 3,
  },
  {
    id: 4,
    name: "Final payment reminder",
    notification_type: "PAYMENT_REMINDER",
    timing_type: "BEFORE",
    days_offset: 1,
    is_enabled: true,
    sort_order: 4,
  },
  {
    id: 5,
    name: "First penalty notification",
    notification_type: "PENALTY_NOTICE",
    timing_type: "AFTER",
    days_offset: 1,
    is_enabled: false,
    sort_order: 5,
  },
];

/**
 * Available placeholders used by Laravel SMS messages.
 *
 * Actual message content is maintained in:
 * config/trade_sms.php
 */
export const notificationPlaceholders: NotificationPlaceholder[] = [
  {
    value: "{owner_manager_name}",
    description: "Registered business owner or manager name",
  },
  {
    value: "{business_name}",
    description: "Registered business name",
  },
  {
    value: "{year}",
    description: "Annual trade license period year",
  },
  {
    value: "{payment_deadline}",
    description: "Annual payment deadline",
  },
];

/**
 * Default notification schedule.
 *
 * These are mock frontend values.
 * Production values will come from the Laravel API.
 */
export const notificationScheduleDefaults = {
  paymentReminders: [
    { days: 10, timing: "BEFORE" as const },
    { days: 5, timing: "BEFORE" as const },
    { days: 3, timing: "BEFORE" as const },
    { days: 1, timing: "BEFORE" as const },
  ],

  penaltyNotifications: [
    { days: 1, timing: "AFTER" as const },
  ],
};
