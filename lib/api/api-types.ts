
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]> | null;
  meta?: ApiMeta;
}

export interface ApiMeta {
  timestamp?: string;
  request_id?: string;
  version?: string;
  pagination?: PaginationMeta;
  summary?: Record<string, number>;
}

export interface OffsetPaginationMeta {
  type: "offset";
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
  has_more: boolean;
}

export interface CursorPaginationMeta {
  type: "cursor";
  per_page: number;
  next_cursor: string | null;
  prev_cursor: string | null;
  next_page_url: string | null;
  prev_page_url: string | null;
  has_more: boolean;
}

export type PaginationMeta =
  | OffsetPaginationMeta
  | CursorPaginationMeta;

export interface ApiErrorResponse {
  success?: false;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface ApiListParams {
  page?: number;
  cursor?: string;
  per_page?: number;
  search?: string;
  sort_by?: string;
  sort_direction?: "asc" | "desc";
  annual_period_id?: string;
  payment_status?: string;
  registration_status?: string;
}
