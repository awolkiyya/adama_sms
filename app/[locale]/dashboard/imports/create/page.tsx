"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Upload,
  Users,
  X,
} from "lucide-react";

import { api, initializeCsrf } from "@/lib/api/api-client";
import type { ApiResponse } from "@/lib/api/api-types";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { useImport } from "@/hooks/use-imports";

import type { AnnualPeriod } from "@/types/annual-period";
import type {
  CompleteImportUploadRequest,
  CreateImportUploadRequest,
  ImportBatch,
  ImportMode,
  ImportType,
  ImportUpload,
} from "@/types/import";
import { IMPORT_UPLOAD_CONFIG } from "@/types/import";
import { AnnualPeriodSelect } from "@/components/input/AnnualPeriodSelect";

const POLL_INTERVAL = 2000;
const MAX_POLL_ATTEMPTS = 900;
const FILE_INPUT_ID = "import-file-input";

type T = ReturnType<typeof useTranslations<"imports.create">>;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function formatNumber(value: number, locale: string): string {
  const intlLocale = locale === "am" ? "am-ET" : locale === "or" ? "om-ET" : "en-ET";
  try {
    return new Intl.NumberFormat(intlLocale).format(value);
  } catch {
    return new Intl.NumberFormat("en-ET").format(value);
  }
}

function formatFileSize(bytes: number, locale: string): string {
  const units = [
    { size: 1024 ** 3, label: "GB" },
    { size: 1024 ** 2, label: "MB" },
    { size: 1024, label: "KB" },
  ];
  const unit = units.find((u) => bytes >= u.size);
  return unit
    ? `${(bytes / unit.size).toFixed(2)} ${unit.label}`
    : `${formatNumber(bytes, locale)} bytes`;
}

function getErrorMessage(error: unknown, fallback: string): string {
  const e = error as { response?: { data?: { message?: unknown } }; message?: unknown } | null;
  if (typeof e?.response?.data?.message === "string") return e.response.data.message;
  if (typeof e?.message === "string") return e.message;
  return fallback;
}

function validateFile(file: File, messages: { unsupported: string; empty: string }): string | null {
  const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
  if (!IMPORT_UPLOAD_CONFIG.ALLOWED_EXTENSIONS.includes(ext as ".xlsx" | ".csv")) {
    return messages.unsupported;
  }
  if (file.size <= 0) return messages.empty;
  return null;
}

const isUploadDead = (status: ImportUpload["status"]) =>
  status === "FAILED" || status === "EXPIRED" || status === "CANCELLED";

/* -------------------------------------------------------------------------- */
/* UI building blocks                                                         */
/* -------------------------------------------------------------------------- */

/** Card section with a header bar, body and optional footer. */
function Section({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b px-5 py-4 sm:px-6">
        <h2 className="truncate text-sm font-semibold" title={title}>
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
      {footer && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-muted/30 px-5 py-3 sm:px-6">
          {footer}
        </div>
      )}
    </Card>
  );
}

/** Settings row: label + hint on the left, control on the right (stacked on mobile). */
function SettingRow({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-6">
      <div className="min-w-0">
        <label htmlFor={htmlFor} className="block truncate text-sm font-medium" title={label}>
          {label}
        </label>
        {hint && (
          <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">{hint}</p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

type SegmentOption<V extends string> = { value: V; label: string; icon: ReactNode };

function Segmented<V extends string>({
  value,
  options,
  disabled,
  onChange,
  label,
}: {
  value: V;
  options: SegmentOption<V>[];
  disabled?: boolean;
  onChange: (value: V) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={option.label}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 ${
              active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="shrink-0">{option.icon}</span>
            <span className="truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function Stats({ batch, locale, t }: { batch: ImportBatch; locale: string; t: T }) {
  if (!batch.statistics) return null;
  const s = batch.statistics;
  const items = [
    { label: t("batch.statistics.total"), value: s.total_rows },
    { label: t("batch.statistics.valid"), value: s.valid_rows },
    { label: t("batch.statistics.processed"), value: s.processed_rows },
    { label: t("batch.statistics.failed"), value: s.failed_rows, danger: s.failed_rows > 0 },
  ];

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="min-w-0 bg-background px-4 py-3">
          <dt className="truncate text-xs text-muted-foreground" title={item.label}>
            {item.label}
          </dt>
          <dd
            className={`mt-1 truncate text-lg font-semibold tabular-nums ${item.danger ? "text-destructive" : ""}`}
          >
            {formatNumber(item.value, locale)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function CreateImportPage() {
  const router = useRouter();
  const t = useTranslations("imports.create");
  const locale = useLocale();

  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<AnnualPeriod | null>(null);
  const [importType, setImportType] = useState<ImportType>("MASTER");
  const [importMode, setImportMode] = useState<ImportMode>("FULL");

  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState("");

  const [uploadId, setUploadId] = useState<string | null>(null);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [completedBatch, setCompletedBatch] = useState<ImportBatch | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [uploadCompleted, setUploadCompleted] = useState(false);

  /* Batch */

  const batchQuery = useImport(batchId ?? "");
  const batch = completedBatch ?? batchQuery.data?.data ?? null;

  /* State helpers */

  function resetImportState() {
    setBatchId(null);
    setCompletedBatch(null);
    setUploadId(null);
    setUploadCompleted(false);
    setUploadProgress(0);
    setUploadStatus("");
    setError(null);
  }

  function handlePeriodChange(periodId: string, period: AnnualPeriod) {
    setSelectedPeriodId(periodId);
    setSelectedPeriod(period);
    resetImportState();
  }

  function handleImportTypeChange(type: ImportType) {
    setImportType(type);
    setImportMode(type === "MASTER" ? "FULL" : "INCREMENTAL");
    resetImportState();
  }

  function handleFile(selectedFile?: File) {
    if (!selectedFile) return;

    const validationError = validateFile(selectedFile, {
      unsupported: t("validation.unsupported_format"),
      empty: t("validation.empty_file"),
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    resetImportState();
    setFile(selectedFile);
  }

  function removeFile() {
    setFile(null);
    resetImportState();
    const input = document.getElementById(FILE_INPUT_ID) as HTMLInputElement | null;
    if (input) input.value = "";
  }

  /* Network */

  async function retryRequest<R>(operation: () => Promise<R>): Promise<R> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= IMPORT_UPLOAD_CONFIG.MAX_CHUNK_RETRIES; attempt++) {
      try {
        return await operation();
      } catch (requestError) {
        lastError = requestError;
        if (attempt < IMPORT_UPLOAD_CONFIG.MAX_CHUNK_RETRIES) await sleep(1000 * attempt);
      }
    }
    throw lastError;
  }

  async function uploadFileChunks(currentUploadId: string, selectedFile: File, chunkSize: number) {
    const totalChunks = Math.ceil(selectedFile.size / chunkSize);

    for (let index = 0; index < totalChunks; index++) {
      const start = index * chunkSize;
      const chunk = selectedFile.slice(start, Math.min(start + chunkSize, selectedFile.size));

      const formData = new FormData();
      formData.append("chunk", chunk, `chunk-${index}`);

      await retryRequest(() => api.post(`/imports/uploads/${currentUploadId}/chunks/${index}`, formData));

      setUploadProgress(Math.round(((index + 1) / totalChunks) * 100));
      setUploadStatus(
        t("upload_status.uploading_chunks", {
          current: formatNumber(index + 1, locale),
          total: formatNumber(totalChunks, locale),
        })
      );
    }
  }

  async function getUpload(currentUploadId: string): Promise<ImportUpload> {
    const response = await api.get<ApiResponse<ImportUpload>>(`/imports/uploads/${currentUploadId}`);
    return response.data.data;
  }

  async function waitForAssembly(currentUploadId: string): Promise<ImportUpload> {
    setUploadStatus(t("upload_status.assembling"));

    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
      const upload = await getUpload(currentUploadId);
      if (upload.status === "COMPLETED") return upload;
      if (isUploadDead(upload.status)) {
        throw new Error(upload.error_message || t("errors.assembly_failed", { status: upload.status }));
      }
      await sleep(POLL_INTERVAL);
    }

    throw new Error(t("errors.assembly_timeout"));
  }

  async function waitForImportCompletion(currentBatchId: string): Promise<ImportBatch> {
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
      const response = await api.get<ApiResponse<ImportBatch>>(`/imports/${currentBatchId}`);
      const current = response.data.data;

      setCompletedBatch(current);

      switch (current.status) {
        case "VALIDATING":
          setUploadStatus(t("upload_status.validating"));
          break;
        case "PROCESSING":
          setUploadStatus(t("upload_status.processing"));
          break;
        case "COMPLETED":
          setUploadStatus(t("upload_status.completed"));
          return current;
        case "FAILED":
        case "CANCELLED":
          throw new Error(current.error_message || t("errors.processing_failed", { status: current.status }));
      }

      await sleep(POLL_INTERVAL);
    }

    throw new Error(t("errors.processing_timeout"));
  }

  async function handleUpload() {
    if (!file || !selectedPeriodId || isUploading || uploadCompleted) return;

    setError(null);
    setIsUploading(true);

    try {
      await initializeCsrf();

      const chunkSize = IMPORT_UPLOAD_CONFIG.CHUNK_SIZE;
      let currentUploadId = uploadId;

      if (!currentUploadId) {
        setUploadStatus(t("upload_status.initializing"));

        const payload: CreateImportUploadRequest = {
          annual_period_id: selectedPeriodId,
          import_type: importType,
          import_mode: importMode,
          original_name: file.name,
          file_size: file.size,
          mime_type: file.type || undefined,
          chunk_size: chunkSize,
        };

        const response = await api.post<ApiResponse<ImportUpload>>("/imports/uploads", payload);
        currentUploadId = response.data.data.id;
        setUploadId(currentUploadId);
      }

      let currentUpload = await getUpload(currentUploadId);

      if (isUploadDead(currentUpload.status)) {
        throw new Error(
          currentUpload.error_message ||
            t("errors.upload_session_unavailable", { status: currentUpload.status })
        );
      }

      if (currentUpload.status === "UPLOADING") {
        await uploadFileChunks(currentUploadId, file, chunkSize);
        setUploadStatus(t("upload_status.completing"));

        const completePayload: CompleteImportUploadRequest = {};
        await api.post<ApiResponse<ImportUpload>>(`/imports/uploads/${currentUploadId}/complete`, completePayload);

        currentUpload = await getUpload(currentUploadId);
      }

      const completedUpload =
        currentUpload.status === "COMPLETED" ? currentUpload : await waitForAssembly(currentUploadId);

      setUploadProgress(100);

      const currentBatchId = completedUpload.import_batch_id;
      if (!currentBatchId) throw new Error(t("errors.missing_batch_id"));

      setBatchId(currentBatchId);
      setUploadStatus(t("upload_status.starting_processing"));

      const finishedBatch = await waitForImportCompletion(currentBatchId);

      setCompletedBatch(finishedBatch);
      setUploadCompleted(true);
      setUploadStatus(t("upload_status.completed"));
    } catch (uploadError) {
      setError(getErrorMessage(uploadError, t("errors.unexpected")));
      setUploadStatus(t("upload_status.failed"));
    } finally {
      setIsUploading(false);
    }
  }

  /* Derived */

  const batchStatus = batch?.status;
  const isBatchCompleted = batchStatus === "COMPLETED";
  const isBatchFailed = batchStatus === "FAILED" || batchStatus === "CANCELLED";
  const isLocked = isUploading || uploadCompleted;
  const canUpload = Boolean(file) && Boolean(selectedPeriodId) && !isLocked;

  const rules =
    importType === "MASTER"
      ? ["rules.master.tin", "rules.master.new_memberships", "rules.master.paid_preserved", "rules.master.missing_unchanged"]
      : ["rules.paid.matching_tin", "rules.paid.mark_paid", "rules.paid.unmatched", "rules.paid.missing_unchanged"];

  /* Main */

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 [overflow-wrap:anywhere]">
      {/* Header */}
      <header className="flex items-start gap-3">
        <Link
          href="/dashboard/imports"
          aria-label={t("back_to_imports")}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border bg-background transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">{t("title")}</h1>
          <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{t("description")}</p>
        </div>
      </header>

      {/* 1. Settings */}
      <Section title={t("configuration.title")}>
        <div className="divide-y">
          <SettingRow
            label={t("configuration.annual_period")}
            hint={
              selectedPeriod &&
              `${t("configuration.payment_deadline")}: ${selectedPeriod.end_date ?? t("configuration.not_set")}`
            }
          >
            <div className="[&>div]:w-full">
              <AnnualPeriodSelect
                value={selectedPeriodId}
                onChange={handlePeriodChange}
                disabled={isLocked}
              />
            </div>
          </SettingRow>

          <SettingRow
            label={t("configuration.import_type")}
            hint={t(importType === "MASTER" ? "types.master.description" : "types.paid.description")}
          >
            <Segmented
              label={t("configuration.import_type")}
              value={importType}
              disabled={isLocked}
              onChange={handleImportTypeChange}
              options={[
                { value: "MASTER", label: t("types.master.title"), icon: <Users className="h-4 w-4" /> },
                { value: "PAID", label: t("types.paid.title"), icon: <CreditCard className="h-4 w-4" /> },
              ]}
            />
          </SettingRow>

          <SettingRow
            label={t("configuration.import_mode")}
            hint={t(importMode === "FULL" ? "mode_descriptions.full" : "mode_descriptions.incremental")}
          >
            <Segmented
              label={t("configuration.import_mode")}
              value={importMode}
              disabled={isLocked}
              onChange={(mode) => {
                setImportMode(mode);
                resetImportState();
              }}
              options={[
                { value: "INCREMENTAL", label: t("modes.incremental"), icon: <RefreshCw className="h-4 w-4" /> },
                { value: "FULL", label: t("modes.full"), icon: <ShieldCheck className="h-4 w-4" /> },
              ]}
            />
          </SettingRow>

          <div className="pt-4">
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{t("rules.title")}</span>
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="mt-3 list-disc space-y-1 rounded-md bg-muted/50 py-3 pl-8 pr-4 text-xs leading-5 text-muted-foreground">
                {rules.map((key) => (
                  <li key={key}>{t(key as Parameters<typeof t>[0])}</li>
                ))}
              </ul>
            </details>
          </div>
        </div>
      </Section>

      {/* 2. File */}
      <Section
        title={t("upload.title")}
        footer={
          !uploadCompleted && (
            <>
              {file && (
                <Button type="button" variant="ghost" disabled={isUploading} onClick={removeFile}>
                  {t("actions.cancel")}
                </Button>
              )}
              <Button type="button" onClick={handleUpload} disabled={!canUpload} className="max-w-full">
                {isUploading && <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin" />}
                <span className="truncate">
                  {isUploading ? t("actions.processing") : t("actions.upload_and_import")}
                </span>
              </Button>
            </>
          )
        }
      >
        <div className="space-y-4">
          {!file ? (
            <label
              htmlFor={FILE_INPUT_ID}
              onDragOver={(e) => {
                e.preventDefault();
                if (!isLocked) setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (!isLocked) handleFile(e.dataTransfer.files[0]);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors focus-within:ring-2 focus-within:ring-ring ${
                isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50 hover:bg-muted/30"
              } ${!selectedPeriodId ? "pointer-events-none opacity-60" : ""}`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
                <Upload className="h-5 w-5 text-muted-foreground" />
              </span>
              <span className="max-w-sm">
                <span className="block text-sm font-medium">{t("upload.drop_title")}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{t("upload.supported_formats")}</span>
              </span>
              <input
                id={FILE_INPUT_ID}
                type="file"
                accept=".xlsx,.csv"
                className="sr-only"
                disabled={!selectedPeriodId || isLocked}
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>
          ) : (
            <div className="rounded-lg border">
              <div className="flex items-center gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
                  <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatFileSize(file.size, locale)}</p>
                </div>
                {!isLocked && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0"
                    onClick={removeFile}
                    aria-label={t("upload.remove_file")}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
                {uploadCompleted && <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />}
              </div>

              {(isUploading || uploadCompleted) && (
                <div className="space-y-2 border-t px-4 py-3">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="min-w-0 flex-1 truncate text-muted-foreground" title={uploadStatus}>
                      {uploadStatus}
                    </span>
                    <span className="shrink-0 font-medium tabular-nums">
                      {formatNumber(uploadProgress, locale)}%
                    </span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={uploadProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${uploadProgress}%` }} />
                  </div>
                  {isUploading && (
                    <p className="truncate text-xs text-muted-foreground">{t("upload.keep_page_open")}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-3 break-words text-sm text-destructive">{error}</p>
                {uploadId && (
                  <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground" title={uploadId}>
                    {t("upload.session_id")}: {uploadId}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </Section>

      {/* Processing */}
      {batchId && batch && !isBatchCompleted && !isBatchFailed && (
        <Section
          title={
            batchStatus === "PROCESSING"
              ? t("batch.processing_title")
              : batchStatus === "VALIDATING"
                ? t("batch.validating_title")
                : t("batch.preparing_title")
          }
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
              <span className="truncate" title={batchId}>
                {t("batch.batch_id")}: {batchId}
              </span>
            </div>
            <Stats batch={batch} locale={locale} t={t} />
          </div>
        </Section>
      )}

      {/* Completed */}
      {isBatchCompleted && batch && (
        <Section
          title={t("status_messages.completed")}
          footer={
            <Button onClick={() => router.push("/dashboard/imports")} className="max-w-full">
              <span className="truncate">{t("actions.view_imports")}</span>
            </Button>
          }
        >
          <Stats batch={batch} locale={locale} t={t} />
        </Section>
      )}

      {/* Failed */}
      {isBatchFailed && batch && (
        <Section
          title={t("batch.failed_title", {
            status: t(`statuses.${batch.status}` as "statuses.FAILED" | "statuses.CANCELLED"),
          })}
          footer={
            <Button variant="outline" onClick={() => router.push("/dashboard/imports")} className="max-w-full">
              <span className="truncate">{t("actions.view_imports")}</span>
            </Button>
          }
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-3 break-words text-sm text-muted-foreground">
                {batch.error_message || t("batch.failed_description")}
              </p>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {t("batch.batch_number")}: {batch.batch_number}
              </p>
            </div>
          </div>
        </Section>
      )}
    </main>
  );
}