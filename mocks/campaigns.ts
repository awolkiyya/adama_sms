
export type CampaignStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export interface SmsCampaign {
  id: string;
  name: string;
  message: string;
  annual_period: string;
  status: CampaignStatus;
  recipient_count: number;
  submitted_count: number;
  failed_count: number;
  created_by: string;
  created_at: string;
  scheduled_at: string | null;
  completed_at: string | null;
}

export const campaignsMockData: SmsCampaign[] = [
  {
    id: "CAM-001",
    name: "Annual Tax Payment Reminder",
    message:
      "Dear trader, please complete your annual trade tax payment before the deadline.",
    annual_period: "2026/2027",
    status: "COMPLETED",
    recipient_count: 2500,
    submitted_count: 2470,
    failed_count: 30,
    created_by: "System Administrator",
    created_at: "2026-12-01T09:30:00",
    scheduled_at: null,
    completed_at: "2026-12-01T10:45:00",
  },
  {
    id: "CAM-002",
    name: "Payment Deadline Notification",
    message:
      "This is a reminder that the annual trade payment deadline is approaching.",
    annual_period: "2026/2027",
    status: "SCHEDULED",
    recipient_count: 1800,
    submitted_count: 0,
    failed_count: 0,
    created_by: "System Administrator",
    created_at: "2026-12-08T11:15:00",
    scheduled_at: "2026-12-12T09:00:00",
    completed_at: null,
  },
  {
    id: "CAM-003",
    name: "New Trader Registration Notice",
    message:
      "Please visit the Adama City Trade Office for your annual registration.",
    annual_period: "2026/2027",
    status: "PROCESSING",
    recipient_count: 1200,
    submitted_count: 680,
    failed_count: 12,
    created_by: "System Administrator",
    created_at: "2026-12-09T08:00:00",
    scheduled_at: null,
    completed_at: null,
  },
  {
    id: "CAM-004",
    name: "Outstanding Payment Reminder",
    message:
      "Our records indicate that your annual trade payment is outstanding. Please contact the Trade Office.",
    annual_period: "2026/2027",
    status: "FAILED",
    recipient_count: 950,
    submitted_count: 0,
    failed_count: 950,
    created_by: "System Administrator",
    created_at: "2026-11-28T14:20:00",
    scheduled_at: null,
    completed_at: "2026-11-28T14:35:00",
  },
  {
    id: "CAM-005",
    name: "Annual Registration Announcement",
    message:
      "Annual trader registration for the new period is now open.",
    annual_period: "2026/2027",
    status: "DRAFT",
    recipient_count: 0,
    submitted_count: 0,
    failed_count: 0,
    created_by: "System Administrator",
    created_at: "2026-12-09T10:00:00",
    scheduled_at: null,
    completed_at: null,
  },
  {
    id: "CAM-006",
    name: "Previous Year Payment Notice",
    message:
      "Thank you for completing your annual trade payment.",
    annual_period: "2025/2026",
    status: "CANCELLED",
    recipient_count: 1500,
    submitted_count: 0,
    failed_count: 0,
    created_by: "System Administrator",
    created_at: "2025-10-15T09:00:00",
    scheduled_at: "2025-10-17T08:00:00",
    completed_at: null,
  },
  {
    id: "CAM-007",
    name: "Final Payment Reminder",
    message:
      "Please settle your outstanding annual trade payment as soon as possible.",
    annual_period: "2025/2026",
    status: "COMPLETED",
    recipient_count: 800,
    submitted_count: 790,
    failed_count: 10,
    created_by: "System Administrator",
    created_at: "2025-05-10T08:30:00",
    scheduled_at: null,
    completed_at: "2025-05-10T09:15:00",
  },
  {
    id: "CAM-008",
    name: "Trade Office Announcement",
    message:
      "The Trade Office will provide registration support during regular working hours.",
    annual_period: "2026/2027",
    status: "DRAFT",
    recipient_count: 0,
    submitted_count: 0,
    failed_count: 0,
    created_by: "System Administrator",
    created_at: "2026-12-09T12:00:00",
    scheduled_at: null,
    completed_at: null,
  },
];
