
/* -------------------------------------------------------------------------- */
/* Campaign Types                                                             */
/* -------------------------------------------------------------------------- */

export type SmsCampaignType =
  | "PAYMENT_REMINDER"
  | "PENALTY_NOTICE";

export type SmsCampaignStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type SmsRecipientFilter = "ALL" | "UNPAID";

/* -------------------------------------------------------------------------- */
/* Annual Period                                                              */
/* -------------------------------------------------------------------------- */

export interface SmsCampaignAnnualPeriod {
  id: string;
  name: string;
  year: string | number;
  start_date: string;
  end_date: string;
  status: "DRAFT" | "ACTIVE" | "CLOSED" | "ARCHIVED";
}

/* -------------------------------------------------------------------------- */
/* Campaign Creator                                                           */
/* -------------------------------------------------------------------------- */

export interface SmsCampaignCreator {
  id: string;
  name: string;
}

/* -------------------------------------------------------------------------- */
/* Campaign Statistics                                                        */
/* -------------------------------------------------------------------------- */

export interface SmsCampaignStatistics {
  /**
   * Campaign-level counters.
   */
  total_recipients: number;
  total_queued: number;
  total_sent: number;
  total_failed: number;

  /**
   * Actual recipient delivery-status counts.
   */
  pending_recipients_count: number;
  queued_recipients_count: number;
  sent_recipients_count: number;

  /**
   * Combined FAILED and REJECTED count.
   */
  failed_recipients_count: number;

  /**
   * FAILED recipients only.
   */
  failed_only_recipients_count: number;

  /**
   * REJECTED recipients.
   */
  rejected_recipients_count: number;
  total_rejected: number;

  /**
   * Retry eligibility.
   *
   * Only FAILED recipients with fewer than 3 attempts
   * are eligible. REJECTED recipients are excluded.
   */
  retry_eligible: number;
  retry_exhausted: number;
}

/* -------------------------------------------------------------------------- */
/* SMS Campaign                                                               */
/* -------------------------------------------------------------------------- */

export interface SmsCampaign {
  id: string;
  title: string;

  campaign_type: SmsCampaignType;
  recipient_filter: SmsRecipientFilter;

  message_body: string;

  scheduled_at: string | null;

  status: SmsCampaignStatus;

  /**
   * Whether the backend allows campaign recovery.
   */
  can_recover: boolean;

  started_at: string | null;
  completed_at: string | null;
  failed_at: string | null;

  statistics: SmsCampaignStatistics;

  annual_period: SmsCampaignAnnualPeriod | null;
  created_by: SmsCampaignCreator | null;

  created_at: string;
  updated_at: string;
}

/* -------------------------------------------------------------------------- */
/* Campaign Filters                                                           */
/* -------------------------------------------------------------------------- */

export interface SmsCampaignFilters {
  search?: string;
  campaign_type?: SmsCampaignType;
  status?: SmsCampaignStatus;
  annual_period_id?: string;

  per_page?: number;
  page?: number;
}

/* -------------------------------------------------------------------------- */
/* Campaign Summary                                                           */
/* -------------------------------------------------------------------------- */

export interface SmsCampaignSummary {
  total_campaigns: number;

  by_type: {
    payment_reminder: number;
    penalty_notice: number;
  };

  by_status: {
    draft: number;
    scheduled: number;
    processing: number;
    completed: number;
    failed: number;
    cancelled: number;
  };
}

/* -------------------------------------------------------------------------- */
/* Pagination Metadata                                                        */
/* -------------------------------------------------------------------------- */

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;

  from: number | null;
  to: number | null;

  has_more: boolean;

  summary?: SmsCampaignSummary;
}

/* -------------------------------------------------------------------------- */
/* API Response                                                               */
/* -------------------------------------------------------------------------- */

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors: Record<string, string[]> | null;
  meta?: PaginationMeta;
}

/* -------------------------------------------------------------------------- */
/* Retry Failed Campaign Recipients Response                                  */
/* -------------------------------------------------------------------------- */

/**
 * Response returned by:
 *
 * POST /api/v1/sms/campaigns/{campaignId}/retry-failed
 *
 * Counts are supplied by the backend.
 */
export interface RetryCampaignResponse {
  success: boolean;
  message: string;

  data?: {
    campaign_id?: string;

    /**
     * Number of recipients eligible for retry.
     */
    eligible_count?: number;

    /**
     * Number of retry jobs successfully submitted to the queue.
     */
    queued_count?: number;

    /**
     * Number of recipients skipped because they were not eligible.
     */
    skipped_count?: number;
  };

  errors?: Record<string, string[]> | null;
}
