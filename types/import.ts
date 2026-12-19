
/*
|--------------------------------------------------------------------------
| Import Types
|--------------------------------------------------------------------------
*/

export type ImportType = "MASTER" | "PAID" | "UNPAID";

export type ImportMode = "FULL" | "INCREMENTAL";

export type ImportStatus =
  | "VALIDATING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type ImportUploadStatus =
  | "UPLOADING"
  | "ASSEMBLING"
  | "COMPLETED"
  | "EXPIRED"
  | "FAILED"
  | "CANCELLED";

export type ImportValidationStatus = "VALID" | "INVALID";

export type ImportProcessingStatus =
  | "PENDING"
  | "PROCESSED"
  | "FAILED"
  | "SKIPPED";

/**
 * Fields currently supported by ImportController sorting.
 */
export type ImportSortField =
  | "created_at"
  | "updated_at"
  | "batch_number"
  | "total_rows"
  | "processed_rows"
  | "status";

/*
|--------------------------------------------------------------------------
| Import Upload Configuration
|--------------------------------------------------------------------------
*/

export const IMPORT_UPLOAD_CONFIG = {
  CHUNK_SIZE: 5 * 1024 * 1024,

  MIN_CHUNK_SIZE: 1 * 1024 * 1024,

  MAX_CHUNK_SIZE: 10 * 1024 * 1024,

  MAX_FILE_SIZE: 1024 * 1024 * 1024,

  ALLOWED_EXTENSIONS: [".xlsx", ".csv"],

  UPLOAD_CONCURRENCY: 1,

  MAX_CHUNK_RETRIES: 3,

  POLL_INITIAL_INTERVAL: 2000,

  POLL_MAX_INTERVAL: 10000,

  POLL_MAX_ATTEMPTS: 900,

  POLL_MAX_CONSECUTIVE_ERRORS: 5,
} as const;

/*
|--------------------------------------------------------------------------
| Import Statistics
|--------------------------------------------------------------------------
*/

export interface ImportStatistics {
  total_rows: number;

  /**
   * Number of rows that passed validation.
   * Duplicate TINs are included.
   */
  valid_rows: number;

  /**
   * Number of distinct normalized TINs among valid rows.
   */
  unique_valid_traders: number;

  invalid_rows: number;

  processed_rows: number;

  successful_rows: number;

  failed_rows: number;

  skipped_rows: number;

  /**
   * Include these when returned by ImportBatchResource.
   */
  pending_rows?: number;

  validation_progress?: number;

  processing_progress?: number;
}

/*
|--------------------------------------------------------------------------
| Import Annual Period
|--------------------------------------------------------------------------
*/

export interface ImportAnnualPeriod {
  id: string;

  /**
   * Ethiopian annual period label.
   * Example: 2019/2020
   */
  name: string;

  /**
   * Ethiopian calendar year.
   * Example: 2019
   */
  year: number;

  status: string;

  /**
   * Gregorian database date.
   */
  start_date: string | null;

  /**
   * Gregorian database date.
   */
  end_date: string | null;
}

/*
|--------------------------------------------------------------------------
| Import User
|--------------------------------------------------------------------------
*/

export interface ImportUser {
  id: string;

  name: string;
}

/*
|--------------------------------------------------------------------------
| Create Import Upload Session
|--------------------------------------------------------------------------
*/

export interface CreateImportUploadRequest {
  annual_period_id: string;

  import_type: ImportType;

  import_mode: ImportMode;

  original_name: string;

  file_size: number;

  mime_type?: string;

  checksum?: string;

  chunk_size?: number;
}

/*
|--------------------------------------------------------------------------
| Upload Import Chunk
|--------------------------------------------------------------------------
|
| Endpoint:
| POST /imports/uploads/{uploadId}/chunks/{chunkIndex}
|
| Content-Type:
| multipart/form-data
|
| Form field:
| chunk
|
*/

export interface ImportUploadChunkRequest {
  upload_id: string;

  chunk_index: number;

  chunk: File;
}

/*
|--------------------------------------------------------------------------
| Complete Import Upload
|--------------------------------------------------------------------------
*/

export interface CompleteImportUploadRequest {
  checksum?: string;
}

/*
|--------------------------------------------------------------------------
| Import Upload Statistics
|--------------------------------------------------------------------------
*/

export interface ImportUploadStatistics {
  total_rows: number;

  valid_rows: number;

  unique_valid_traders: number | null;

  invalid_rows: number;

  processed_rows: number;

  successful_rows: number;

  failed_rows: number;

  skipped_rows: number;
}

/*
|--------------------------------------------------------------------------
| Import Upload Resource
|--------------------------------------------------------------------------
*/

export interface ImportUpload {
  id: string;

  /**
   * Associated import batch ID.
   * Null before the assembly job creates the import batch.
   */
  import_batch_id: string | null;

  original_name: string;

  disk: string;

  mime_type: string;

  file_size: number;

  file_size_mb: number;

  checksum: string | null;

  chunk_size: number;

  total_chunks: number;

  /**
   * Number of successfully uploaded chunks.
   * Null if the chunk count was not loaded.
   */
  uploaded_chunks: number | null;

  /**
   * Number of chunks still missing.
   */
  remaining_chunks: number | null;

  /**
   * Upload progress percentage (0–100).
   */
  upload_progress: number | null;

  /**
   * File upload status.
   */
  status: ImportUploadStatus;

  /**
   * Associated import batch processing status.
   */
  import_batch_status?: ImportStatus | null;

  /**
   * Import statistics.
   * Null when no import batch is loaded.
   */
  import_statistics?: ImportUploadStatistics | null;

  error_message: string | null;

  metadata: Record<string, unknown> | null;

  expires_at: string | null;

  completed_at: string | null;

  uploaded_by: string;

  created_at: string;

  updated_at: string;
}

/*
|--------------------------------------------------------------------------
| Import Batch Resource
|--------------------------------------------------------------------------
*/

export interface ImportBatch {
  id: string;

  batch_number: string;

  upload_id: string;

  annual_period_id: string;

  import_type: ImportType;

  import_mode: ImportMode;

  status: ImportStatus;

  statistics: ImportStatistics;

  metadata: Record<string, unknown> | null;

  error_message: string | null;

  annual_period?: ImportAnnualPeriod;

  upload?: ImportUpload;

  imported_by?: ImportUser | null;

  started_at: string | null;

  completed_at: string | null;

  failed_at: string | null;

  created_at: string;

  updated_at: string;
}

/*
|--------------------------------------------------------------------------
| Import Row Trader
|--------------------------------------------------------------------------
*/

export interface ImportRowTrader {
  tin: string | null;

  business_name: string | null;

  owner_name: string | null;

  phone_number: string | null;
}

/*
|--------------------------------------------------------------------------
| Import Row Resource
|--------------------------------------------------------------------------
*/

export interface ImportRow {
  id: number;

  row_number: number;

  trader: ImportRowTrader;

  validation_status: ImportValidationStatus;

  validation_errors: string[];

  processing_status: ImportProcessingStatus;

  processing_error: string | null;

  processed_at: string | null;

  created_at: string;
}

/*
|--------------------------------------------------------------------------
| Import Batch Filters
|--------------------------------------------------------------------------
*/

export interface ImportFilters {
  search?: string;

  annual_period_id?: string;

  import_type?: ImportType;

  import_mode?: ImportMode;

  status?: ImportStatus;

  date_from?: string;

  date_to?: string;

  sort_by?: ImportSortField;

  sort_direction?: "asc" | "desc";

  page?: number;

  per_page?: number;
}

/*
|--------------------------------------------------------------------------
| Import Row Filters
|--------------------------------------------------------------------------
*/

export interface ImportRowFilters {
  validation_status?: ImportValidationStatus;

  processing_status?: ImportProcessingStatus;

  search?: string;

  page?: number;

  per_page?: number;
}

/*
|--------------------------------------------------------------------------
| Pagination
|--------------------------------------------------------------------------
*/

export interface PaginationMeta {
  current_page: number;

  per_page: number;

  total: number;

  last_page: number;

  from?: number | null;

  to?: number | null;

  has_more?: boolean;
}

export interface PaginationLinks {
  first: string | null;

  last: string | null;

  prev: string | null;

  next: string | null;
}

export interface PaginatedData<T> {
  data: T[];

  links: PaginationLinks;

  meta: PaginationMeta;
}
