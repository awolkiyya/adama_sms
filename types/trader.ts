
export type PaymentStatus = "PAID" | "UNPAID";

export type AnnualPeriodStatus =
  | "DRAFT"
  | "ACTIVE"
  | "CLOSED"
  | "ARCHIVED";

// ======================================================
// TRADER LICENSE
// ======================================================

export interface TraderLicense {
  id: string;
  license_number: string;
  business_name: string | null;
  city: string | null;
  subcity: string | null;
  wereda: string | null;
  created_at: string;
  updated_at: string;
}

// ======================================================
// TRADER
// ======================================================

export interface Trader {
  id: string;
  tin: string;
  owner_name: string | null;
  phone_number: string | null;

  // Number of licenses associated with this trader
  license_count: number;

  // Number of annual registrations
  annual_traders_count: number;

  // Trader licenses
  licenses?: TraderLicense[];

  last_imported_at: string | null;
  created_at: string;
  updated_at: string;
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
// ANNUAL TRADER LICENSE
// ======================================================

export interface AnnualTraderLicense {
  id: string;
  trader_license_id: string;
  license_number: string | null;
  business_name: string | null;
  payment_status: PaymentStatus;
}

// ======================================================
// TRADER ANNUAL REGISTRATION
// ======================================================

export interface TraderAnnualRegistration {
  id: string;
  annual_period_id: string;
  annual_period: TraderAnnualPeriod | null;

  // Licenses and their payment statuses for this period
  licenses: AnnualTraderLicense[] | null;
}

// ======================================================
// TRADER DETAILS
// ======================================================

export interface TraderDetails extends Trader {
  licenses: TraderLicense[];
  annual_traders: TraderAnnualRegistration[];
}

// ======================================================
// TRADER SUMMARY
// ======================================================

export interface TraderSummary {
  total_traders: number;
  total_annual_registrations: number;
  paid_annual_registrations: number;
  unpaid_annual_registrations: number;
}

// ======================================================
// TRADER FILTERS
// ======================================================

export interface TraderFilters {
  // Global search:
  // TIN, license number, business name, owner name,
  // phone number, city, subcity, and wereda.
  search?: string;

  // License count range filters
  min_license_count?: number;
  max_license_count?: number;

  // Annual license filters
  annual_period_id?: string;
  payment_status?: PaymentStatus;

  // Sorting: traders table columns only
  sort_by?:
    | "tin"
    | "owner_name"
    | "phone_number"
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
