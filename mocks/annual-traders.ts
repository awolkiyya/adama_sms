
export type AnnualPaymentStatus = "PAID" | "UNPAID" | "UNKNOWN";

export type AnnualMembershipStatus = "ACTIVE" | "REMOVED";

export interface AnnualTrader {
  id: string;
  trader_id: string;
  tin: string;
  full_name: string;
  business_name: string;
  phone_number: string;
  payment_status: AnnualPaymentStatus;
  membership_status: AnnualMembershipStatus;
  registered_at: string;
  payment_date: string | null;
}

export const annualTradersMockData: AnnualTrader[] = [
  {
    id: "AT-001",
    trader_id: "TRD-001",
    tin: "0012345678",
    full_name: "Abebe Bekele",
    business_name: "Abebe Electronics",
    phone_number: "0911234567",
    payment_status: "PAID",
    membership_status: "ACTIVE",
    registered_at: "2026-07-12",
    payment_date: "2026-08-02",
  },
  {
    id: "AT-002",
    trader_id: "TRD-002",
    tin: "0023456789",
    full_name: "Kebede Alemu",
    business_name: "Kebede Clothing Shop",
    phone_number: "0922345678",
    payment_status: "UNPAID",
    membership_status: "ACTIVE",
    registered_at: "2026-07-15",
    payment_date: null,
  },
  {
    id: "AT-003",
    trader_id: "TRD-003",
    tin: "0034567890",
    full_name: "Hana Mohammed",
    business_name: "Hana General Trading",
    phone_number: "0913456789",
    payment_status: "UNKNOWN",
    membership_status: "ACTIVE",
    registered_at: "2026-07-20",
    payment_date: null,
  },
  {
    id: "AT-004",
    trader_id: "TRD-004",
    tin: "0045678901",
    full_name: "Dawit Tadesse",
    business_name: "Dawit Building Materials",
    phone_number: "0934567890",
    payment_status: "PAID",
    membership_status: "ACTIVE",
    registered_at: "2026-08-02",
    payment_date: "2026-08-15",
  },
  {
    id: "AT-005",
    trader_id: "TRD-005",
    tin: "0056789012",
    full_name: "Mekdes Girma",
    business_name: "Mekdes Cosmetics",
    phone_number: "0945678901",
    payment_status: "UNPAID",
    membership_status: "ACTIVE",
    registered_at: "2026-08-10",
    payment_date: null,
  },
  {
    id: "AT-006",
    trader_id: "TRD-006",
    tin: "0067890123",
    full_name: "Mohammed Hassan",
    business_name: "Hassan Furniture",
    phone_number: "0915678901",
    payment_status: "UNKNOWN",
    membership_status: "ACTIVE",
    registered_at: "2026-08-18",
    payment_date: null,
  },
  {
    id: "AT-007",
    trader_id: "TRD-007",
    tin: "0078901234",
    full_name: "Selamawit Bekele",
    business_name: "Selamawit Food Store",
    phone_number: "0926789012",
    payment_status: "PAID",
    membership_status: "ACTIVE",
    registered_at: "2026-09-01",
    payment_date: "2026-09-10",
  },
  {
    id: "AT-008",
    trader_id: "TRD-008",
    tin: "0089012345",
    full_name: "Tesfaye Worku",
    business_name: "Tesfaye Mobile Shop",
    phone_number: "0937890123",
    payment_status: "UNPAID",
    membership_status: "REMOVED",
    registered_at: "2026-09-12",
    payment_date: null,
  },
];
