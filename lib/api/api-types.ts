export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    meta?: PaginationMeta;
  }
  
  export interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  }
  
  export interface ApiErrorResponse {
    success?: false;
    message?: string;
    errors?: Record<string, string[]>;
  }
  
  export interface ApiListParams {
    page?: number;
    per_page?: number;
    search?: string;
    sort_by?: string;
    sort_direction?: "asc" | "desc";
  }
  