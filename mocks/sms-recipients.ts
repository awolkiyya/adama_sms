
export type RecipientPaymentStatus = "PAID" | "UNPAID" | "UNKNOWN";
export type RecipientMembershipStatus = "ACTIVE" | "REMOVED";

export interface SmsRecipient {
  id: string;
  tin: string;
  full_name: string;
  business_name: string;
  phone_number: string;
  annual_period: string;
  payment_status: RecipientPaymentStatus;
  membership_status: RecipientMembershipStatus;
  sms_eligible: boolean;
  last_sms_sent_at: string | null;
}

export const smsRecipientsMockData: SmsRecipient[] = [
  {
    id: "REC-001",
    tin: "0012345678",
    full_name: "Abebe Bekele",
    business_name: "Abebe Electronics",
    phone_number: "0911234567",
    annual_period: "2026/2027",
    payment_status: "UNPAID",
    membership_status: "ACTIVE",
    sms_eligible: true,
    last_sms_sent_at: "2026-12-05T10:30:00",
  },
  {
    id: "REC-002",
    tin: "0023456789",
    full_name: "Kebede Alemu",
    business_name: "Kebede Clothing Shop",
    phone_number: "0922345678",
    annual_period: "2026/2027",
    payment_status: "PAID",
    membership_status: "ACTIVE",
    sms_eligible: true,
    last_sms_sent_at: "2026-12-03T09:15:00",
  },
  {
    id: "REC-003",
    tin: "0034567890",
    full_name: "Hana Mohammed",
    business_name: "Hana General Trading",
    phone_number: "0913456789",
    annual_period: "2026/2027",
    payment_status: "UNKNOWN",
    membership_status: "ACTIVE",
    sms_eligible: true,
    last_sms_sent_at: null,
  },
  {
    id: "REC-004",
    tin: "0045678901",
    full_name: "Dawit Tadesse",
    business_name: "Dawit Building Materials",
    phone_number: "0934567890",
    annual_period: "2026/2027",
    payment_status: "UNPAID",
    membership_status: "ACTIVE",
    sms_eligible: false,
    last_sms_sent_at: null,
  },
  {
    id: "REC-005",
    tin: "0056789012",
    full_name: "Mekdes Girma",
    business_name: "Mekdes Cosmetics",
    phone_number: "0945678901",
    annual_period: "2026/2027",
    payment_status: "PAID",
    membership_status: "ACTIVE",
    sms_eligible: true,
    last_sms_sent_at: "2026-12-01T14:20:00",
  },
  {
    id: "REC-006",
    tin: "0067890123",
    full_name: "Mohammed Hassan",
    business_name: "Hassan Furniture",
    phone_number: "0915678901",
    annual_period: "2026/2027",
    payment_status: "UNKNOWN",
    membership_status: "ACTIVE",
    sms_eligible: true,
    last_sms_sent_at: null,
  },
  {
    id: "REC-007",
    tin: "0078901234",
    full_name: "Selamawit Bekele",
    business_name: "Selamawit Food Store",
    phone_number: "0926789012",
    annual_period: "2026/2027",
    payment_status: "UNPAID",
    membership_status: "REMOVED",
    sms_eligible: false,
    last_sms_sent_at: "2026-10-15T08:00:00",
  },
  {
    id: "REC-008",
    tin: "0089012345",
    full_name: "Tesfaye Worku",
    business_name: "Tesfaye Mobile Shop",
    phone_number: "0937890123",
    annual_period: "2026/2027",
    payment_status: "PAID",
    membership_status: "ACTIVE",
    sms_eligible: true,
    last_sms_sent_at: "2026-12-07T11:00:00",
  },
  {
    id: "REC-009",
    tin: "0090123456",
    full_name: "Rahel Fikru",
    business_name: "Rahel Supermarket",
    phone_number: "0918901234",
    annual_period: "2025/2026",
    payment_status: "UNPAID",
    membership_status: "ACTIVE",
    sms_eligible: true,
    last_sms_sent_at: "2026-06-20T10:00:00",
  },
  {
    id: "REC-010",
    tin: "0101234567",
    full_name: "Yonas Girma",
    business_name: "Yonas Hardware",
    phone_number: "0929012345",
    annual_period: "2025/2026",
    payment_status: "PAID",
    membership_status: "ACTIVE",
    sms_eligible: true,
    last_sms_sent_at: "2026-06-18T13:00:00",
  },
];
