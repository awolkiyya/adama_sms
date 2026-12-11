
"use client";

import { useMemo, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { useLocale, useTranslations } from "next-intl";

import {
  AlertTriangle,
  Archive,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  Lock,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
} from "lucide-react";

import {
  DataTable,
  DataTablePagination,
  DataTableToolbar,
  type DataTableColumn,
  type DataTableFilter,
} from "@/components/shared/data-table";

import { PageHeader } from "@/components/shared/page-header";
import { SummaryCard } from "@/components/shared/summary";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import Can from "@/components/access/Can";
import ProtectedRoute from "@/components/access/ProtectedRoute";

import {
  useAnnualPeriods,
  useCreateAnnualPeriod,
  useUpdateAnnualPeriod,
  useActivateAnnualPeriod,
  useCloseAnnualPeriod,
  useArchiveAnnualPeriod,
} from "@/hooks/useAnnualPeriods";

import type {
  AnnualPeriod,
  AnnualPeriodStatus,
  CreateAnnualPeriodPayload,
} from "@/types/annual-period";

import EthiopianDatePicker, {
  defaultCalendar,
} from "@/components/input/EthiopianDatePicker";

/* -------------------------------------------------------------------------- */
/* Types and constants                                                        */
/* -------------------------------------------------------------------------- */

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

type ConfirmAction = "ACTIVATE" | "CLOSE" | "ARCHIVE";
type ActionType = "VIEW" | "EDIT" | ConfirmAction;

type PeriodForm = {
  name: string;
  year: string;
  start_date: string;
  end_date: string;
  description: string;
};

const EMPTY_FORM: PeriodForm = {
  name: "",
  year: "",
  start_date: "",
  end_date: "",
  description: "",
};

const STATUS_CONFIG: Record<
  AnnualPeriodStatus,
  {
    labelKey: string;
    icon: typeof CheckCircle2;
    className: string;
  }
> = {
  DRAFT: {
    labelKey: "status.draft",
    icon: Clock3,
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400",
  },
  ACTIVE: {
    labelKey: "status.active",
    icon: CheckCircle2,
    className:
      "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400",
  },
  CLOSED: {
    labelKey: "status.closed",
    icon: Lock,
    className: "bg-muted text-muted-foreground",
  },
  ARCHIVED: {
    labelKey: "status.archived",
    icon: Archive,
    className:
      "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400",
  },
};

const CONFIRM_CONFIG: Record<
  ConfirmAction,
  {
    titleKey: string;
    descriptionKey: string;
    warningKey: string;
    confirmKey: string;
    pendingKey: string;
    destructive: boolean;
    icon: typeof Play;
  }
> = {
  ACTIVATE: {
    titleKey: "confirm.activate.title",
    descriptionKey: "confirm.activate.description",
    warningKey: "confirm.activate.warning",
    confirmKey: "confirm.activate.confirm",
    pendingKey: "confirm.activate.pending",
    destructive: false,
    icon: Play,
  },
  CLOSE: {
    titleKey: "confirm.close.title",
    descriptionKey: "confirm.close.description",
    warningKey: "confirm.close.warning",
    confirmKey: "confirm.close.confirm",
    pendingKey: "confirm.close.pending",
    destructive: true,
    icon: Lock,
  },
  ARCHIVE: {
    titleKey: "confirm.archive.title",
    descriptionKey: "confirm.archive.description",
    warningKey: "confirm.archive.warning",
    confirmKey: "confirm.archive.confirm",
    pendingKey: "confirm.archive.pending",
    destructive: false,
    icon: Archive,
  },
};

/* -------------------------------------------------------------------------- */
/* Date helpers                                                               */
/* -------------------------------------------------------------------------- */

function parseApiDate(
  value: string | null | undefined,
): Date | null {
  if (!value) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
    value.slice(0, 10),
  );

  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/** Convert a local Date into Gregorian YYYY-MM-DD for Laravel. */
function formatApiDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/** Display a Gregorian API date using the Ethiopian calendar. */
function formatDate(
  value: string | null | undefined,
): string {
  const parsed = parseApiDate(value);

  return parsed
    ? defaultCalendar.formatDate(parsed)
    : "—";
}

/** Whole days until a Gregorian API date. */
function daysUntil(
  value: string | null | undefined,
): number | null {
  const target = parseApiDate(value);

  if (!target) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.round(
    (target.getTime() - today.getTime()) / 86_400_000,
  );
}

/* -------------------------------------------------------------------------- */
/* General helpers                                                            */
/* -------------------------------------------------------------------------- */

function formatNumber(
  value: number | null | undefined,
  locale: string,
): string {
  const localeMap: Record<string, string> = {
    en: "en-US",
    am: "am-ET",
    or: "om-ET",
  };

  return new Intl.NumberFormat(
    localeMap[locale] ?? "en-US",
  ).format(value ?? 0);
}

function getPercentage(
  value: number | null | undefined,
  total: number | null | undefined,
): number {
  return total && total > 0
    ? Math.round(((value ?? 0) / total) * 100)
    : 0;
}

function getErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

/* -------------------------------------------------------------------------- */
/* Form helpers                                                               */
/* -------------------------------------------------------------------------- */

function toForm(period: AnnualPeriod): PeriodForm {
  return {
    name: period.name,
    year: String(period.year),
    start_date: period.start_date?.slice(0, 10) ?? "",
    end_date: period.end_date?.slice(0, 10) ?? "",
    description: period.description ?? "",
  };
}

function toPayload(
  form: PeriodForm,
): CreateAnnualPeriodPayload {
  return {
    name: form.name.trim(),
    year: Number(form.year),
    start_date: form.start_date,
    end_date: form.end_date,
    description: form.description.trim() || null,
  };
}

/* -------------------------------------------------------------------------- */
/* Small components                                                           */
/* -------------------------------------------------------------------------- */

function StatusBadge({
  status,
}: {
  status: AnnualPeriodStatus;
}) {
  const t = useTranslations("annual_periods");

  const {
    labelKey,
    icon: Icon,
    className,
  } = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${className}`}
    >
      <Icon className="size-3.5" />
      {t(labelKey)}
    </span>
  );
}

/** Deadline hint, shown only for the active period. */
function DeadlineHint({
  period,
}: {
  period: AnnualPeriod;
}) {
  const t = useTranslations("annual_periods");

  if (period.status !== "ACTIVE") return null;

  const days = daysUntil(period.end_date);

  if (days === null) return null;

  if (days < 0) {
    const overdue = Math.abs(days);

    return (
      <p className="mt-0.5 text-xs font-medium text-red-600">
        {t("deadline.overdue", { count: overdue })}
      </p>
    );
  }

  if (days === 0) {
    return (
      <p className="mt-0.5 text-xs font-medium text-amber-600">
        {t("deadline.due_today")}
      </p>
    );
  }

  return (
    <p
      className={`mt-0.5 text-xs ${
        days <= 14
          ? "font-medium text-amber-600"
          : "text-muted-foreground"
      }`}
    >
      {t("deadline.days_left", { count: days })}
    </p>
  );
}

/**
 * Read-only payment progress.
 * This page displays statistics but does not provide trader management.
 */
function PaymentProgress({
  period,
}: {
  period: AnnualPeriod;
}) {
  const t = useTranslations("annual_periods");
  const locale = useLocale();

  const total = period.statistics?.total_traders ?? 0;
  const paid = period.statistics?.paid_traders ?? 0;
  const percentage = getPercentage(paid, total);

  if (total === 0) {
    return (
      <span className="text-sm text-muted-foreground">
        {t("progress.no_records")}
      </span>
    );
  }

  return (
    <div className="min-w-[150px] space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="tabular-nums text-muted-foreground">
          {t("progress.paid_count", {
            count: formatNumber(paid, locale),
          })}
        </span>

        <span className="font-medium tabular-nums">
          {percentage}%
        </span>
      </div>

      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={t("progress.aria_label", {
          name: period.name,
        })}
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-emerald-500"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function InlineError({
  message,
}: {
  message: string;
}) {
  if (!message) return null;

  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

function FormField({
  id,
  label,
  optional,
  hint,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  const t = useTranslations("annual_periods");

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}

        {optional && (
          <span className="ml-1 font-normal text-muted-foreground">
            ({t("form.optional")})
          </span>
        )}
      </label>

      {children}

      {hint && (
        <p className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Period actions                                                             */
/* -------------------------------------------------------------------------- */

function PeriodActions({
  period,
  onAction,
}: {
  period: AnnualPeriod;
  onAction: (
    action: ActionType,
    period: AnnualPeriod,
  ) => void;
}) {
  const t = useTranslations("annual_periods");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex size-8 items-center justify-center rounded-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={t("actions.for_period", {
          name: period.name,
        })}
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {t("actions.period_actions")}
          </DropdownMenuLabel>

          <Can resource="annual_periods" action="view">
            <DropdownMenuItem
              onClick={() => onAction("VIEW", period)}
            >
              <Eye className="mr-2 size-4" />
              {t("actions.view_details")}
            </DropdownMenuItem>
          </Can>

          {period.status === "DRAFT" && (
            <Can resource="annual_periods" action="update">
              <DropdownMenuItem
                onClick={() => onAction("EDIT", period)}
              >
                <Pencil className="mr-2 size-4" />
                {t("actions.edit_period")}
              </DropdownMenuItem>
            </Can>
          )}
        </DropdownMenuGroup>

        {period.status === "DRAFT" && (
          <>
            <DropdownMenuSeparator />

            <Can resource="annual_periods" action="activate">
              <DropdownMenuItem
                onClick={() => onAction("ACTIVATE", period)}
              >
                <Play className="mr-2 size-4" />
                {t("actions.activate_period")}
              </DropdownMenuItem>
            </Can>
          </>
        )}

        {period.status === "ACTIVE" && (
          <>
            <DropdownMenuSeparator />

            <Can resource="annual_periods" action="close">
              <DropdownMenuItem
                onClick={() => onAction("CLOSE", period)}
                className="text-destructive focus:text-destructive"
              >
                <Lock className="mr-2 size-4" />
                {t("actions.close_period")}
              </DropdownMenuItem>
            </Can>
          </>
        )}

        {period.status === "CLOSED" && (
          <>
            <DropdownMenuSeparator />

            <Can resource="annual_periods" action="archive">
              <DropdownMenuItem
                onClick={() => onAction("ARCHIVE", period)}
              >
                <Archive className="mr-2 size-4" />
                {t("actions.archive_period")}
              </DropdownMenuItem>
            </Can>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* -------------------------------------------------------------------------- */
/* Period form fields                                                         */
/* -------------------------------------------------------------------------- */

function PeriodFormFields({
  form,
  setForm,
  prefix,
}: {
  form: PeriodForm;
  setForm: Dispatch<SetStateAction<PeriodForm>>;
  prefix: "create" | "edit";
}) {
  const t = useTranslations("annual_periods");

  const maxEthiopianYear =
    defaultCalendar.toEthiopian(new Date()).year + 2;

  function handleYearChange(year: string) {
    setForm((previous) => {
      const yearNumber = Number(year);

      const suggestedName =
        Number.isInteger(yearNumber) && yearNumber >= 1900
          ? `${yearNumber}/${yearNumber + 1}`
          : "";

      const previousSuggestion =
        /^\d{4}\/\d{4}$/.test(previous.name);

      return {
        ...previous,
        year,
        name:
          !previous.name || previousSuggestion
            ? suggestedName
            : previous.name,
      };
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id={`${prefix}-period-year`}
          label={t("form.annual_year")}
          hint={t("form.annual_year_hint")}
        >
          <Input
            id={`${prefix}-period-year`}
            type="number"
            min="1900"
            max="9999"
            step="1"
            value={form.year}
            onChange={(event) =>
              handleYearChange(event.target.value)
            }
            placeholder={t("form.year_placeholder")}
          />
        </FormField>

        <FormField
          id={`${prefix}-period-name`}
          label={t("form.period_name")}
        >
          <Input
            id={`${prefix}-period-name`}
            value={form.name}
            onChange={(event) =>
              setForm((previous) => ({
                ...previous,
                name: event.target.value,
              }))
            }
            placeholder={t("form.name_placeholder")}
            maxLength={255}
          />
        </FormField>
      </div>

      <FormField
        id={`${prefix}-period-start`}
        label={t("form.start_date")}
        hint={t("form.start_date_hint")}
      >
        <EthiopianDatePicker
          id={`${prefix}-period-start`}
          value={parseApiDate(form.start_date)}
          onChange={(date) => {
            const newStartDate = formatApiDate(date);

            setForm((previous) => ({
              ...previous,
              start_date: newStartDate,
              end_date:
                previous.end_date &&
                previous.end_date < newStartDate
                  ? ""
                  : previous.end_date,
            }));
          }}
          placeholder={t("form.start_date_placeholder")}
          yearMode="FULL"
          minYear={1900}
          maxYear={maxEthiopianYear}
          searchable
        />
      </FormField>

      <FormField
        id={`${prefix}-period-end`}
        label={t("form.end_date")}
        hint={t("form.end_date_hint")}
      >
        <EthiopianDatePicker
          id={`${prefix}-period-end`}
          value={parseApiDate(form.end_date)}
          onChange={(date) =>
            setForm((previous) => ({
              ...previous,
              end_date: formatApiDate(date),
            }))
          }
          placeholder={t("form.end_date_placeholder")}
          yearMode="FULL"
          minYear={1900}
          maxYear={maxEthiopianYear}
          searchable
        />
      </FormField>

      <FormField
        id={`${prefix}-period-description`}
        label={t("form.description")}
        optional
      >
        <textarea
          id={`${prefix}-period-description`}
          value={form.description}
          onChange={(event) =>
            setForm((previous) => ({
              ...previous,
              description: event.target.value,
            }))
          }
          placeholder={t("form.description_placeholder")}
          rows={3}
          className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
      </FormField>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Period form dialog                                                         */
/* -------------------------------------------------------------------------- */

function PeriodFormDialog({
  open,
  mode,
  form,
  setForm,
  error,
  isPending,
  onSubmit,
  onClose,
}: {
  open: boolean;
  mode: "create" | "edit";
  form: PeriodForm;
  setForm: Dispatch<SetStateAction<PeriodForm>>;
  error: string;
  isPending: boolean;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("annual_periods");
  const isCreate = mode === "create";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isPending) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isCreate
              ? t("form.create_title")
              : t("form.edit_title")}
          </DialogTitle>

          <DialogDescription>
            {isCreate
              ? t("form.create_description")
              : t("form.edit_description")}
          </DialogDescription>
        </DialogHeader>

        <PeriodFormFields
          form={form}
          setForm={setForm}
          prefix={mode}
        />

        {isCreate && (
          <div className="flex items-center justify-between gap-3 rounded-md border bg-muted/30 p-3">
            <p className="text-xs leading-5 text-muted-foreground">
              {t("form.draft_notice")}
            </p>

            <StatusBadge status="DRAFT" />
          </div>
        )}

        <InlineError message={error} />

        <DialogFooter>
          <Button
            variant="outline"
            disabled={isPending}
            onClick={onClose}
          >
            {t("common.cancel")}
          </Button>

          <Button
            onClick={onSubmit}
            disabled={isPending}
          >
            {isCreate && (
              <Plus className="mr-2 size-4" />
            )}

            {isPending
              ? isCreate
                ? t("form.creating")
                : t("form.saving")
              : isCreate
                ? t("form.create_button")
                : t("form.save_button")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Period details dialog                                                      */
/* -------------------------------------------------------------------------- */

function PeriodDetailsDialog({
  period,
  onClose,
}: {
  period: AnnualPeriod | null;
  onClose: () => void;
}) {
  const t = useTranslations("annual_periods");
  const locale = useLocale();

  const statistics = period?.statistics;

  return (
    <Dialog
      open={Boolean(period)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {t("details.title")}
          </DialogTitle>

          <DialogDescription>
            {t("details.description")}
          </DialogDescription>
        </DialogHeader>

        {period && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 rounded-lg border p-4">
              <div>
                <p className="text-lg font-semibold">
                  {period.name}
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  {t("details.year", {
                    year: period.year,
                  })}
                </p>
              </div>

              <StatusBadge status={period.status} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {t("details.start_date")}
                </p>

                <p className="mt-1 text-sm font-medium">
                  {formatDate(period.start_date)}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  {t("details.payment_deadline")}
                </p>

                <p className="mt-1 text-sm font-medium">
                  {formatDate(period.end_date)}
                </p>

                <DeadlineHint period={period} />
              </div>
            </div>

            {period.description && (
              <div>
                <p className="text-xs text-muted-foreground">
                  {t("details.description_label")}
                </p>

                <p className="mt-1 text-sm">
                  {period.description}
                </p>
              </div>
            )}

            <div className="space-y-3">
              <p className="text-sm font-semibold">
                {t("details.statistics_title")}
              </p>

              <PaymentProgress period={period} />

              <dl className="divide-y rounded-lg border">
                {[
                  {
                    label: t("details.total_traders"),
                    value: statistics?.total_traders,
                  },
                  {
                    label: t("details.active_traders"),
                    value: statistics?.active_traders,
                  },
                  {
                    label: t("details.paid_traders"),
                    value: statistics?.paid_traders,
                  },
                  {
                    label: t("details.unpaid_traders"),
                    value: statistics?.unpaid_traders,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between px-4 py-2.5"
                  >
                    <dt className="text-sm text-muted-foreground">
                      {item.label}
                    </dt>

                    <dd className="text-sm font-medium tabular-nums">
                      {formatNumber(item.value, locale)}
                    </dd>
                  </div>
                ))}
              </dl>

              {!statistics && (
                <p className="text-xs text-muted-foreground">
                  {t("details.statistics_unavailable")}
                </p>
              )}
            </div>

            <div className="rounded-lg border bg-muted/20 p-4">
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 size-5 shrink-0 text-muted-foreground" />

                <div>
                  <p className="text-sm font-medium">
                    {t("details.sms_period_title")}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {t("details.sms_period_description")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("common.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Confirmation dialog                                                        */
/* -------------------------------------------------------------------------- */

function ConfirmActionDialog({
  action,
  period,
  error,
  isPending,
  onConfirm,
  onClose,
}: {
  action: ConfirmAction | null;
  period: AnnualPeriod | null;
  error: string;
  isPending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("annual_periods");

  const config = action
    ? CONFIRM_CONFIG[action]
    : null;

  const Icon = config?.icon;

  const deadlineNotPassed =
    action === "CLOSE" && period
      ? (daysUntil(period.end_date) ?? -1) >= 0
      : false;

  return (
    <Dialog
      open={Boolean(action)}
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        {config && Icon && (
          <>
            <DialogHeader>
              <DialogTitle>
                {t(config.titleKey)}
              </DialogTitle>

              <DialogDescription>
                {t(config.descriptionKey)}
              </DialogDescription>
            </DialogHeader>

            {period && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-lg border p-4">
                  <div>
                    <p className="font-semibold">
                      {period.name}
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatDate(period.start_date)} –{" "}
                      {formatDate(period.end_date)}
                    </p>
                  </div>

                  <StatusBadge status={period.status} />
                </div>

                <div className="flex gap-3 rounded-lg bg-muted p-3">
                  <AlertTriangle className="mt-0.5 size-5 shrink-0 text-muted-foreground" />

                  <p className="text-sm text-muted-foreground">
                    {t(config.warningKey)}
                  </p>
                </div>

                {deadlineNotPassed && (
                  <div className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                    <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />

                    <p className="text-sm text-muted-foreground">
                      {t("confirm.close.deadline_warning")}
                    </p>
                  </div>
                )}

                <InlineError message={error} />
              </div>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                disabled={isPending}
                onClick={onClose}
              >
                {t("common.cancel")}
              </Button>

              <Button
                variant={
                  config.destructive
                    ? "destructive"
                    : "default"
                }
                onClick={onConfirm}
                disabled={isPending}
              >
                <Icon className="mr-2 size-4" />

                {isPending
                  ? t(config.pendingKey)
                  : t(config.confirmKey)}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Main page                                                                  */
/* -------------------------------------------------------------------------- */

function AnnualPeriodsPageContent() {
  const t = useTranslations("annual_periods");
  const locale = useLocale();

  /* --------------------------- Filters and pagination ---------------------- */

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filters = useMemo(
    () => ({
      search: search.trim() || undefined,
      status:
        statusFilter === "ALL"
          ? undefined
          : (statusFilter as AnnualPeriodStatus),
      page: currentPage,
      per_page: pageSize,
      sort_by: "year" as const,
      sort_direction: "desc" as const,
    }),
    [search, statusFilter, currentPage, pageSize],
  );

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useAnnualPeriods(filters);

  const periods = data?.data ?? [];
  const summary = data?.meta?.summary;

  const totalRecords = data?.meta?.total ?? 0;
  const totalPages = Math.max(
    data?.meta?.last_page ?? 1,
    1,
  );

  const safeCurrentPage =
    data?.meta?.current_page ?? currentPage;

  const rowNumberStart =
    (safeCurrentPage - 1) * pageSize;

  const hasActiveFilters =
    search.trim() !== "" || statusFilter !== "ALL";

  /* -------------------------------- Mutations ------------------------------- */

  const createMutation = useCreateAnnualPeriod();
  const updateMutation = useUpdateAnnualPeriod();
  const activateMutation = useActivateAnnualPeriod();
  const closeMutation = useCloseAnnualPeriod();
  const archiveMutation = useArchiveAnnualPeriod();

  const isMutationPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    activateMutation.isPending ||
    closeMutation.isPending ||
    archiveMutation.isPending;

  /* ------------------------------- Dialog state ---------------------------- */

  const [selectedPeriod, setSelectedPeriod] =
    useState<AnnualPeriod | null>(null);

  const [activeAction, setActiveAction] =
    useState<ActionType | null>(null);

  const [actionError, setActionError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);

  const [createForm, setCreateForm] =
    useState<PeriodForm>({ ...EMPTY_FORM });

  const [editForm, setEditForm] =
    useState<PeriodForm>({ ...EMPTY_FORM });

  const [createError, setCreateError] = useState("");

  const confirmAction: ConfirmAction | null =
    activeAction === "ACTIVATE" ||
    activeAction === "CLOSE" ||
    activeAction === "ARCHIVE"
      ? activeAction
      : null;

  const confirmPending =
    confirmAction === "ACTIVATE"
      ? activateMutation.isPending
      : confirmAction === "CLOSE"
        ? closeMutation.isPending
        : confirmAction === "ARCHIVE"
          ? archiveMutation.isPending
          : false;

  /* -------------------------------- Handlers -------------------------------- */

  function validatePeriod(form: PeriodForm): string | null {
    if (
      !form.name.trim() ||
      !form.year.trim() ||
      !form.start_date ||
      !form.end_date
    ) {
      return t("validation.required");
    }

    const year = Number(form.year);

    if (
      !Number.isInteger(year) ||
      year < 1900 ||
      year > 9999
    ) {
      return t("validation.year");
    }

    if (
      !parseApiDate(form.start_date) ||
      !parseApiDate(form.end_date)
    ) {
      return t("validation.dates");
    }

    if (form.end_date < form.start_date) {
      return t("validation.deadline");
    }

    return null;
  }

  function updateSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function updateStatus(value: string) {
    setStatusFilter(value);
    setCurrentPage(1);
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setCurrentPage(1);
  }

  function handlePageChange(page: number) {
    setCurrentPage(
      Math.min(Math.max(page, 1), totalPages),
    );
  }

  function handlePageSizeChange(size: number) {
    setPageSize(size);
    setCurrentPage(1);
  }

  function openAction(
    action: ActionType,
    period: AnnualPeriod,
  ) {
    setSelectedPeriod(period);
    setActiveAction(action);
    setActionError("");

    if (action === "EDIT") {
      setEditForm(toForm(period));
    }
  }

  function closeDialog() {
    if (isMutationPending) return;

    setSelectedPeriod(null);
    setActiveAction(null);
    setActionError("");
  }

  function openCreateDialog() {
    setCreateForm({ ...EMPTY_FORM });
    setCreateError("");
    setCreateOpen(true);
  }

  function closeCreateDialog() {
    if (createMutation.isPending) return;

    setCreateOpen(false);
    setCreateError("");
  }

  async function createPeriod() {
    const validationError = validatePeriod(createForm);

    if (validationError) {
      setCreateError(validationError);
      return;
    }

    setCreateError("");

    try {
      await createMutation.mutateAsync(
        toPayload(createForm),
      );

      setCreateForm({ ...EMPTY_FORM });
      setCreateOpen(false);
      resetFilters();
    } catch (err) {
      setCreateError(
        getErrorMessage(err, t("errors.unexpected")),
      );
    }
  }

  async function savePeriod() {
    if (!selectedPeriod) return;

    const validationError = validatePeriod(editForm);

    if (validationError) {
      setActionError(validationError);
      return;
    }

    setActionError("");

    try {
      await updateMutation.mutateAsync({
        id: selectedPeriod.id,
        payload: toPayload(editForm),
      });

      setSelectedPeriod(null);
      setActiveAction(null);
    } catch (err) {
      setActionError(
        getErrorMessage(err, t("errors.unexpected")),
      );
    }
  }

  async function runConfirmedAction() {
    if (!selectedPeriod || !confirmAction) return;

    setActionError("");

    try {
      if (confirmAction === "ACTIVATE") {
        await activateMutation.mutateAsync(
          selectedPeriod.id,
        );
      } else if (confirmAction === "CLOSE") {
        await closeMutation.mutateAsync(
          selectedPeriod.id,
        );
      } else {
        await archiveMutation.mutateAsync(
          selectedPeriod.id,
        );
      }

      setSelectedPeriod(null);
      setActiveAction(null);
    } catch (err) {
      setActionError(
        getErrorMessage(err, t("errors.unexpected")),
      );
    }
  }

  /* ------------------------------ Table definition ------------------------- */

  const tableFilters: DataTableFilter[] = [
    {
      id: "status",
      label: t("filters.status"),
      value: statusFilter,
      options: [
        { label: t("filters.all_statuses"), value: "ALL" },
        { label: t("status.draft"), value: "DRAFT" },
        { label: t("status.active"), value: "ACTIVE" },
        { label: t("status.closed"), value: "CLOSED" },
        { label: t("status.archived"), value: "ARCHIVED" },
      ],
      onChange: updateStatus,
    },
  ];

  const columns: DataTableColumn<AnnualPeriod>[] = [
    {
      id: "number",
      header: "#",
      rowNumber: true,
      headerClassName: "w-14 text-center",
      className:
        "w-14 text-center font-medium tabular-nums text-muted-foreground",
    },
    {
      id: "period",
      header: t("columns.annual_period"),
      className: "min-w-[150px] py-3.5",
      headerClassName: "min-w-[150px]",
      cell: (period) => (
        <div>
          <p className="font-medium text-foreground">
            {period.name}
          </p>

          <p className="mt-0.5 text-xs text-muted-foreground">
            {period.year}
          </p>
        </div>
      ),
    },
    {
      id: "start_date",
      header: t("columns.start_date"),
      className:
        "min-w-[140px] whitespace-nowrap text-sm text-muted-foreground",
      cell: (period) => formatDate(period.start_date),
    },
    {
      id: "end_date",
      header: t("columns.payment_deadline"),
      className: "min-w-[160px] whitespace-nowrap",
      cell: (period) => (
        <div>
          <p className="text-sm text-muted-foreground">
            {formatDate(period.end_date)}
          </p>

          <DeadlineHint period={period} />
        </div>
      ),
    },
    {
      id: "traders",
      header: t("columns.total_traders"),
      className: "min-w-[110px] font-medium tabular-nums",
      cell: (period) =>
        formatNumber(period.statistics?.total_traders, locale),
    },
    {
      id: "payment_progress",
      header: t("columns.payment_progress"),
      className: "min-w-[180px]",
      headerClassName: "min-w-[180px]",
      cell: (period) => (
        <PaymentProgress period={period} />
      ),
    },
    {
      id: "status",
      header: t("columns.status"),
      className: "min-w-[120px]",
      cell: (period) => (
        <StatusBadge status={period.status} />
      ),
    },
    {
      id: "actions",
      header: t("columns.actions"),
      actions: true,
      stopRowClick: true,
      headerClassName: "w-20 text-right",
      className: "w-20 text-right",
      cell: (period) => (
        <PeriodActions
          period={period}
          onAction={openAction}
        />
      ),
    },
  ];

  /* ---------------------------------- Render ------------------------------- */

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Can resource="annual_periods" action="create">
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 size-4" />
              {t("create_period")}
            </Button>
          </Can>
        }
      />

      {/* Summary */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title={t("summary.total_periods")}
          value={formatNumber(summary?.total_periods, locale)}
          description={t("summary.all_periods")}
          icon={CalendarDays}
        />

        <SummaryCard
          title={t("summary.active_periods")}
          value={formatNumber(summary?.active_periods, locale)}
          description={t("summary.currently_active")}
          icon={CheckCircle2}
        />

        <SummaryCard
          title={t("summary.draft_periods")}
          value={formatNumber(summary?.draft_periods, locale)}
          description={t("summary.not_activated")}
          icon={Clock3}
        />

        <SummaryCard
          title={t("summary.closed_periods")}
          value={formatNumber(summary?.closed_periods, locale)}
          description={t("summary.completed_periods")}
          icon={Lock}
        />
      </section>

      {/* Records */}
      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="space-y-4 border-b p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">
                {t("records.title")}
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {t("records.description")}
              </p>
            </div>

            <span className="text-sm text-muted-foreground">
              {t("records.matching_records", {
                count: formatNumber(totalRecords, locale),
              })}
              {isFetching && !isLoading
                ? ` · ${t("records.updating")}`
                : ""}
            </span>
          </div>

          <DataTableToolbar
            searchValue={search}
            onSearchChange={updateSearch}
            searchPlaceholder={t("records.search_placeholder")}
            filters={tableFilters}
            onReset={
              hasActiveFilters ? resetFilters : undefined
            }
          />
        </div>

        {isLoading && (
          <div className="flex min-h-48 items-center justify-center">
            <p className="text-sm text-muted-foreground">
              {t("loading")}
            </p>
          </div>
        )}

        {!isLoading && isError && (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 p-6 text-center">
            <AlertTriangle className="size-8 text-destructive" />

            <div>
              <p className="font-medium">
                {t("errors.load_title")}
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                {getErrorMessage(error, t("errors.unexpected"))}
              </p>
            </div>

            <Button
              variant="outline"
              onClick={() => refetch()}
            >
              {t("common.try_again")}
            </Button>
          </div>
        )}

        {!isLoading && !isError && (
          <>
            <DataTable
              data={periods}
              columns={columns}
              getRowId={(period) => period.id}
              rowNumberStart={rowNumberStart}
              emptyTitle={t("empty.title")}
              emptyDescription={
                hasActiveFilters
                  ? t("empty.filtered")
                  : t("empty.no_records")
              }
              emptyAction={
                hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {t("common.clear_filters")}
                  </button>
                ) : undefined
              }
            />

            <DataTablePagination
              page={safeCurrentPage}
              pageSize={pageSize}
              totalItems={totalRecords}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
            />
          </>
        )}
      </section>

      {/* Create dialog */}
      <PeriodFormDialog
        open={createOpen}
        mode="create"
        form={createForm}
        setForm={setCreateForm}
        error={createError}
        isPending={createMutation.isPending}
        onSubmit={createPeriod}
        onClose={closeCreateDialog}
      />

      {/* Edit dialog */}
      <PeriodFormDialog
        open={activeAction === "EDIT"}
        mode="edit"
        form={editForm}
        setForm={setEditForm}
        error={actionError}
        isPending={updateMutation.isPending}
        onSubmit={savePeriod}
        onClose={closeDialog}
      />

      {/* Details dialog */}
      <PeriodDetailsDialog
        period={
          activeAction === "VIEW"
            ? selectedPeriod
            : null
        }
        onClose={closeDialog}
      />

      {/* Activate / close / archive dialog */}
      <ConfirmActionDialog
        action={confirmAction}
        period={selectedPeriod}
        error={actionError}
        isPending={confirmPending}
        onConfirm={runConfirmedAction}
        onClose={closeDialog}
      />

      {isMutationPending && (
        <span className="sr-only" aria-live="polite">
          {t("records.saving_changes")}
        </span>
      )}
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Protected page                                                             */
/* -------------------------------------------------------------------------- */

export default function AnnualPeriodsPage() {
  return (
    <ProtectedRoute
      resource="annual_periods"
      action="view"
    >
      <AnnualPeriodsPageContent />
    </ProtectedRoute>
  );
}
