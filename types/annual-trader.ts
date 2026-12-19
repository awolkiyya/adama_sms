
/*
|--------------------------------------------------------------------------
| Annual Trader Types
|--------------------------------------------------------------------------
*/

export type PaymentStatus = "PAID" | "UNPAID";

export type RenewalStatus = "RENEWED" | "NOT_RENEWED";

export type AnnualPeriodStatus =
  | "DRAFT"
  | "ACTIVE"
  | "CLOSED"
  | "ARCHIVED";

/*
|--------------------------------------------------------------------------
| Annual Period
|--------------------------------------------------------------------------
*/

export interface AnnualTraderPeriod {
  id: string;
  name: string;
  year: number;
  status: AnnualPeriodStatus;
  start_date: string | null;
  end_date: string | null;
}

/*
|--------------------------------------------------------------------------
| Trader Identity
|--------------------------------------------------------------------------
*/

export interface AnnualTraderIdentity {
  id: string;
  tin: string;
  owner_name: string | null;
  phone_number: string | null;
}

/*
|--------------------------------------------------------------------------
| Annual Trader License
|--------------------------------------------------------------------------
*/

export interface AnnualTraderLicense {
  id: string;
  trader_license_id: string;

  license_number: string | null;
  business_name: string | null;

  city: string | null;
  subcity: string | null;
  wereda: string | null;

  payment_status: PaymentStatus;
  renewal_status: RenewalStatus;
}

/*
|--------------------------------------------------------------------------
| Annual Trader
|--------------------------------------------------------------------------
*/

export interface AnnualTrader {
  id: string;
  annual_period_id: string;

  trader: AnnualTraderIdentity | null;

  tin: string;
  owner_name: string | null;
  phone_number: string | null;

  license_count: number;
  renewed_license_count: number;
  not_renewed_license_count: number;

  annual_period?: AnnualTraderPeriod | null;

  created_at: string;
  updated_at: string;
}

/*
|--------------------------------------------------------------------------
| Annual Trader Details
|--------------------------------------------------------------------------
*/

export interface AnnualTraderDetails extends AnnualTrader {
  licenses: AnnualTraderLicense[];
  annual_period: AnnualTraderPeriod | null;
}

/*
|--------------------------------------------------------------------------
| Annual Trader Summary
|--------------------------------------------------------------------------
*/

export interface AnnualTraderSummary {
  total_traders: number;
  total_licenses: number;
  renewed_licenses: number;
  not_renewed_licenses: number;
}

/*
|--------------------------------------------------------------------------
| Cursor Pagination
|--------------------------------------------------------------------------
*/

export interface CursorPagination {
  type: "cursor";
  per_page: number;

  next_cursor: string | null;
  prev_cursor: string | null;

  next_page_url: string | null;
  prev_page_url: string | null;

  has_more: boolean;
}

/*
|--------------------------------------------------------------------------
| API Metadata
|--------------------------------------------------------------------------
*/

export interface AnnualTraderApiMeta {
  timestamp: string;
  request_id: string;
  version: string;

  pagination: CursorPagination;
  summary: AnnualTraderSummary;
}

/*
|--------------------------------------------------------------------------
| Annual Trader API Responses
|--------------------------------------------------------------------------
*/

export interface AnnualTraderListResponse {
  success: boolean;
  message: string;

  data: AnnualTrader[];

  errors: unknown | null;
  meta: AnnualTraderApiMeta;
}

export interface AnnualTraderResponse {
  success?: boolean;
  message?: string;

  data: AnnualTraderDetails;

  errors?: unknown | null;
}

/*
|--------------------------------------------------------------------------
| Annual Trader Filters
|--------------------------------------------------------------------------
*/

export interface AnnualTraderFilters {
  annual_period_id?: string;

  search?: string;

  payment_status?: PaymentStatus;

  min_license_count?: number;
  max_license_count?: number;

  per_page?: number;
  cursor?: string;
}
