
"use client";

import { useMemo, useState } from "react";

import {
  AlertCircle,
  Check,
  Info,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import {
  useCreateNotificationSetting,
  useDeleteNotificationSetting,
  useNotificationSettings,
  useUpdateNotificationSetting,
} from "@/hooks/useNotificationSettings";

import type {
  NotificationSetting,
  NotificationType,
  NotificationTimingType,
} from "@/types/notification-setting";

/* -------------------------------------------------------------------------- */
/* Types & constants                                                          */
/* -------------------------------------------------------------------------- */

type RuleFormState = {
  name: string;
  notification_type: NotificationType;
  days_offset: number;
};

const EMPTY_RULE: RuleFormState = {
  name: "",
  notification_type: "PAYMENT_REMINDER",
  days_offset: 1,
};

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring";

function getTiming(type: NotificationType): NotificationTimingType {
  return type === "PAYMENT_REMINDER" ? "BEFORE" : "AFTER";
}

function formatRuleTiming(rule: {
  days_offset: number;
  timing_type: NotificationTimingType;
}) {
  const unit = rule.days_offset === 1 ? "day" : "days";
  const direction = rule.timing_type === "BEFORE" ? "before" : "after";

  return `${rule.days_offset} ${unit} ${direction} payment deadline`;
}

function getRuleTypeDescription(type: NotificationType) {
  return type === "PAYMENT_REMINDER"
    ? "Sent to active traders whose payment status is UNPAID."
    : "Sent only to traders whose penalty eligibility has been verified.";
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

/* -------------------------------------------------------------------------- */
/* Schedule timeline                                                          */
/* -------------------------------------------------------------------------- */

function ScheduleTimeline({
  rules,
}: {
  rules: NotificationSetting[];
}) {
  const active = rules.filter((rule) => rule.is_enabled);

  const maxBefore = Math.max(
    1,
    ...active
      .filter((rule) => rule.timing_type === "BEFORE")
      .map((rule) => rule.days_offset),
  );

  const maxAfter = Math.max(
    1,
    ...active
      .filter((rule) => rule.timing_type === "AFTER")
      .map((rule) => rule.days_offset),
  );

  function position(rule: NotificationSetting) {
    return rule.timing_type === "BEFORE"
      ? 50 - (rule.days_offset / maxBefore) * 44
      : 50 + (rule.days_offset / maxAfter) * 44;
  }

  return (
    <div className="space-y-4">
      {active.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          No enabled rules. Enable a rule to see it on the timeline.
        </p>
      ) : (
        <div
          className="relative h-24"
          role="img"
          aria-label="Notification timeline"
        >
          {/* Timeline axis */}
          <div className="absolute inset-x-0 top-9 h-px bg-border" />

          {/* Deadline marker */}
          <div className="absolute left-1/2 top-2 flex -translate-x-1/2 flex-col items-center">
            <span className="text-[11px] font-medium text-muted-foreground">
              Deadline
            </span>

            <span className="mt-1 h-7 w-0.5 rounded-full bg-foreground" />
          </div>

          {/* Rule markers */}
          {active.map((rule) => {
            const isReminder =
              rule.notification_type === "PAYMENT_REMINDER";

            const sign = rule.timing_type === "BEFORE" ? "-" : "+";

            return (
              <div
                key={rule.id}
                title={`${rule.name}: ${formatRuleTiming(rule)}`}
                className="absolute top-[30px] flex -translate-x-1/2 flex-col items-center"
                style={{ left: `${position(rule)}%` }}
              >
                <span
                  className={`size-3.5 rounded-full ring-4 ring-background ${
                    isReminder ? "bg-primary" : "bg-amber-500"
                  }`}
                />

                <span className="mt-2 text-[11px] font-medium tabular-nums text-muted-foreground">
                  {sign}
                  {rule.days_offset}d
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-primary" />
          Payment reminder
        </span>

        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-amber-500" />
          Penalty notification
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function NotificationSettingsPage() {
  /* ------------------------------ API queries ----------------------------- */

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useNotificationSettings({
    per_page: 100,
    sort_by: "sort_order",
    sort_direction: "asc",
  });

  const createSetting = useCreateNotificationSetting();
  const updateSetting = useUpdateNotificationSetting();
  const deleteSetting = useDeleteNotificationSetting();

  const rules = data?.data ?? [];

  /* ------------------------------ Local state ----------------------------- */

  const [showRuleForm, setShowRuleForm] = useState(false);

  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);

  const [ruleForm, setRuleForm] =
    useState<RuleFormState>(EMPTY_RULE);

  const [pendingDeleteId, setPendingDeleteId] =
    useState<number | null>(null);

  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  /* ------------------------------ Derived data ---------------------------- */

  const paymentRules = useMemo(
    () =>
      rules
        .filter(
          (rule) => rule.notification_type === "PAYMENT_REMINDER",
        )
        .sort((a, b) => b.days_offset - a.days_offset),
    [rules],
  );

  const penaltyRules = useMemo(
    () =>
      rules
        .filter(
          (rule) => rule.notification_type === "PENALTY_NOTICE",
        )
        .sort((a, b) => a.days_offset - b.days_offset),
    [rules],
  );

  const enabledCount = rules.filter(
    (rule) => rule.is_enabled,
  ).length;

  const isDuplicate = rules.some(
    (rule) =>
      rule.id !== editingRuleId &&
      rule.notification_type === ruleForm.notification_type &&
      rule.days_offset === ruleForm.days_offset,
  );

  const daysValid =
    Number.isInteger(ruleForm.days_offset) &&
    ruleForm.days_offset >= 1 &&
    ruleForm.days_offset <= 365;

  const canSaveRule =
    ruleForm.name.trim().length > 0 &&
    daysValid &&
    !isDuplicate;

  const isSavingRule =
    createSetting.isPending || updateSetting.isPending;

  /* ------------------------------- Form actions --------------------------- */

  function closeRuleForm() {
    setShowRuleForm(false);
    setEditingRuleId(null);
    setRuleForm(EMPTY_RULE);
    setFormError("");
  }

  function handleAddRule(type: NotificationType) {
    setEditingRuleId(null);

    setRuleForm({
      ...EMPTY_RULE,
      notification_type: type,
    });

    setShowRuleForm(true);
    setFormError("");
    setActionError("");
    setActionMessage("");
  }

  function handleEditRule(rule: NotificationSetting) {
    setEditingRuleId(rule.id);

    setRuleForm({
      name: rule.name,
      notification_type: rule.notification_type,
      days_offset: rule.days_offset,
    });

    setShowRuleForm(true);
    setPendingDeleteId(null);
    setFormError("");
    setActionError("");
    setActionMessage("");
  }

  async function handleSaveRule() {
    if (!canSaveRule || isSavingRule) {
      return;
    }

    setFormError("");
    setActionError("");
    setActionMessage("");

    const payload = {
      name: ruleForm.name.trim(),
      notification_type: ruleForm.notification_type,
      timing_type: getTiming(ruleForm.notification_type),
      days_offset: ruleForm.days_offset,
    };

    try {
      if (editingRuleId !== null) {
        await updateSetting.mutateAsync({
          id: editingRuleId,
          payload,
        });

        setActionMessage("Notification rule updated successfully.");
      } else {
        const nextSortOrder =
          Math.max(0, ...rules.map((rule) => rule.sort_order)) + 1;

        await createSetting.mutateAsync({
          ...payload,
          is_enabled:
            ruleForm.notification_type === "PAYMENT_REMINDER",
          sort_order: nextSortOrder,
        });

        setActionMessage("Notification rule created successfully.");
      }

      closeRuleForm();
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  }

  /* ------------------------------ Toggle rule ----------------------------- */

  async function handleToggleRule(rule: NotificationSetting) {
    setActionError("");
    setActionMessage("");

    try {
      await updateSetting.mutateAsync({
        id: rule.id,
        payload: {
          is_enabled: !rule.is_enabled,
        },
      });

      setActionMessage(
        `Notification rule ${rule.is_enabled ? "disabled" : "enabled"} successfully.`,
      );
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  }

  /* ------------------------------ Delete rule ----------------------------- */

  async function handleConfirmDelete(id: number) {
    setActionError("");
    setActionMessage("");

    try {
      await deleteSetting.mutateAsync(id);

      setPendingDeleteId(null);
      setActionMessage("Notification rule deleted successfully.");
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  }

  /* ------------------------------- Rule list ------------------------------ */

  function renderRules(
    ruleList: NotificationSetting[],
    emptyText: string,
  ) {
    if (ruleList.length === 0) {
      return (
        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          {emptyText}
        </div>
      );
    }

    return (
      <ul className="divide-y rounded-lg border">
        {ruleList.map((rule) => {
          const confirmingDelete = pendingDeleteId === rule.id;

          return (
            <li
              key={rule.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    className={`text-sm font-medium ${
                      rule.is_enabled
                        ? ""
                        : "text-muted-foreground"
                    }`}
                  >
                    {rule.name}
                  </p>

                  <Badge
                    variant={rule.is_enabled ? "default" : "outline"}
                  >
                    {rule.is_enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </div>

                <p className="mt-1 text-xs text-muted-foreground">
                  {formatRuleTiming(rule)}
                </p>
              </div>

              {confirmingDelete ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Delete this rule?
                  </span>

                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={deleteSetting.isPending}
                    onClick={() => handleConfirmDelete(rule.id)}
                  >
                    {deleteSetting.isPending ? (
                      <Loader2 className="mr-2 size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="mr-2 size-3.5" />
                    )}
                    Delete
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={deleteSetting.isPending}
                    onClick={() => setPendingDeleteId(null)}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.is_enabled}
                    aria-label={`${
                      rule.is_enabled ? "Disable" : "Enable"
                    } ${rule.name}`}
                    disabled={updateSetting.isPending}
                    onClick={() => handleToggleRule(rule)}
                    className={`relative mr-2 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                      rule.is_enabled
                        ? "bg-primary"
                        : "bg-muted-foreground/30"
                    }`}
                  >
                    <span
                      className={`inline-block size-4 rounded-full bg-white shadow-sm transition-transform ${
                        rule.is_enabled
                          ? "translate-x-6"
                          : "translate-x-1"
                      }`}
                    />
                  </button>

                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={isSavingRule || deleteSetting.isPending}
                    onClick={() => handleEditRule(rule)}
                    aria-label={`Edit ${rule.name}`}
                  >
                    <Pencil className="size-4" />
                  </Button>

                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={isSavingRule || deleteSetting.isPending}
                    onClick={() => {
                      setPendingDeleteId(rule.id);
                      setActionError("");
                      setActionMessage("");
                    }}
                    aria-label={`Delete ${rule.name}`}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Notification Settings
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Configure automatic payment reminders and penalty notification
            schedules.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="w-full sm:w-auto"
        >
          {isFetching ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 size-4" />
          )}
          Refresh
        </Button>
      </div>

      {/* Summary */}
      {!isLoading && !isError && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">
                Total rules
              </p>

              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {rules.length}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">
                Enabled rules
              </p>

              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {enabledCount}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">
                Disabled rules
              </p>

              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {rules.length - enabledCount}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <Card>
          <CardContent className="flex items-center justify-center gap-3 p-10">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />

            <p className="text-sm text-muted-foreground">
              Loading notification settings...
            </p>
          </CardContent>
        </Card>
      )}

      {/* API error */}
      {isError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-destructive/30 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />

            <div>
              <p className="text-sm font-medium">
                Unable to load notification settings
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                {getErrorMessage(error)}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            Try again
          </Button>
        </div>
      )}

      {/* Action feedback */}
      {actionMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300"
        >
          <Check className="size-4 shrink-0" />
          {actionMessage}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {actionError}
        </div>
      )}

      {/* Add / edit form */}
      {!isLoading && !isError && showRuleForm && (
        <Card>
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  {editingRuleId !== null ? "Edit rule" : "New rule"}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  {getRuleTypeDescription(ruleForm.notification_type)}
                </p>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={closeRuleForm}
                aria-label="Close form"
                disabled={isSavingRule}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="rule-name">Rule name</Label>

                <Input
                  id="rule-name"
                  placeholder="e.g. Fourth payment reminder"
                  value={ruleForm.name}
                  maxLength={255}
                  onChange={(event) =>
                    setRuleForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  disabled={isSavingRule}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notification-type">
                  Notification type
                </Label>

                <select
                  id="notification-type"
                  value={ruleForm.notification_type}
                  onChange={(event) =>
                    setRuleForm((current) => ({
                      ...current,
                      notification_type: event.target.value as NotificationType,
                    }))
                  }
                  className={selectClass}
                  disabled={isSavingRule}
                >
                  <option value="PAYMENT_REMINDER">
                    Payment reminder
                  </option>

                  <option value="PENALTY_NOTICE">
                    Penalty notification
                  </option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="days-offset">
                  Days{" "}
                  {ruleForm.notification_type === "PAYMENT_REMINDER"
                    ? "before"
                    : "after"}{" "}
                  deadline
                </Label>

                <Input
                  id="days-offset"
                  type="number"
                  min={1}
                  max={365}
                  step={1}
                  value={
                    Number.isNaN(ruleForm.days_offset)
                      ? ""
                      : ruleForm.days_offset
                  }
                  onChange={(event) =>
                    setRuleForm((current) => ({
                      ...current,
                      days_offset:
                        event.target.value === ""
                          ? Number.NaN
                          : Number(event.target.value),
                    }))
                  }
                  aria-invalid={!daysValid}
                  disabled={isSavingRule}
                />

                {!daysValid && (
                  <p className="text-xs text-destructive">
                    Enter a whole number between 1 and 365.
                  </p>
                )}
              </div>
            </div>

            {isDuplicate && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />

                <p>
                  A rule of this type already exists for{" "}
                  {formatRuleTiming({
                    days_offset: ruleForm.days_offset,
                    timing_type: getTiming(ruleForm.notification_type),
                  })}
                  . Choose a different number of days.
                </p>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                {formError}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={closeRuleForm}
                disabled={isSavingRule}
              >
                Cancel
              </Button>

              <Button
                onClick={handleSaveRule}
                disabled={!canSaveRule || isSavingRule}
              >
                {isSavingRule ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : editingRuleId !== null ? (
                  <Pencil className="mr-2 size-4" />
                ) : (
                  <Plus className="mr-2 size-4" />
                )}

                {isSavingRule
                  ? "Saving..."
                  : editingRuleId !== null
                    ? "Update rule"
                    : "Create rule"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rules */}
      {!isLoading && !isError && (
        <>

          {/* Payment reminders and penalty notifications */}
          <Card>
            <CardContent className="space-y-8 p-5 sm:p-6">
              <section className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-semibold">
                      Payment Reminders
                    </h2>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Sent before the annual payment deadline.
                    </p>
                  </div>

                  <Button
                    onClick={() => handleAddRule("PAYMENT_REMINDER")}
                    size="sm"
                    variant="outline"
                    disabled={showRuleForm || isSavingRule}
                  >
                    <Plus className="mr-2 size-4" />
                    Add reminder
                  </Button>
                </div>

                {renderRules(
                  paymentRules,
                  "No payment reminders configured.",
                )}
              </section>

              <div className="border-t" />

              <section className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-semibold">
                      Penalty Notifications
                    </h2>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Scheduled after the payment deadline.
                    </p>
                  </div>

                  <Button
                    onClick={() => handleAddRule("PENALTY_NOTICE")}
                    size="sm"
                    variant="outline"
                    disabled={showRuleForm || isSavingRule}
                  >
                    <Plus className="mr-2 size-4" />
                    Add penalty rule
                  </Button>
                </div>

                {renderRules(
                  penaltyRules,
                  "No penalty notifications configured.",
                )}
              </section>
            </CardContent>
          </Card>
        </>
      )}

      {/* Business rules and information */}
      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

        <div className="space-y-2 text-xs leading-5 text-muted-foreground">
          <p>
            <span className="font-medium text-foreground">
              Payment reminders.
            </span>{" "}
            Reminders are sent to active annual traders whose payment status
            is UNPAID. Traders who have been marked PAID through an official
            import must be excluded from subsequent reminders.
          </p>

          <p>
            <span className="font-medium text-foreground">
              Penalty eligibility.
            </span>{" "}
            A penalty schedule does not establish eligibility. Traders must
            be verified against the municipality&apos;s approved penalty
            rules or list before any penalty notice is sent.
          </p>

          <p>
            <span className="font-medium text-foreground">
              Missed schedules.
            </span>{" "}
            Adding or enabling a rule after its scheduled date must not
            trigger an immediate notification. The scheduler should only
            process rules that are due on the current date.
          </p>

          <p>
            <span className="font-medium text-foreground">
              Message content.
            </span>{" "}
            Multilingual SMS messages are maintained centrally in{" "}
            <code className="rounded bg-muted px-1 py-0.5">
              config/trade_sms.php
            </code>
            . Existing campaigns keep their original message snapshots.
          </p>
        </div>
      </div>
    </div>
  );
}
