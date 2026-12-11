
export type SmsTemplateStatus = "ACTIVE" | "INACTIVE";

export type SmsTemplateCategory =
  | "PAYMENT_REMINDER"
  | "REGISTRATION"
  | "ANNOUNCEMENT"
  | "PENALTY_NOTICE"
  | "GENERAL";

export interface SmsTemplate {
  id: string;
  name: string;
  category: SmsTemplateCategory;
  message: string;
  status: SmsTemplateStatus;
  updated_at: string;
  updated_by: string;
}

export const smsTemplatesMockData: SmsTemplate[] = [
  {
    id: "TPL-001",
    name: "Annual Payment Reminder",
    category: "PAYMENT_REMINDER",
    message:
      "Dear {{trader_name}}, your annual trade payment for {{annual_period}} is pending. Please complete your payment before {{payment_deadline}}.",
    status: "ACTIVE",
    updated_at: "2026-12-01",
    updated_by: "System Administrator",
  },
  {
    id: "TPL-002",
    name: "Payment Confirmation",
    category: "PAYMENT_REMINDER",
    message:
      "Dear {{trader_name}}, your payment for {{annual_period}} has been recorded successfully. Thank you.",
    status: "ACTIVE",
    updated_at: "2026-11-28",
    updated_by: "System Administrator",
  },
  {
    id: "TPL-003",
    name: "New Registration Notice",
    category: "REGISTRATION",
    message:
      "Dear {{trader_name}}, your trade registration has been recorded. Please contact the Trade Office for further information.",
    status: "ACTIVE",
    updated_at: "2026-11-20",
    updated_by: "System Administrator",
  },
  {
    id: "TPL-004",
    name: "Final Payment Notice",
    category: "PENALTY_NOTICE",
    message:
      "Dear {{trader_name}}, our records indicate that your annual payment remains outstanding. Please contact the Trade Office immediately.",
    status: "ACTIVE",
    updated_at: "2026-11-15",
    updated_by: "System Administrator",
  },
  {
    id: "TPL-005",
    name: "Trade Office Announcement",
    category: "ANNOUNCEMENT",
    message:
      "Dear trader, {{announcement_message}}. For more information, contact Adama City Trade Office.",
    status: "ACTIVE",
    updated_at: "2026-11-10",
    updated_by: "System Administrator",
  },
  {
    id: "TPL-006",
    name: "General Information",
    category: "GENERAL",
    message:
      "Dear {{trader_name}}, {{message_content}}. Adama City Trade Office.",
    status: "INACTIVE",
    updated_at: "2026-10-25",
    updated_by: "System Administrator",
  },
  {
    id: "TPL-007",
    name: "Registration Deadline",
    category: "REGISTRATION",
    message:
      "Dear {{trader_name}}, please complete your annual trade registration for {{annual_period}} before {{payment_deadline}}.",
    status: "INACTIVE",
    updated_at: "2026-10-12",
    updated_by: "System Administrator",
  },
];
