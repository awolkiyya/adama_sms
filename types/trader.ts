export type PaymentStatus = "PAID" | "UNPAID";

export type RegistrationStatus = "ACTIVE" | "REMOVED";

export type AnnualPeriodStatus =
  | "DRAFT"
  | "ACTIVE"
  | "CLOSED"
  | "ARCHIVED";

export interface Trader {
  id: string;
  tin: string;
  business_name: string;
  owner_name: string | null;
  phone_number: string;
  last_imported_at: string | null;
  created_at: string;
  updated_at: string;
  annual_traders_count: number;
}

export interface TraderAnnualPeriod {
  id: string;
  name: string;
  year: number;
  status: AnnualPeriodStatus;
  start_date: string;
  end_date: string;
}

export interface TraderAnnualRegistration {
  id: string;
  annual_period_id: string;
  annual_period: TraderAnnualPeriod | null;
  registration_status: RegistrationStatus;
  payment_status: PaymentStatus;
  joined_at: string | null;
  removed_at: string | null;
}

export interface TraderDetails extends Trader {
  annual_traders: TraderAnnualRegistration[];
}

export interface TraderSummary {
  total_traders: number;
  total_annual_registrations: number;
  active_annual_registrations: number;
  paid_annual_registrations: number;
  unpaid_annual_registrations: number;
}

export interface TraderFilters {
  search?: string;
  annual_period_id?: string;
  payment_status?: PaymentStatus;
  registration_status?: RegistrationStatus;
  sort_by?:
    | "tin"
    | "business_name"
    | "owner_name"
    | "phone_number"
    | "last_imported_at"
    | "created_at";
  sort_direction?: "asc" | "desc";
  per_page?: number;
  page?: number;
}

export interface TraderPaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
  has_more: boolean;
  summary: TraderSummary;
}

export interface TraderListResponse {
  success: boolean;
  message: string;
  data: Trader[];
  errors: unknown | null;
  meta: TraderPaginationMeta;
}

export interface TraderResponse {
  success: boolean;
  message: string;
  data: TraderDetails;
  errors: unknown | null;
  meta: Record<string, unknown>;
}