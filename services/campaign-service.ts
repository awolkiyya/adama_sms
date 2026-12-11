
import { api } from "@/lib/api/api-client";

import type {
  ApiResponse,
  SmsCampaign,
  SmsCampaignFilters,
  RetryCampaignResponse,
} from "../types/campaign";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const BASE_URL = "/sms/campaigns";

/* -------------------------------------------------------------------------- */
/* Campaign Service                                                           */
/* -------------------------------------------------------------------------- */

export const campaignService = {
  /**
   * Retrieve SMS campaigns with optional filters and pagination.
   *
   * Supports:
   * - Search
   * - Campaign type
   * - Campaign status
   * - Annual period
   * - Pagination
   * - Campaign summary
   */
  async getCampaigns(
    filters: SmsCampaignFilters = {},
  ): Promise<ApiResponse<SmsCampaign[]>> {
    const response = await api.get<ApiResponse<SmsCampaign[]>>(
      BASE_URL,
      {
        params: filters,
      },
    );

    return response.data;
  },

  /**
   * Submit a retry request for eligible failed recipients.
   *
   * POST /sms/campaigns/{campaignId}/retry-failed
   *
   * The backend must:
   * - Select only FAILED recipients.
   * - Exclude REJECTED recipients.
   * - Exclude SENT and QUEUED recipients.
   * - Enforce the maximum of 3 total attempts.
   * - Prevent duplicate retry processing.
   * - Dispatch retry jobs.
   */
  async retryFailedRecipients(
    campaignId: string,
  ): Promise<RetryCampaignResponse> {
    const response = await api.post<RetryCampaignResponse>(
      `${BASE_URL}/${campaignId}/retry-failed`,
    );

    return response.data;
  },

  /**
   * Resume a failed campaign's processing.
   *
   * POST /sms/campaigns/{campaignId}/recover
   *
   * The backend must:
   * - Verify that the campaign is FAILED.
   * - Verify that the campaign is eligible for recovery.
   * - Prevent concurrent recovery requests.
   * - Preserve existing campaign and recipient records.
   * - Avoid resending recipients whose SMS submissions
   *   were already accepted by the gateway.
   * - Resume the appropriate processing job.
   */
  async recoverFailedCampaign(
    campaignId: string,
  ): Promise<RetryCampaignResponse> {
    const response = await api.post<RetryCampaignResponse>(
      `${BASE_URL}/${campaignId}/recover`,
    );

    return response.data;
  },
};
