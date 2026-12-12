"use client";

import { useState } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";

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

const MAX_TIMES = 10;

const SECTIONS: {
  type: NotificationType;
  title: string;
  description: string;
}[] = [
  {
    type: "PAYMENT_REMINDER",
    title: "Payment reminders",
    description: "Sent to unpaid traders before the payment deadline.",
  },
  {
    type: "PENALTY_NOTICE",
    title: "Penalty notifications",
    description: "Sent to verified traders after the payment deadline.",
  },
];

type FormState = {
  id: number | null; // null means a new rule
  type: NotificationType;
  name: string;
  days: string;
  times: string[];
};

function getTiming(type: NotificationType): NotificationTimingType {
  return type === "PAYMENT_REMINDER" ? "BEFORE" : "AFTER";
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function NotificationSettingsPage() {
  const { data, isLoading, isError, error, refetch } = useNotificationSettings({
    per_page: 100,
    sort_by: "sort_order",
    sort_direction: "asc",
  });

  const createSetting = useCreateNotificationSetting();
  const updateSetting = useUpdateNotificationSetting();
  const deleteSetting = useDeleteNotificationSetting();

  const [form, setForm] = useState<FormState | null>(null);
  const [message, setMessage] = useState({ text: "", isError: false });

  const rules: NotificationSetting[] = data?.data ?? [];

  const isBusy =
    createSetting.isPending ||
    updateSetting.isPending ||
    deleteSetting.isPending;

  /* ----------------------------- Validation ------------------------------ */

  function getFormError(current: FormState) {
    const days = Number(current.days);

    if (!current.name.trim()) return "Enter a rule name.";

    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return "Days must be a whole number from 1 to 365.";
    }

    if (current.times.some((time) => !time)) {
      return "Fill in every sending time.";
    }

    if (new Set(current.times).size !== current.times.length) {
      return "Sending times must be different.";
    }

    const duplicate = rules.some(
      (rule) =>
        rule.id !== current.id &&
        rule.notification_type === current.type &&
        rule.days_offset === days,
    );

    return duplicate ? "A rule for this day already exists." : "";
  }

  /* ------------------------------- Actions ------------------------------- */

  function openForm(type: NotificationType, rule?: NotificationSetting) {
    setMessage({ text: "", isError: false });

    setForm({
      id: rule?.id ?? null,
      type,
      name: rule?.name ?? "",
      days: String(rule?.days_offset ?? 1),
      times: rule?.notification_times?.length
        ? [...rule.notification_times]
        : ["08:00"],
    });
  }

  // Runs an API call and shows the success or error message
  async function run(action: () => Promise<unknown>, successText: string) {
    setMessage({ text: "", isError: false });

    try {
      await action();
      setMessage({ text: successText, isError: false });
      return true;
    } catch (err) {
      setMessage({ text: getErrorMessage(err), isError: true });
      return false;
    }
  }

  async function handleSave() {
    if (!form || getFormError(form) || isBusy) return;

    const payload = {
      name: form.name.trim(),
      notification_type: form.type,
      timing_type: getTiming(form.type),
      days_offset: Number(form.days),
      notification_times: [...form.times].sort(),
    };

    const id = form.id;

    const saved = await run(
      () =>
        id !== null
          ? updateSetting.mutateAsync({ id, payload })
          : createSetting.mutateAsync({
              ...payload,
              // New penalty rules start disabled
              is_enabled: form.type === "PAYMENT_REMINDER",
              sort_order:
                Math.max(0, ...rules.map((rule) => rule.sort_order)) + 1,
            }),
      id !== null ? "Rule updated." : "Rule created.",
    );

    if (saved) setForm(null);
  }

  function handleToggle(rule: NotificationSetting) {
    run(
      () =>
        updateSetting.mutateAsync({
          id: rule.id,
          payload: { is_enabled: !rule.is_enabled },
        }),
      rule.is_enabled ? "Rule disabled." : "Rule enabled.",
    );
  }

  async function handleDelete(rule: NotificationSetting) {
    if (!window.confirm(`Delete "${rule.name}"?`)) return;

    const deleted = await run(
      () => deleteSetting.mutateAsync(rule.id),
      "Rule deleted.",
    );

    if (deleted && form?.id === rule.id) setForm(null);
  }

  /* -------------------------------- Form --------------------------------- */

  function renderForm(current: FormState) {
    const formError = getFormError(current);

    const update = (changes: Partial<FormState>) =>
      setForm({ ...current, ...changes });

    return (
      <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
        <h3 className="font-medium">
          {current.id !== null ? "Edit rule" : "New rule"}
        </h3>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="rule-name">Rule name</Label>
            <Input
              id="rule-name"
              value={current.name}
              maxLength={255}
              placeholder="e.g. First reminder"
              onChange={(e) => update({ name: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rule-days">
              Days {getTiming(current.type) === "BEFORE" ? "before" : "after"}{" "}
              deadline
            </Label>
            <Input
              id="rule-days"
              type="number"
              min={1}
              max={365}
              value={current.days}
              onChange={(e) => update({ days: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Sending times (Africa/Addis_Ababa)</Label>

          <div className="flex flex-wrap items-center gap-2">
            {current.times.map((time, index) => (
              <div key={index} className="flex items-center">
                <Input
                  type="time"
                  value={time}
                  aria-label={`Sending time ${index + 1}`}
                  className="w-32"
                  onChange={(e) =>
                    update({
                      times: current.times.map((t, i) =>
                        i === index ? e.target.value : t,
                      ),
                    })
                  }
                />

                {current.times.length > 1 && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove time ${index + 1}`}
                    onClick={() =>
                      update({
                        times: current.times.filter((_, i) => i !== index),
                      })
                    }
                  >
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            ))}

            {current.times.length < MAX_TIMES && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => update({ times: [...current.times, ""] })}
              >
                <Plus className="mr-1 size-4" />
                Add time
              </Button>
            )}
          </div>
        </div>

        {formError && <p className="text-sm text-destructive">{formError}</p>}

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={() => setForm(null)}
          >
            Cancel
          </Button>

          <Button disabled={Boolean(formError) || isBusy} onClick={handleSave}>
            {isBusy && <Loader2 className="mr-2 size-4 animate-spin" />}
            Save rule
          </Button>
        </div>
      </div>
    );
  }

  /* ------------------------------- Render -------------------------------- */

  if (isLoading) {
    return (
      <div className="flex justify-center p-10">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="space-y-3 p-10 text-center">
        <p className="text-sm text-destructive">{getErrorMessage(error)}</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-semibold">Notification Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose when payment reminders and penalty notices are sent.
        </p>
      </div>

      {message.text && (
        <p
          role={message.isError ? "alert" : "status"}
          className={`rounded-lg border p-3 text-sm ${
            message.isError ? "text-destructive" : "text-green-600"
          }`}
        >
          {message.text}
        </p>
      )}

      {SECTIONS.map((section) => {
        const sectionRules = rules
          .filter((rule) => rule.notification_type === section.type)
          .sort((a, b) =>
            section.type === "PAYMENT_REMINDER"
              ? b.days_offset - a.days_offset
              : a.days_offset - b.days_offset,
          );

        return (
          <Card key={section.type}>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{section.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    {section.description}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  disabled={isBusy}
                  onClick={() => openForm(section.type)}
                >
                  <Plus className="mr-1 size-4" />
                  Add
                </Button>
              </div>

              {form?.type === section.type && renderForm(form)}

              {sectionRules.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No rules yet. Select Add to create one.
                </p>
              ) : (
                <ul className="divide-y">
                  {sectionRules.map((rule) => (
                    <li
                      key={rule.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="flex items-center gap-2 text-sm font-medium">
                          {rule.name}
                          {!rule.is_enabled && (
                            <Badge variant="outline">Disabled</Badge>
                          )}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {rule.days_offset}{" "}
                          {rule.days_offset === 1 ? "day" : "days"}{" "}
                          {rule.timing_type === "BEFORE" ? "before" : "after"}{" "}
                          deadline at{" "}
                          {rule.notification_times?.join(", ") || "no time set"}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => handleToggle(rule)}
                        >
                          {rule.is_enabled ? "Disable" : "Enable"}
                        </Button>

                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={isBusy}
                          aria-label={`Edit ${rule.name}`}
                          onClick={() => openForm(section.type, rule)}
                        >
                          <Pencil className="size-4" />
                        </Button>

                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={isBusy}
                          aria-label={`Delete ${rule.name}`}
                          className="text-destructive"
                          onClick={() => handleDelete(rule)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        );
      })}

      <p className="text-xs text-muted-foreground">
        Penalty rules only set the schedule. Verify a trader is eligible before
        sending a penalty notice. SMS text is managed in config/trade_sms.php.
      </p>
    </div>
  );
}