
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { campaignService } from "../services/campaign-service";

import type {
  SmsCampaignFilters,
} from "../types/campaign";

/* -------------------------------------------------------------------------- */
/* Query Keys                                                                 */
/* -------------------------------------------------------------------------- */

export const campaignKeys = {
  all: ["sms-campaigns"] as const,

  lists: () => [...campaignKeys.all, "list"] as const,

  list: (filters: SmsCampaignFilters) =>
    [...campaignKeys.lists(), filters] as const,
};

/* -------------------------------------------------------------------------- */
/* Retrieve SMS Campaigns                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Retrieve SMS campaigns.
 *
 * Supports:
 * - Search
 * - Campaign type filtering
 * - Campaign status filtering
 * - Annual period filtering
 * - Pagination
 * - Campaign summary
 */
export function useSmsCampaigns(
  filters: SmsCampaignFilters = {},
) {
  return useQuery({
    queryKey: campaignKeys.list(filters),

    queryFn: () => campaignService.getCampaigns(filters),

    placeholderData: (previousData) => previousData,

    staleTime: 30 * 1000,
  });
}

/* -------------------------------------------------------------------------- */
/* Retry Failed Campaign Recipients                                          */
/* -------------------------------------------------------------------------- */

/**
 * Submit a retry request for eligible failed recipients.
 *
 * Backend responsibilities:
 * - Select only FAILED recipients.
 * - Exclude REJECTED recipients.
 * - Enforce the maximum of 3 total attempts.
 * - Never retry SENT recipients.
 * - Handle ambiguous gateway failures safely.
 * - Prevent duplicate retry processing.
 * - Dispatch retry jobs.
 *
 * Automatically invalidates campaign queries after success.
 */
export function useRetryFailedCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (campaignId: string) =>
      campaignService.retryFailedRecipients(campaignId),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: campaignKeys.all,
      });
    },
  });
}

/* -------------------------------------------------------------------------- */
/* Recover Failed Campaign Processing                                        */
/* -------------------------------------------------------------------------- */

/**
 * Resume a campaign that failed during processing.
 *
 * Backend responsibilities:
 * - Confirm that the campaign is recoverable.
 * - Allow recovery only for FAILED campaigns.
 * - Prevent concurrent recovery requests.
 * - Preserve existing campaign and recipient history.
 * - Avoid resending recipients already accepted by the SMS gateway.
 * - Resume from the failed processing stage.
 * - Dispatch the appropriate processing job.
 *
 * The backend must reject campaigns that cannot be safely resumed.
 *
 * Automatically invalidates campaign queries after success.
 */
export function useRecoverFailedCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (campaignId: string) =>
      campaignService.recoverFailedCampaign(campaignId),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: campaignKeys.all,
      });
    },
  });
}
