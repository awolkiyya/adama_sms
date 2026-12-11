"use client";

import { useCallback, useMemo, useState } from "react";
import type { ReactNode } from "react";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Info,
  MessageSquare,
  Play,
  RefreshCw,
  RotateCcw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import {
  DataTable,
  DataTablePagination,
  DataTableToolbar,
  type DataTableColumn,
  type DataTableFilter,
} from "@/components/shared/data-table";

import { SummaryCard, SummaryGrid } from "@/components/shared/summary";
import { PageHeader } from "@/components/shared/page-header";
import ProtectedRoute from "@/components/access/ProtectedRoute";

import type {
  SmsCampaign,
  SmsCampaignFilters,
  SmsCampaignStatus,
  SmsCampaignType,
} from "@/types/campaign";

import {
  useRecoverFailedCampaign,
  useRetryFailedCampaign,
  useSmsCampaigns,
} from "@/hooks/use-campaigns";

/* -------------------------------------------------------------------------- */
/* Constants & Types                                                          */
/* -------------------------------------------------------------------------- */

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];
const MAX_SEND_ATTEMPTS = 3;

type StatusFilter = "ALL" | SmsCampaignStatus;
type TypeFilter = "ALL" | SmsCampaignType;

type CampaignCapabilities = SmsCampaign & {
  can_recover?: boolean;
  statistics: SmsCampaign["statistics"] & {
    retry_eligible?: number;
    retry_exhausted?: number;
    total_rejected?: number;
  };
};

type ActionFeedback = {
  type: "success" | "error";
  message: string;
};

type CampaignActionKind = "retry" | "recover";

type PendingAction = {
  kind: CampaignActionKind;
  campaign: CampaignCapabilities;
};

const STATUS_FILTER_OPTIONS: { label: string; value: StatusFilter }[] = [
  { label: "All statuses", value: "ALL" },
  { label: "Draft", value: "DRAFT" },
  { label: "Scheduled", value: "SCHEDULED" },
  { label: "Processing", value: "PROCESSING" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Failed", value: "FAILED" },
  { label: "Cancelled", value: "CANCELLED" },
];

const TYPE_FILTER_OPTIONS: { label: string; value: TypeFilter }[] = [
  { label: "All campaign types", value: "ALL" },
  { label: "Payment Reminder", value: "PAYMENT_REMINDER" },
  { label: "Penalty Notice", value: "PENALTY_NOTICE" },
];

const STATUS_STYLES: Record<SmsCampaignStatus, string> = {
  COMPLETED:
    "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-400",
  PROCESSING:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-400",
  SCHEDULED:
    "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-400",
  FAILED:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400",
  CANCELLED:
    "border-gray-200 bg-gray-100 text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400",
  DRAFT:
    "border-yellow-200 bg-yellow-50 text-yellow-700 dark:border-yellow-900 dark:bg-yellow-950/30 dark:text-yellow-400",
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

function formatNumber(value: number | null | undefined) {
  return (value ?? 0).toLocaleString();
}

function getStatusLabel(status: SmsCampaignStatus) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function getCampaignTypeLabel(type: SmsCampaignType) {
  switch (type) {
    case "PAYMENT_REMINDER":
      return "Payment Reminder";

    case "PENALTY_NOTICE":
      return "Penalty Notice";

    default:
      return type;
  }
}

function getAnnualPeriodLabel(campaign: SmsCampaign) {
  if (!campaign.annual_period) return "—";

  return campaign.annual_period.name || String(campaign.annual_period.year);
}

function getRequestErrorMessage(
  error: unknown,
  fallback = "The request could not be completed. Please try again.",
) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const message = (
      error as { response?: { data?: { message?: string } } }
    ).response?.data?.message;

    if (message) return message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function asCapabilities(campaign: SmsCampaign): CampaignCapabilities {
  return campaign as CampaignCapabilities;
}

/**
 * Use only the backend-calculated retry eligibility count.
 *
 * Do not fall back to total_failed because that count may include
 * rejected recipients or recipients that exhausted their attempts.
 */
function getRetryEligibleCount(campaign: CampaignCapabilities) {
  return campaign.statistics.retry_eligible ?? 0;
}

function canRetryCampaign(campaign: CampaignCapabilities) {
  const allowedStatuses: SmsCampaignStatus[] = ["COMPLETED", "FAILED"];

  return (
    allowedStatuses.includes(campaign.status) &&
    getRetryEligibleCount(campaign) > 0
  );
}

function canResumeCampaign(campaign: CampaignCapabilities) {
  return campaign.status === "FAILED" && campaign.can_recover === true;
}

/* -------------------------------------------------------------------------- */
/* Badges                                                                     */
/* -------------------------------------------------------------------------- */

function CampaignStatusBadge({ status }: { status: SmsCampaignStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${
        STATUS_STYLES[status] ?? STATUS_STYLES.DRAFT
      }`}
    >
      {getStatusLabel(status)}
    </span>
  );
}

function CampaignTypeBadge({ type }: { type: SmsCampaignType }) {
  return (
    <span className="inline-flex items-center rounded-md border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
      {getCampaignTypeLabel(type)}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Detail Primitives                                                          */
/* -------------------------------------------------------------------------- */

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="break-words text-sm font-medium">{value}</p>
    </div>
  );
}

function DetailStat({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number | null | undefined;
  tone?: "default" | "success" | "danger" | "warning";
}) {
  const toneClass = {
    default: "",
    success: "text-green-700 dark:text-green-400",
    danger: "text-red-700 dark:text-red-400",
    warning: "text-amber-700 dark:text-amber-400",
  }[tone];

  return (
    <div className="rounded-md border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>

      <p className={`mt-1.5 text-lg font-semibold tabular-nums ${toneClass}`}>
        {formatNumber(value)}
      </p>
    </div>
  );
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function FeedbackMessage({ feedback }: { feedback: ActionFeedback }) {
  const isSuccess = feedback.type === "success";

  return (
    <div
      role={isSuccess ? "status" : "alert"}
      className={`flex items-start gap-2 rounded-md border p-3 text-sm ${
        isSuccess
          ? "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/20 dark:text-green-400"
          : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/20 dark:text-red-400"
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
      )}

      <p>{feedback.message}</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Confirm Action Dialog                                                      */
/* -------------------------------------------------------------------------- */

function ConfirmCampaignActionDialog({
  action,
  isPending,
  error,
  onConfirm,
  onCancel,
}: {
  action: PendingAction | null;
  isPending: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const isRetry = action?.kind === "retry";
  const campaign = action?.campaign;
  const retryCount = campaign ? getRetryEligibleCount(campaign) : 0;

  return (
    <Dialog
      open={!!action}
      onOpenChange={(open) => {
        if (!open && !isPending) onCancel();
      }}
    >
      <DialogContent
        className="w-[calc(100%-2rem)] max-w-lg"
        showCloseButton={!isPending}
      >
        {campaign && (
          <>
            <DialogHeader>
              <div className="flex items-start gap-3">
                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                    isRetry
                      ? "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                  }`}
                >
                  {isRetry ? (
                    <RotateCcw className="size-5" />
                  ) : (
                    <Play className="size-5" />
                  )}
                </div>

                <div className="min-w-0 space-y-1 text-left">
                  <DialogTitle>
                    {isRetry
                      ? "Retry failed recipients"
                      : "Resume campaign processing"}
                  </DialogTitle>

                  <DialogDescription className="break-words">
                    {campaign.title}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-4">
              {isRetry ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <DetailStat
                      label="Eligible for retry"
                      value={retryCount}
                      tone="warning"
                    />

                    <DetailStat
                      label="Already sent"
                      value={campaign.statistics.total_sent}
                      tone="success"
                    />
                  </div>

                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex gap-2">
                      <Info className="mt-0.5 size-4 shrink-0" />
                      <span>
                        Only FAILED recipients with fewer than{" "}
                        {MAX_SEND_ATTEMPTS} total attempts will be retried.
                      </span>
                    </li>

                    <li className="flex gap-2">
                      <Info className="mt-0.5 size-4 shrink-0" />
                      <span>
                        SENT and REJECTED recipients are excluded and will
                        not receive the message again.
                      </span>
                    </li>
                  </ul>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <DetailStat
                      label="Recipients"
                      value={campaign.statistics.total_recipients}
                    />

                    <DetailStat
                      label="Sent"
                      value={campaign.statistics.total_sent}
                      tone="success"
                    />

                    <DetailStat
                      label="Pending"
                      value={campaign.statistics.pending_recipients_count}
                      tone="warning"
                    />
                  </div>

                  <div className="flex gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />

                    <p>
                      Processing continues from the stage where the campaign
                      failed. Recipients whose submissions were already
                      accepted by the gateway must not be resent.
                    </p>
                  </div>
                </>
              )}

              {error && (
                <FeedbackMessage feedback={{ type: "error", message: error }} />
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isPending}
              >
                Cancel
              </Button>

              <Button type="button" onClick={onConfirm} disabled={isPending}>
                {isPending ? (
                  <RefreshCw className="mr-2 size-4 animate-spin" />
                ) : isRetry ? (
                  <RotateCcw className="mr-2 size-4" />
                ) : (
                  <Play className="mr-2 size-4" />
                )}

                {isPending
                  ? isRetry
                    ? "Retrying..."
                    : "Resuming..."
                  : isRetry
                    ? `Retry ${formatNumber(retryCount)} recipients`
                    : "Resume campaign"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Campaign Details Sheet                                                     */
/* -------------------------------------------------------------------------- */

function CampaignDetailsSheet({
  campaign,
  feedback,
  isActionPending,
  onRequestAction,
  onClose,
}: {
  campaign: CampaignCapabilities | null;
  feedback: ActionFeedback | null;
  isActionPending: boolean;
  onRequestAction: (kind: CampaignActionKind, campaign: SmsCampaign) => void;
  onClose: () => void;
}) {
  const canRetry = campaign ? canRetryCampaign(campaign) : false;
  const canRecover = campaign ? canResumeCampaign(campaign) : false;
  const retryEligibleCount = campaign ? getRetryEligibleCount(campaign) : 0;

  return (
    <Sheet
      open={!!campaign}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-xl lg:max-w-2xl"
      >
        {campaign && (
          <>
            {/* HEADER (fixed) */}

            <SheetHeader className="space-y-2 border-b p-6 pr-12">
              <div className="flex flex-wrap items-center gap-2">
                <CampaignStatusBadge status={campaign.status} />
                <CampaignTypeBadge type={campaign.campaign_type} />
              </div>

              <SheetTitle className="text-lg leading-snug">
                {campaign.title}
              </SheetTitle>

              <SheetDescription className="break-all text-xs">
                Campaign ID: {campaign.id}
              </SheetDescription>

              {(canRetry || canRecover) && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {canRetry && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onRequestAction("retry", campaign)}
                      disabled={isActionPending}
                    >
                      <RotateCcw className="mr-2 size-4" />
                      Retry Failed ({formatNumber(retryEligibleCount)})
                    </Button>
                  )}

                  {canRecover && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onRequestAction("recover", campaign)}
                      disabled={isActionPending}
                    >
                      <Play className="mr-2 size-4" />
                      Resume Campaign
                    </Button>
                  )}
                </div>
              )}
            </SheetHeader>

            {/* BODY (scrollable) */}

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {feedback && <FeedbackMessage feedback={feedback} />}

              {/* CAMPAIGN INFORMATION */}

              <DetailSection title="Campaign Information">
                <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
                  <DetailItem
                    label="Campaign Type"
                    value={getCampaignTypeLabel(campaign.campaign_type)}
                  />

                  <DetailItem
                    label="Annual Period"
                    value={getAnnualPeriodLabel(campaign)}
                  />

                  <DetailItem
                    label="Recipient Filter"
                    value={campaign.recipient_filter || "—"}
                  />

                  <DetailItem
                    label="Created By"
                    value={campaign.created_by?.name ?? "System"}
                  />
                </div>
              </DetailSection>

              {/* TIMELINE */}

              <DetailSection title="Timeline">
                <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
                  <DetailItem
                    label="Created At"
                    value={formatDate(campaign.created_at)}
                  />

                  <DetailItem
                    label="Scheduled At"
                    value={formatDate(campaign.scheduled_at)}
                  />

                  <DetailItem
                    label="Started At"
                    value={formatDate(campaign.started_at)}
                  />

                  <DetailItem
                    label="Completed At"
                    value={formatDate(campaign.completed_at)}
                  />

                  <DetailItem
                    label="Failed At"
                    value={formatDate(campaign.failed_at)}
                  />
                </div>
              </DetailSection>

              {/* DELIVERY STATISTICS */}

              <DetailSection title="Delivery Statistics">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <DetailStat
                    label="Recipients"
                    value={campaign.statistics.total_recipients}
                  />

                  <DetailStat
                    label="Queued"
                    value={campaign.statistics.total_queued}
                  />

                  <DetailStat
                    label="Sent"
                    value={campaign.statistics.total_sent}
                    tone="success"
                  />

                  <DetailStat
                    label="Failed"
                    value={campaign.statistics.total_failed}
                    tone="danger"
                  />
                </div>
              </DetailSection>

              {/* RECIPIENT STATUS BREAKDOWN */}

              <DetailSection title="Recipient Status Breakdown">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <DetailStat
                    label="Pending"
                    value={campaign.statistics.pending_recipients_count}
                  />

                  <DetailStat
                    label="Queued"
                    value={campaign.statistics.queued_recipients_count}
                  />

                  <DetailStat
                    label="Sent"
                    value={campaign.statistics.sent_recipients_count}
                    tone="success"
                  />

                  <DetailStat
                    label="Failed / Rejected"
                    value={campaign.statistics.failed_recipients_count}
                    tone="danger"
                  />

                  <DetailStat
                    label="Retry Eligible"
                    value={retryEligibleCount}
                    tone="warning"
                  />

                  <DetailStat
                    label="Retry Exhausted"
                    value={campaign.statistics.retry_exhausted}
                  />

                  <DetailStat
                    label="Rejected"
                    value={campaign.statistics.total_rejected}
                    tone="danger"
                  />
                </div>
              </DetailSection>

              {/* RETRY / RECOVERY NOTES */}

              {canRetry && (
                <div className="rounded-md border bg-muted/20 p-3">
                  <p className="text-xs leading-5 text-muted-foreground">
                    {formatNumber(retryEligibleCount)} recipients are eligible
                    for retry according to the server. The backend enforces a
                    maximum of {MAX_SEND_ATTEMPTS} total attempts. SENT and
                    REJECTED recipients are excluded.
                  </p>
                </div>
              )}

              {canRecover && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/20">
                  <p className="text-xs leading-5 text-amber-800 dark:text-amber-300">
                    The server has marked this campaign as recoverable.
                    Resuming continues the existing campaign rather than
                    creating a new one.
                  </p>
                </div>
              )}

              {/* SMS MESSAGE */}

              <DetailSection title="SMS Message">
                <div className="rounded-lg border bg-muted/20 p-4">
                  <p className="whitespace-pre-wrap break-words text-sm leading-6">
                    {campaign.message_body}
                  </p>
                </div>
              </DetailSection>

              {/* GATEWAY INFORMATION */}

              <div className="flex items-start gap-2 rounded-md border bg-muted/20 p-4">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

                <p className="text-xs leading-5 text-muted-foreground">
                  SENT means the SMS gateway accepted the submission. It does
                  not confirm delivery to the recipient&apos;s handset.
                  Ambiguous gateway failures should not be blindly retried,
                  because the gateway may already have accepted the SMS.
                </p>
              </div>
            </div>

            {/* FOOTER (fixed) */}

            <SheetFooter className="border-t p-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Close
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

/* -------------------------------------------------------------------------- */
/* Campaigns Page Content                                                     */
/* -------------------------------------------------------------------------- */

function CampaignsPageContent() {
  /* FILTERS & PAGINATION */

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  /* SHEET & DIALOG STATE */

  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(
    null,
  );

  const [actionFeedback, setActionFeedback] = useState<ActionFeedback | null>(
    null,
  );

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );

  const [confirmError, setConfirmError] = useState<string | null>(null);

  /* DATA */

  const filters = useMemo<SmsCampaignFilters>(
    () => ({
      search: search.trim() || undefined,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      campaign_type: typeFilter === "ALL" ? undefined : typeFilter,
      page,
      per_page: pageSize,
    }),
    [search, statusFilter, typeFilter, page, pageSize],
  );

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useSmsCampaigns(filters);

  const campaigns = useMemo(() => response?.data ?? [], [response]);

  const pagination = response?.meta;
  const summary = pagination?.summary;

  const currentPage = pagination?.current_page ?? page;
  const totalItems = pagination?.total ?? 0;

  const selectedCampaign = useMemo(() => {
    const campaign = campaigns.find((item) => item.id === selectedCampaignId);
    return campaign ? asCapabilities(campaign) : null;
  }, [campaigns, selectedCampaignId]);

  /* MUTATIONS */

  const retryMutation = useRetryFailedCampaign();
  const recoverMutation = useRecoverFailedCampaign();

  const isActionPending = retryMutation.isPending || recoverMutation.isPending;

  /* HANDLERS */

  const resetSelection = useCallback(() => {
    setSelectedCampaignId(null);
    setActionFeedback(null);
  }, []);

  const handleViewCampaign = useCallback((campaign: SmsCampaign) => {
    setSelectedCampaignId(campaign.id);
    setActionFeedback(null);
  }, []);

  const requestAction = useCallback(
    (kind: CampaignActionKind, campaign: SmsCampaign) => {
      const data = asCapabilities(campaign);

      const allowed =
        kind === "retry" ? canRetryCampaign(data) : canResumeCampaign(data);

      if (!allowed || isActionPending) return;

      setConfirmError(null);
      setPendingAction({ kind, campaign: data });
    },
    [isActionPending],
  );

  function cancelAction() {
    if (isActionPending) return;

    setPendingAction(null);
    setConfirmError(null);
  }

  function confirmAction() {
    if (!pendingAction || isActionPending) return;

    const { kind, campaign } = pendingAction;

    const fallbackSuccess =
      kind === "retry"
        ? "The retry request for failed recipients was submitted successfully."
        : "The campaign recovery request was submitted successfully.";

    setConfirmError(null);

    const handleSuccess = (result: { message?: string } | undefined) => {
      setPendingAction(null);
      setSelectedCampaignId(campaign.id);

      setActionFeedback({
        type: "success",
        message: result?.message || fallbackSuccess,
      });

      refetch();
    };

    const handleError = (mutationError: unknown) => {
      setConfirmError(getRequestErrorMessage(mutationError));
    };

    if (kind === "retry") {
      retryMutation.mutate(campaign.id, {
        onSuccess: handleSuccess,
        onError: handleError,
      });
    } else {
      recoverMutation.mutate(campaign.id, {
        onSuccess: handleSuccess,
        onError: handleError,
      });
    }
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
    resetSelection();
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setTypeFilter("ALL");
    setPage(1);
    resetSelection();
  }

  const hasActiveFilters =
    search.trim() !== "" || statusFilter !== "ALL" || typeFilter !== "ALL";

  /* TABLE FILTERS */

  const tableFilters = useMemo<DataTableFilter[]>(
    () => [
      {
        id: "status",
        label: "Campaign Status",
        value: statusFilter,
        options: STATUS_FILTER_OPTIONS,
        onChange: (value) => {
          setStatusFilter(value as StatusFilter);
          setPage(1);
          resetSelection();
        },
      },
      {
        id: "campaign_type",
        label: "Campaign Type",
        value: typeFilter,
        options: TYPE_FILTER_OPTIONS,
        onChange: (value) => {
          setTypeFilter(value as TypeFilter);
          setPage(1);
          resetSelection();
        },
      },
    ],
    [statusFilter, typeFilter, resetSelection],
  );

  /* TABLE COLUMNS */

  const activeActionCampaignId = pendingAction?.campaign.id;

  const columns = useMemo<DataTableColumn<SmsCampaign>[]>(
    () => [
      {
        id: "number",
        header: "#",
        rowNumber: true,
        headerClassName: "w-14 text-center",
        className:
          "w-14 text-center font-medium tabular-nums text-muted-foreground",
      },
      {
        id: "campaign",
        header: "Campaign",
        className: "min-w-[220px] max-w-[260px]",
        cell: (campaign) => (
          <div className="w-full min-w-0 max-w-[260px]">
            <p className="truncate font-medium" title={campaign.title}>
              {campaign.title}
            </p>

            <p
              className="mt-1 truncate text-xs text-muted-foreground"
              title={campaign.id}
            >
              {campaign.id}
            </p>
          </div>
        ),
      },
      {
        id: "campaign_type",
        header: "Type",
        className: "whitespace-nowrap",
        cell: (campaign) => <CampaignTypeBadge type={campaign.campaign_type} />,
      },
      {
        id: "annual_period",
        header: "Annual Period",
        className: "whitespace-nowrap",
        cell: (campaign) => (
          <span className="text-muted-foreground">
            {getAnnualPeriodLabel(campaign)}
          </span>
        ),
      },
      {
        id: "recipients",
        header: "Recipients",
        className: "text-right tabular-nums",
        cell: (campaign) => formatNumber(campaign.statistics.total_recipients),
      },
      {
        id: "sent",
        header: "Sent",
        className: "text-right tabular-nums",
        cell: (campaign) => formatNumber(campaign.statistics.total_sent),
      },
      {
        id: "failed",
        header: "Failed",
        className: "text-right tabular-nums",
        cell: (campaign) => formatNumber(campaign.statistics.total_failed),
      },
      {
        id: "status",
        header: "Status",
        cell: (campaign) => <CampaignStatusBadge status={campaign.status} />,
      },
      {
        id: "actions",
        header: "Actions",
        actions: true,
        className: "min-w-[190px] text-right",
        cell: (campaign) => {
          const data = asCapabilities(campaign);

          const isBusy =
            isActionPending && activeActionCampaignId === campaign.id;

          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`View ${campaign.title}`}
                title="View campaign details"
                onClick={() => handleViewCampaign(campaign)}
              >
                <Eye className="size-4" />
              </Button>

              {canRetryCampaign(data) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  title="Retry eligible failed recipients"
                  onClick={() => requestAction("retry", campaign)}
                  disabled={isActionPending}
                >
                  {isBusy && retryMutation.isPending ? (
                    <RefreshCw className="mr-1.5 size-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="mr-1.5 size-3.5" />
                  )}
                  Retry
                </Button>
              )}

              {canResumeCampaign(data) && (
                <Button
                  type="button"
                  size="sm"
                  title="Resume failed campaign processing"
                  onClick={() => requestAction("recover", campaign)}
                  disabled={isActionPending}
                >
                  {isBusy && recoverMutation.isPending ? (
                    <RefreshCw className="mr-1.5 size-3.5 animate-spin" />
                  ) : (
                    <Play className="mr-1.5 size-3.5" />
                  )}
                  Resume
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [
      isActionPending,
      activeActionCampaignId,
      retryMutation.isPending,
      recoverMutation.isPending,
      handleViewCampaign,
      requestAction,
    ],
  );

  /* ERROR */

  const errorMessage = getRequestErrorMessage(
    error,
    "Unable to retrieve SMS campaigns. Please try again.",
  );

  /* RENDER */

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6">
      {/* PAGE HEADER */}

      <PageHeader
        title="SMS Campaigns"
        description="Monitor automatically generated SMS campaigns and their submission statistics."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`mr-2 size-4 ${isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        }
      />

      {/* SUMMARY */}

      <SummaryGrid columns={4}>
        <SummaryCard
          title="Total Campaigns"
          value={formatNumber(summary?.total_campaigns)}
          description="Matching campaigns"
          icon={MessageSquare}
        />

        <SummaryCard
          title="Completed"
          value={formatNumber(summary?.by_status.completed)}
          description="Finished campaigns"
          icon={CheckCircle2}
        />

        <SummaryCard
          title="Processing"
          value={formatNumber(summary?.by_status.processing)}
          description="Currently processing"
          icon={Clock}
        />

        <SummaryCard
          title="Failed"
          value={formatNumber(summary?.by_status.failed)}
          description="Failed campaigns"
          icon={AlertCircle}
        />
      </SummaryGrid>

      {/* CAMPAIGN HISTORY */}

      <Card>
        <CardContent className="space-y-5 p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold">Campaign History</h2>

              <p className="mt-1 text-sm text-muted-foreground">
                View automatically generated campaigns, their processing
                status, and SMS submission statistics.
              </p>
            </div>

            {isFetching && !isLoading && (
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <RefreshCw className="size-3 animate-spin" />
                Updating...
              </span>
            )}
          </div>

          <DataTableToolbar
            searchValue={search}
            onSearchChange={handleSearchChange}
            searchPlaceholder="Search by campaign title..."
            filters={tableFilters}
            onReset={clearFilters}
          />

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {formatNumber(totalItems)} matching campaigns
              </p>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-8 text-muted-foreground"
              >
                Clear filters
              </Button>
            </div>
          )}

          {/* LOADING */}

          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <RefreshCw className="size-4 animate-spin" />
              Loading campaigns...
            </div>
          )}

          {/* ERROR */}

          {isError && !isLoading && (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/20">
              <AlertCircle className="size-8 text-red-600" />

              <div>
                <p className="font-medium text-red-700 dark:text-red-400">
                  Unable to load campaigns
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  {errorMessage}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => refetch()}
              >
                <RefreshCw className="mr-2 size-4" />
                Try again
              </Button>
            </div>
          )}

          {/* TABLE */}

          {!isLoading && !isError && (
            <>
              <DataTable
                data={campaigns}
                columns={columns}
                getRowId={(campaign) => campaign.id}
                emptyTitle="No campaigns found"
                emptyDescription="There are no campaigns matching your search or filters."
              />

              <DataTablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={totalItems}
                onPageChange={(nextPage) => {
                  setPage(nextPage);
                  resetSelection();
                }}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                  resetSelection();
                }}
                pageSizeOptions={PAGE_SIZE_OPTIONS}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* CAMPAIGN DETAILS SHEET */}

      <CampaignDetailsSheet
        campaign={selectedCampaign}
        feedback={actionFeedback}
        isActionPending={isActionPending}
        onRequestAction={requestAction}
        onClose={resetSelection}
      />

      {/* ACTION CONFIRMATION DIALOG */}

      <ConfirmCampaignActionDialog
        action={pendingAction}
        isPending={isActionPending}
        error={confirmError}
        onConfirm={confirmAction}
        onCancel={cancelAction}
      />
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Protected Page                                                             */
/* -------------------------------------------------------------------------- */

export default function CampaignsPage() {
  return (
    <ProtectedRoute resource="sms_campaigns" action="view">
      <CampaignsPageContent />
    </ProtectedRoute>
  );
}