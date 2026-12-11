
export type AnnualPeriodStatus =
  | "DRAFT"
  | "ACTIVE"
  | "CLOSED"
  | "ARCHIVED";

export interface AnnualPeriodStatistics {
  total_traders?: number;
  active_traders?: number;
  paid_traders?: number;
  unpaid_traders?: number;
}

export interface AnnualPeriod {
  id: string;
  name: string;

  // Ethiopian calendar year, e.g. 2019 for 2019/2020.
  year: number;

  // Gregorian dates stored in the database.
  start_date: string | null;
  end_date: string | null;

  status: AnnualPeriodStatus;
  description: string | null;

  statistics?: AnnualPeriodStatistics;

  created_at: string | null;
  updated_at: string | null;
}

export interface AnnualPeriodSummary {
  total_periods: number;
  draft_periods: number;
  active_periods: number;
  closed_periods: number;
  archived_periods: number;
}

export interface AnnualPeriodFilters {
  search?: string;
  status?: AnnualPeriodStatus;
  year?: number;
  sort_by?:
    | "name"
    | "year"
    | "start_date"
    | "end_date"
    | "status"
    | "created_at";
  sort_direction?: "asc" | "desc";
  per_page?: number;
  page?: number;
}

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
  has_more: boolean;
  summary?: AnnualPeriodSummary;
}

export interface AnnualPeriodListResponse {
  success: boolean;
  message: string;
  data: AnnualPeriod[];
  errors: unknown | null;
  meta: PaginationMeta;
}

export interface AnnualPeriodResponse {
  success: boolean;
  message: string;
  data: AnnualPeriod;
  errors: unknown | null;
  meta: Record<string, unknown>;
}

export interface CreateAnnualPeriodPayload {
  name: string;
  year: number;
  start_date: string;
  end_date: string;
  description?: string | null;
}

export type UpdateAnnualPeriodPayload =
  Partial<CreateAnnualPeriodPayload>;
