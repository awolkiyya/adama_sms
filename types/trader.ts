export type PaymentStatus = "PAID" | "UNPAID";

export type RegistrationStatus = "ACTIVE" | "REMOVED";

export type AnnualPeriodStatus =
  | "DRAFT"
  | "ACTIVE"
  | "CLOSED"
  | "ARCHIVED";

// ======================================================
// TRADER
// ======================================================

export interface Trader {
  id: string;
  tin: string;
  business_name: string;
  owner_name: string | null;
  phone_number: string;

  // Business location
  city: string | null;
  subcity: string | null;
  wereda: string | null;

  last_imported_at: string | null;
  created_at: string;
  updated_at: string;

  annual_traders_count: number;
}

// ======================================================
// ANNUAL PERIOD
// ======================================================

export interface TraderAnnualPeriod {
  id: string;
  name: string;
  year: number;
  status: AnnualPeriodStatus;
  start_date: string;
  end_date: string;
}

// ======================================================
// TRADER ANNUAL REGISTRATION
// ======================================================

export interface TraderAnnualRegistration {
  id: string;
  annual_period_id: string;
  annual_period: TraderAnnualPeriod | null;
  registration_status: RegistrationStatus;
  payment_status: PaymentStatus;
  joined_at: string | null;
  removed_at: string | null;
}

// ======================================================
// TRADER DETAILS
// ======================================================

export interface TraderDetails extends Trader {
  annual_traders: TraderAnnualRegistration[];
}

// ======================================================
// TRADER SUMMARY
// ======================================================

export interface TraderSummary {
  total_traders: number;
  total_annual_registrations: number;
  active_annual_registrations: number;
  paid_annual_registrations: number;
  unpaid_annual_registrations: number;
}

// ======================================================
// TRADER FILTERS
// ======================================================

export interface TraderFilters {
  // Global search:
  // TIN, business name, owner name, phone number,
  // city, subcity, and wereda.
  search?: string;

  // Annual registration filters
  annual_period_id?: string;
  payment_status?: PaymentStatus;
  registration_status?: RegistrationStatus;

  // Sorting
  sort_by?:
    | "tin"
    | "business_name"
    | "owner_name"
    | "phone_number"
    | "city"
    | "subcity"
    | "wereda"
    | "last_imported_at"
    | "created_at";

  sort_direction?: "asc" | "desc";

  // Pagination
  per_page?: number;

  // Laravel cursor pagination
  cursor?: string;
}

// ======================================================
// CURSOR PAGINATION
// ======================================================

export interface TraderCursorPaginationMeta {
  type: "cursor";
  per_page: number;
  next_cursor: string | null;
  prev_cursor: string | null;
  next_page_url: string | null;
  prev_page_url: string | null;
  has_more: boolean;
}

// ======================================================
// TRADER PAGINATION META
// ======================================================

export interface TraderPaginationMeta {
  pagination: TraderCursorPaginationMeta;
  summary: TraderSummary;
}

// ======================================================
// TRADER LIST RESPONSE
// ======================================================

export interface TraderListResponse {
  success: boolean;
  message: string;
  data: Trader[];
  errors: unknown | null;
  meta: TraderPaginationMeta;
}

// ======================================================
// SINGLE TRADER RESPONSE
// ======================================================

export interface TraderResponse {
  success: boolean;
  message: string;
  data: TraderDetails;
  errors: unknown | null;
  meta: Record<string, unknown>;
}