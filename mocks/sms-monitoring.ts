
export type SmsSubmissionStatus =
  | "ACCEPTED"
  | "FAILED"
  | "PENDING"
  | "DELIVERED"
  | "UNDELIVERED";

export interface SmsDeliveryLog {
  id: string;
  campaign_id: string;
  campaign_name: string;
  recipient_name: string;
  phone_number: string;
  message: string;
  status: SmsSubmissionStatus;
  gateway_response: string;
  submitted_at: string;
  delivered_at: string | null;
}

export const smsDeliveryLogsMockData: SmsDeliveryLog[] = [
  {
    id: "SMS-0001",
    campaign_id: "CAM-001",
    campaign_name: "Annual Payment Reminder",
    recipient_name: "Abebe Bekele",
    phone_number: "0911234567",
    message: "Your annual trade payment is pending. Please complete your payment.",
    status: "ACCEPTED",
    gateway_response: "Request accepted by SMS gateway",
    submitted_at: "2026-12-09T08:15:00",
    delivered_at: null,
  },
  {
    id: "SMS-0002",
    campaign_id: "CAM-001",
    campaign_name: "Annual Payment Reminder",
    recipient_name: "Kebede Alemu",
    phone_number: "0922345678",
    message: "Your annual trade payment is pending. Please complete your payment.",
    status: "FAILED",
    gateway_response: "Invalid phone number",
    submitted_at: "2026-12-09T08:15:10",
    delivered_at: null,
  },
  {
    id: "SMS-0003",
    campaign_id: "CAM-001",
    campaign_name: "Annual Payment Reminder",
    recipient_name: "Hana Mohammed",
    phone_number: "0913456789",
    message: "Your annual trade payment is pending. Please complete your payment.",
    status: "PENDING",
    gateway_response: "Waiting for gateway response",
    submitted_at: "2026-12-09T08:16:00",
    delivered_at: null,
  },
  {
    id: "SMS-0004",
    campaign_id: "CAM-002",
    campaign_name: "Payment Deadline Notification",
    recipient_name: "Dawit Tadesse",
    phone_number: "0934567890",
    message: "Please complete your annual trade payment before the deadline.",
    status: "ACCEPTED",
    gateway_response: "Request accepted by SMS gateway",
    submitted_at: "2026-12-08T14:20:00",
    delivered_at: null,
  },
  {
    id: "SMS-0005",
    campaign_id: "CAM-002",
    campaign_name: "Payment Deadline Notification",
    recipient_name: "Mekdes Girma",
    phone_number: "0945678901",
    message: "Please complete your annual trade payment before the deadline.",
    status: "ACCEPTED",
    gateway_response: "Request accepted by SMS gateway",
    submitted_at: "2026-12-08T14:21:00",
    delivered_at: null,
  },
  {
    id: "SMS-0006",
    campaign_id: "CAM-003",
    campaign_name: "Registration Announcement",
    recipient_name: "Mohammed Hassan",
    phone_number: "0915678901",
    message: "Annual trade registration is now open.",
    status: "FAILED",
    gateway_response: "Gateway rejected request",
    submitted_at: "2026-12-07T11:10:00",
    delivered_at: null,
  },
  {
    id: "SMS-0007",
    campaign_id: "CAM-003",
    campaign_name: "Registration Announcement",
    recipient_name: "Selamawit Bekele",
    phone_number: "0926789012",
    message: "Annual trade registration is now open.",
    status: "ACCEPTED",
    gateway_response: "Request accepted by SMS gateway",
    submitted_at: "2026-12-07T11:11:00",
    delivered_at: null,
  },
  {
    id: "SMS-0008",
    campaign_id: "CAM-004",
    campaign_name: "Outstanding Payment Reminder",
    recipient_name: "Tesfaye Worku",
    phone_number: "0937890123",
    message: "Your annual payment remains outstanding. Please contact the Trade Office.",
    status: "UNDELIVERED",
    gateway_response: "Delivery failure reported by provider",
    submitted_at: "2026-12-06T09:00:00",
    delivered_at: null,
  },
  {
    id: "SMS-0009",
    campaign_id: "CAM-004",
    campaign_name: "Outstanding Payment Reminder",
    recipient_name: "Rahel Fikru",
    phone_number: "0918901234",
    message: "Your annual payment remains outstanding. Please contact the Trade Office.",
    status: "DELIVERED",
    gateway_response: "Delivery confirmed by provider",
    submitted_at: "2026-12-06T09:01:00",
    delivered_at: "2026-12-06T09:01:35",
  },
  {
    id: "SMS-0010",
    campaign_id: "CAM-004",
    campaign_name: "Outstanding Payment Reminder",
    recipient_name: "Yonas Girma",
    phone_number: "0929012345",
    message: "Your annual payment remains outstanding. Please contact the Trade Office.",
    status: "ACCEPTED",
    gateway_response: "Request accepted by SMS gateway",
    submitted_at: "2026-12-06T09:02:00",
    delivered_at: null,
  },
];
