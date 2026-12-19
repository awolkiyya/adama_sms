
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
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
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";

import { api, initializeCsrf } from "@/lib/api/api-client";
import type { ApiResponse } from "@/lib/api/api-types";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { useImport } from "@/hooks/use-imports";
import { importService } from "@/services/import-service";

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

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const FILE_INPUT_ID = "import-file-input";
const UPLOAD_SESSION_KEY = "adama-import-upload-session";

const POLL_INITIAL_INTERVAL = 2_000;
const POLL_MAX_INTERVAL = 10_000;
const POLL_MAX_ATTEMPTS = 2_400;
const POLL_MAX_CONSECUTIVE_ERRORS = 8;

type T = ReturnType<typeof useTranslations<"imports.create">>;

type StoredUploadSession = {
  uploadId: string;
  fileName: string;
  fileSize: number;
  annualPeriodId: string;
  importType: ImportType;
  importMode: ImportMode;
};

class TerminalImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TerminalImportError";
  }
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function normalizeFileName(fileName: string): string {
  return fileName.trim();
}

function formatNumber(value: number, locale: string): string {
  const intlLocale =
    locale === "am"
      ? "am-ET"
      : locale === "or"
        ? "om-ET"
        : "en-ET";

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

  const unit = units.find((item) => bytes >= item.size);

  return unit
    ? `${(bytes / unit.size).toFixed(2)} ${unit.label}`
    : `${formatNumber(bytes, locale)} bytes`;
}

function getErrorMessage(error: unknown, fallback: string): string {
  const value = error as {
    response?: {
      data?: {
        message?: unknown;
      };
    };
    message?: unknown;
  } | null;

  if (typeof value?.response?.data?.message === "string") {
    return value.response.data.message;
  }

  if (typeof value?.message === "string") {
    return value.message;
  }

  return fallback;
}

function getHttpStatus(error: unknown): number | undefined {
  const value = error as {
    response?: {
      status?: unknown;
    };
  } | null;

  return typeof value?.response?.status === "number"
    ? value.response.status
    : undefined;
}

function isRetryableError(error: unknown): boolean {
  if (error instanceof TerminalImportError) {
    return false;
  }

  const status = getHttpStatus(error);

  if (status === undefined) {
    return true;
  }

  return (
    status === 408 ||
    status === 425 ||
    status === 429 ||
    status >= 500
  );
}

function getRetryAfterMs(error: unknown): number | null {
  const value = error as {
    response?: {
      headers?: {
        [key: string]: unknown;
        get?: (name: string) => unknown;
      };
    };
  } | null;

  const headers = value?.response?.headers;

  if (!headers) {
    return null;
  }

  const raw =
    headers.get?.("retry-after") ??
    headers["retry-after"] ??
    headers["Retry-After"];

  if (typeof raw !== "string" && typeof raw !== "number") {
    return null;
  }

  const seconds = Number(raw);

  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, 60_000);
  }

  const date = Date.parse(String(raw));

  if (Number.isNaN(date)) {
    return null;
  }

  return Math.min(Math.max(date - Date.now(), 0), 60_000);
}

function validateFile(
  file: File,
  messages: {
    unsupported: string;
    empty: string;
    tooLarge: string;
  },
): string | null {
  const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;

  if (
    !IMPORT_UPLOAD_CONFIG.ALLOWED_EXTENSIONS.includes(
      extension as ".xlsx" | ".csv",
    )
  ) {
    return messages.unsupported;
  }

  if (file.size <= 0) {
    return messages.empty;
  }

  if (file.size > IMPORT_UPLOAD_CONFIG.MAX_FILE_SIZE) {
    return messages.tooLarge;
  }

  return null;
}

const isUploadDead = (status: ImportUpload["status"]) =>
  status === "FAILED" ||
  status === "EXPIRED" ||
  status === "CANCELLED";

function isValidImportType(value: unknown): value is ImportType {
  return (
    value === "MASTER" ||
    value === "PAID" ||
    value === "UNPAID"
  );
}

function isValidImportMode(value: unknown): value is ImportMode {
  return value === "FULL" || value === "INCREMENTAL";
}

function clearStoredSession(): void {
  try {
    sessionStorage.removeItem(UPLOAD_SESSION_KEY);
  } catch {
    // Ignore unavailable browser storage.
  }
}

function readStoredSession(): StoredUploadSession | null {
  try {
    const raw = sessionStorage.getItem(UPLOAD_SESSION_KEY);

    if (!raw) {
      return null;
    }

    const value = JSON.parse(raw) as Partial<StoredUploadSession>;

    if (
      typeof value.uploadId !== "string" ||
      !value.uploadId.trim() ||
      typeof value.fileName !== "string" ||
      typeof value.fileSize !== "number" ||
      !Number.isSafeInteger(value.fileSize) ||
      value.fileSize <= 0 ||
      typeof value.annualPeriodId !== "string" ||
      !value.annualPeriodId.trim() ||
      !isValidImportType(value.importType) ||
      !isValidImportMode(value.importMode)
    ) {
      clearStoredSession();
      return null;
    }

    const fileName = normalizeFileName(value.fileName);

    if (!fileName) {
      clearStoredSession();
      return null;
    }

    return {
      uploadId: value.uploadId,
      fileName,
      fileSize: value.fileSize,
      annualPeriodId: value.annualPeriodId,
      importType: value.importType,
      importMode: value.importMode,
    };
  } catch {
    clearStoredSession();
    return null;
  }
}

function saveStoredSession(session: StoredUploadSession): void {
  try {
    sessionStorage.setItem(
      UPLOAD_SESSION_KEY,
      JSON.stringify({
        ...session,
        fileName: normalizeFileName(session.fileName),
      }),
    );
  } catch {
    // Browser storage may be unavailable. The current upload can continue.
  }
}

/* -------------------------------------------------------------------------- */
/* UI building blocks                                                         */
/* -------------------------------------------------------------------------- */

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
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
            {description}
          </p>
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
        <label
          htmlFor={htmlFor}
          className="block truncate text-sm font-medium"
          title={label}
        >
          {label}
        </label>

        {hint && (
          <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
            {hint}
          </p>
        )}
      </div>

      <div className="min-w-0">{children}</div>
    </div>
  );
}

type SegmentOption<V extends string> = {
  value: V;
  label: string;
  icon: ReactNode;
};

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
    <div
      role="radiogroup"
      aria-label={label}
      className={`grid gap-1 rounded-lg bg-muted p-1 ${
        options.length === 3 ? "grid-cols-3" : "grid-cols-2"
      }`}
    >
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
              active
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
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

function Stats({
  batch,
  locale,
  t,
}: {
  batch: ImportBatch;
  locale: string;
  t: T;
}) {
  if (!batch.statistics) {
    return null;
  }

  const statistics = batch.statistics;

  const items = [
    {
      label: t("batch.statistics.total"),
      value: statistics.total_rows,
    },
    {
      label: t("batch.statistics.valid"),
      value: statistics.valid_rows,
    },
    {
      label: t("batch.statistics.processed"),
      value: statistics.processed_rows,
    },
    {
      label: t("batch.statistics.failed"),
      value: statistics.failed_rows,
      danger: statistics.failed_rows > 0,
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="min-w-0 bg-background px-4 py-3"
        >
          <dt
            className="truncate text-xs text-muted-foreground"
            title={item.label}
          >
            {item.label}
          </dt>

          <dd
            className={`mt-1 truncate text-lg font-semibold tabular-nums ${
              item.danger ? "text-destructive" : ""
            }`}
          >
            {formatNumber(item.value ?? 0, locale)}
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

  const restoreStartedRef = useRef(false);

  const [selectedPeriodId, setSelectedPeriodId] =
    useState<string | null>(null);

  const [selectedPeriod, setSelectedPeriod] =
    useState<AnnualPeriod | null>(null);

  const [importType, setImportType] =
    useState<ImportType>("MASTER");

  const [importMode, setImportMode] =
    useState<ImportMode>("FULL");

  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);

  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedBytes, setUploadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [uploadedChunks, setUploadedChunks] = useState(0);
  const [totalChunks, setTotalChunks] = useState(0);

  const [uploadStatus, setUploadStatus] = useState("");

  const [uploadId, setUploadId] = useState<string | null>(null);
  const [serverUploadStatus, setServerUploadStatus] =
    useState<ImportUpload["status"] | null>(null);
  const [serverUpload, setServerUpload] =
    useState<ImportUpload | null>(null);

  const [batchId, setBatchId] = useState<string | null>(null);

  const [completedBatch, setCompletedBatch] =
    useState<ImportBatch | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [uploadCompleted, setUploadCompleted] = useState(false);
  const [sessionRestored, setSessionRestored] = useState(false);

  const batchQuery = useImport(batchId ?? "");

  const batch = completedBatch ?? batchQuery.data?.data ?? null;

  /* ------------------------------------------------------------------------ */
  /* State helpers                                                            */
  /* ------------------------------------------------------------------------ */

  const resetImportState = useCallback(() => {
    setBatchId(null);
    setCompletedBatch(null);
    setUploadId(null);
    setServerUploadStatus(null);
    setServerUpload(null);
    setUploadCompleted(false);
    setUploadProgress(0);
    setUploadedBytes(0);
    setTotalBytes(0);
    setUploadedChunks(0);
    setTotalChunks(0);
    setUploadStatus("");
    setError(null);

    clearStoredSession();
  }, []);

  function clearSelectedFile() {
    setFile(null);
    setIsDragging(false);

    const input = document.getElementById(
      FILE_INPUT_ID,
    ) as HTMLInputElement | null;

    if (input) {
      input.value = "";
    }
  }

  function updateUploadFromServer(upload: ImportUpload) {
    setServerUpload(upload);
    setServerUploadStatus(upload.status);

    setUploadProgress(
      Math.max(0, Math.min(100, upload.upload_progress ?? 0)),
    );

    setUploadedChunks(upload.uploaded_chunks ?? 0);
    setTotalChunks(upload.total_chunks ?? 0);

    setTotalBytes(upload.file_size ?? 0);

    if (upload.status === "COMPLETED") {
      setUploadedBytes(upload.file_size ?? 0);
    } else if (
      upload.total_chunks &&
      upload.uploaded_chunks !== undefined &&
      upload.chunk_size
    ) {
      /*
       * The backend reports the number of uploaded chunks, not their
       * individual indexes. This byte estimate assumes the backend's
       * uploaded_chunks count represents a contiguous prefix of chunks.
       * The server's upload_progress remains authoritative.
       */
      setUploadedBytes(
        Math.min(
          upload.uploaded_chunks! * upload.chunk_size,
          upload.file_size,
        ),
      );
    }
  }

  function handlePeriodChange(
    periodId: string,
    period: AnnualPeriod,
  ) {
    if (uploadId || isUploading || isDiscarding) {
      return;
    }

    setSelectedPeriodId(periodId);
    setSelectedPeriod(period);
    clearSelectedFile();
    resetImportState();
  }

  function handleImportTypeChange(type: ImportType) {
    if (uploadId || isUploading || isDiscarding) {
      return;
    }

    setImportType(type);
    setImportMode(type === "MASTER" ? "FULL" : "INCREMENTAL");

    clearSelectedFile();
    resetImportState();
  }

  function handleImportModeChange(mode: ImportMode) {
    if (uploadId || isUploading || isDiscarding) {
      return;
    }

    setImportMode(mode);
    clearSelectedFile();
    resetImportState();
  }

  function handleFile(selectedFile?: File) {
    if (
      !selectedFile ||
      isUploading ||
      isDiscarding ||
      uploadCompleted ||
      !selectedPeriodId
    ) {
      return;
    }

    const validationError = validateFile(selectedFile, {
      unsupported: t("validation.unsupported_format"),
      empty: t("validation.empty_file"),
      tooLarge: t("validation.file_too_large", {
        max: "1 GB",
      }),
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    if (uploadId) {
      const stored = readStoredSession();

      const expectedName =
        serverUpload?.original_name ?? stored?.fileName;
      const expectedSize =
        serverUpload?.file_size ?? stored?.fileSize;

      if (
        (expectedName &&
          normalizeFileName(selectedFile.name) !==
            normalizeFileName(expectedName)) ||
        (expectedSize !== undefined &&
          selectedFile.size !== expectedSize)
      ) {
        setError(t("errors.resume_file_mismatch"));
        return;
      }

      setFile(selectedFile);
      setError(null);
      return;
    }

    resetImportState();
    setFile(selectedFile);
  }

  /**
   * Removing the selected browser File does not cancel the backend session.
   * The user can select the original file again to resume the upload.
   */
  function removeFile() {
    if (isUploading || isDiscarding || uploadCompleted) {
      return;
    }

    clearSelectedFile();
    setError(null);

    if (!uploadId) {
      resetImportState();
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Network helpers                                                          */
  /* ------------------------------------------------------------------------ */

  async function retryRequest<R>(
    operation: () => Promise<R>,
  ): Promise<R> {
    let lastError: unknown;

    for (
      let attempt = 1;
      attempt <= IMPORT_UPLOAD_CONFIG.MAX_CHUNK_RETRIES;
      attempt++
    ) {
      try {
        return await operation();
      } catch (requestError) {
        lastError = requestError;

        if (
          !isRetryableError(requestError) ||
          attempt === IMPORT_UPLOAD_CONFIG.MAX_CHUNK_RETRIES
        ) {
          throw requestError;
        }

        const retryAfter = getRetryAfterMs(requestError);

        const delay =
          retryAfter ??
          Math.min(1000 * 2 ** (attempt - 1), 10_000);

        await sleep(delay);
      }
    }

    throw lastError;
  }

  async function getUpload(
    currentUploadId: string,
  ): Promise<ImportUpload> {
    const response = await retryRequest(() =>
      api.get<ApiResponse<ImportUpload>>(
        `/imports/uploads/${encodeURIComponent(currentUploadId)}`,
      ),
    );

    if (!response.data?.data) {
      throw new Error(t("errors.unexpected"));
    }

    return response.data.data;
  }

  async function uploadFileChunks(
    currentUploadId: string,
    selectedFile: File,
    chunkSize: number,
    alreadyUploadedChunks: number | null = 0,
  ) {
    if (
      !Number.isSafeInteger(chunkSize) ||
      chunkSize <= 0 ||
      chunkSize > IMPORT_UPLOAD_CONFIG.MAX_CHUNK_SIZE
    ) {
      throw new Error(t("errors.invalid_chunk_size"));
    }

    const calculatedTotalChunks = Math.ceil(
      selectedFile.size / chunkSize,
    );

    if (
      !Number.isSafeInteger(calculatedTotalChunks) ||
      calculatedTotalChunks <= 0
    ) {
      throw new Error(t("errors.invalid_chunk_size"));
    }

    const startChunk = alreadyUploadedChunks ?? 0;

    if (
      !Number.isSafeInteger(startChunk) ||
      startChunk < 0 ||
      startChunk > calculatedTotalChunks
    ) {
      throw new Error(t("errors.invalid_chunk_size"));
    }

    setTotalBytes(selectedFile.size);
    setTotalChunks(calculatedTotalChunks);
    setUploadedChunks(startChunk);

    setUploadedBytes(
      Math.min(startChunk * chunkSize, selectedFile.size),
    );

    setUploadProgress(
      Math.round(
        (Math.min(startChunk, calculatedTotalChunks) /
          calculatedTotalChunks) *
          100,
      ),
    );

    for (
      let index = startChunk;
      index < calculatedTotalChunks;
      index++
    ) {
      const start = index * chunkSize;
      const end = Math.min(start + chunkSize, selectedFile.size);
      const chunk = selectedFile.slice(start, end);

      const formData = new FormData();

      formData.append("chunk", chunk, `chunk-${index}`);

      await retryRequest(() =>
        api.post(
          `/imports/uploads/${encodeURIComponent(currentUploadId)}/chunks/${index}`,
          formData,
        ),
      );

      const currentBytes = end;
      const currentChunks = index + 1;

      setUploadedBytes(currentBytes);
      setUploadedChunks(currentChunks);

      setUploadProgress(
        Math.round((currentBytes / selectedFile.size) * 100),
      );

      setUploadStatus(
        t("upload_status.uploading_chunks", {
          current: formatNumber(currentChunks, locale),
          total: formatNumber(calculatedTotalChunks, locale),
        }),
      );
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Assembly polling                                                         */
  /* ------------------------------------------------------------------------ */

  async function waitForAssembly(
    currentUploadId: string,
  ): Promise<ImportUpload> {
    setUploadStatus(t("upload_status.assembling"));

    let delay = POLL_INITIAL_INTERVAL;
    let consecutiveErrors = 0;

    for (
      let attempt = 0;
      attempt < POLL_MAX_ATTEMPTS;
      attempt++
    ) {
      try {
        const upload = await getUpload(currentUploadId);

        updateUploadFromServer(upload);
        consecutiveErrors = 0;

        if (upload.status === "COMPLETED") {
          return upload;
        }

        if (isUploadDead(upload.status)) {
          throw new TerminalImportError(
            upload.error_message ||
              t("errors.assembly_failed", {
                status: upload.status,
              }),
          );
        }

        if (upload.status === "UPLOADING") {
          throw new TerminalImportError(
            t("errors.upload_session_unavailable", {
              status: upload.status,
            }),
          );
        }

        await sleep(delay);

        delay = Math.min(
          Math.round(delay * 1.2),
          POLL_MAX_INTERVAL,
        );
      } catch (pollError) {
        if (pollError instanceof TerminalImportError) {
          throw pollError;
        }

        const status = getHttpStatus(pollError);

        if (
          status !== undefined &&
          !isRetryableError(pollError)
        ) {
          throw pollError;
        }

        consecutiveErrors++;

        if (
          consecutiveErrors >= POLL_MAX_CONSECUTIVE_ERRORS
        ) {
          throw pollError;
        }

        await sleep(delay);
        delay = Math.min(delay * 2, POLL_MAX_INTERVAL);
      }
    }

    throw new Error(t("errors.assembly_timeout"));
  }

  /* ------------------------------------------------------------------------ */
  /* Import processing polling                                                */
  /* ------------------------------------------------------------------------ */

  async function waitForImportCompletion(
    currentBatchId: string,
  ): Promise<ImportBatch> {
    let delay = POLL_INITIAL_INTERVAL;
    let consecutiveErrors = 0;

    for (
      let attempt = 0;
      attempt < POLL_MAX_ATTEMPTS;
      attempt++
    ) {
      try {
        const response = await retryRequest(() =>
          api.get<ApiResponse<ImportBatch>>(
            `/imports/${encodeURIComponent(currentBatchId)}`,
          ),
        );

        const current = response.data.data;

        if (!current) {
          throw new Error(t("errors.unexpected"));
        }

        setCompletedBatch(current);
        consecutiveErrors = 0;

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
            throw new TerminalImportError(
              current.error_message ||
                t("errors.processing_failed", {
                  status: current.status,
                }),
            );
        }

        await sleep(delay);

        delay = Math.min(
          Math.round(delay * 1.2),
          POLL_MAX_INTERVAL,
        );
      } catch (pollError) {
        if (pollError instanceof TerminalImportError) {
          throw pollError;
        }

        const status = getHttpStatus(pollError);

        if (
          status !== undefined &&
          !isRetryableError(pollError)
        ) {
          throw pollError;
        }

        consecutiveErrors++;

        if (
          consecutiveErrors >= POLL_MAX_CONSECUTIVE_ERRORS
        ) {
          throw pollError;
        }

        await sleep(delay);
        delay = Math.min(delay * 2, POLL_MAX_INTERVAL);
      }
    }

    throw new Error(t("errors.processing_timeout"));
  }

  /* ------------------------------------------------------------------------ */
  /* Shared assembly and batch workflow                                       */
  /* ------------------------------------------------------------------------ */

  async function continueFromUpload(
    currentUpload: ImportUpload,
  ): Promise<ImportBatch> {
    let completedUpload = currentUpload;

    if (completedUpload.status === "ASSEMBLING") {
      completedUpload = await waitForAssembly(
        completedUpload.id,
      );
    }

    if (completedUpload.status !== "COMPLETED") {
      throw new TerminalImportError(
        completedUpload.error_message ||
          t("errors.upload_session_unavailable", {
            status: completedUpload.status,
          }),
      );
    }

    updateUploadFromServer(completedUpload);
    setUploadProgress(100);

    const currentBatchId = completedUpload.import_batch_id;

    if (!currentBatchId) {
      throw new Error(t("errors.missing_batch_id"));
    }

    setBatchId(currentBatchId);
    setUploadStatus(t("upload_status.starting_processing"));

    const finishedBatch =
      await waitForImportCompletion(currentBatchId);

    setCompletedBatch(finishedBatch);

    if (finishedBatch.status === "COMPLETED") {
      setUploadCompleted(true);
      setUploadStatus(t("upload_status.completed"));
      clearStoredSession();
    }

    return finishedBatch;
  }

  /* ------------------------------------------------------------------------ */
  /* Restore upload session                                                   */
  /* ------------------------------------------------------------------------ */

  async function restoreUploadSession(
    stored: StoredUploadSession,
  ) {
    setUploadId(stored.uploadId);
    setSelectedPeriodId(stored.annualPeriodId);
    setImportType(stored.importType);
    setImportMode(stored.importMode);

    setUploadStatus(t("upload_status.session_restored"));

    try {
      const currentUpload = await getUpload(stored.uploadId);

      updateUploadFromServer(currentUpload);

      if (isUploadDead(currentUpload.status)) {
        setUploadStatus(
          t("upload_status.failed"),
        );

        setError(
          currentUpload.error_message ||
            t("errors.upload_session_unavailable", {
              status: currentUpload.status,
            }),
        );

        return;
      }

      if (currentUpload.status === "UPLOADING") {
        setUploadStatus(
          t("upload_status.session_restored"),
        );

        return;
      }

      /*
       * ASSEMBLING means every required chunk has already been uploaded.
       * Continue assembly polling automatically; the original browser File
       * is not required for this stage.
       *
       * COMPLETED means assembly has finished. Continue monitoring the
       * associated import batch.
       */
      if (
        currentUpload.status === "ASSEMBLING" ||
        currentUpload.status === "COMPLETED"
      ) {
        setIsUploading(true);

        try {
          await continueFromUpload(currentUpload);
        } finally {
          setIsUploading(false);
        }
      }
    } catch (restoreError) {
      setError(
        getErrorMessage(
          restoreError,
          t("errors.unexpected"),
        ),
      );

      setUploadStatus("");
    }
  }

  useEffect(() => {
    if (restoreStartedRef.current) {
      return;
    }

    restoreStartedRef.current = true;

    const stored = readStoredSession();

    if (!stored) {
      setSessionRestored(true);
      return;
    }

    let cancelled = false;

    const restore = async () => {
      try {
        await restoreUploadSession(stored);
      } finally {
        if (!cancelled) {
          setSessionRestored(true);
        }
      }
    };

    void restore();

    return () => {
      cancelled = true;
    };
  }, [t]);

  /* ------------------------------------------------------------------------ */
  /* Cancellation                                                             */
  /* ------------------------------------------------------------------------ */

  async function handleDiscardSession() {
    if (
      !uploadId ||
      isUploading ||
      isDiscarding ||
      uploadCompleted ||
      serverUploadStatus !== "UPLOADING"
    ) {
      return;
    }

    const currentUploadId = uploadId;

    setError(null);
    setIsDiscarding(true);
    setUploadStatus(t("upload_status.cancelling"));

    try {
      await initializeCsrf();

      // Always verify the authoritative backend state before cancellation.
      const currentUpload = await getUpload(currentUploadId);

      updateUploadFromServer(currentUpload);

      if (currentUpload.status !== "UPLOADING") {
        throw new TerminalImportError(
          t("errors.upload_not_cancellable", {
            status: currentUpload.status,
          }),
        );
      }

      const response =
        await importService.cancelUpload(currentUploadId);

      const cancelledUpload = response.data;

      if (
        !cancelledUpload ||
        cancelledUpload.id !== currentUploadId ||
        cancelledUpload.status !== "CANCELLED"
      ) {
        throw new Error(t("errors.cancel_upload_failed"));
      }

      // Only clear the local session after cancellation is confirmed.
      clearStoredSession();
      clearSelectedFile();

      setUploadId(null);
      setServerUpload(null);
      setServerUploadStatus("CANCELLED");
      setBatchId(null);
      setCompletedBatch(null);
      setUploadCompleted(false);
      setUploadProgress(0);
      setUploadedBytes(0);
      setTotalBytes(0);
      setUploadedChunks(0);
      setTotalChunks(0);
      setUploadStatus("");
      setError(null);
    } catch (discardError) {
      setError(
        getErrorMessage(
          discardError,
          t("errors.cancel_upload_failed"),
        ),
      );

      setUploadStatus("");
    } finally {
      setIsDiscarding(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Upload workflow                                                          */
  /* ------------------------------------------------------------------------ */

  async function handleUpload() {
    if (
      (!file && !uploadId) ||
      !selectedPeriodId ||
      isUploading ||
      isDiscarding ||
      uploadCompleted ||
      !sessionRestored
    ) {
      return;
    }

    setError(null);
    setIsUploading(true);

    try {
      await initializeCsrf();

      let currentUploadId = uploadId;

      /*
       * Create a new upload session.
       *
       * Do not automatically retry this POST: if the server creates the
       * session but the response is lost, retrying could create duplicates.
       */
      if (!currentUploadId) {
        if (!file) {
          throw new Error(t("errors.file_required"));
        }

        const normalizedFileName = normalizeFileName(file.name);

        if (!normalizedFileName) {
          throw new Error(t("errors.file_required"));
        }

        setUploadStatus(t("upload_status.initializing"));

        const chunkSize = IMPORT_UPLOAD_CONFIG.CHUNK_SIZE;

        const payload: CreateImportUploadRequest = {
          annual_period_id: selectedPeriodId,
          import_type: importType,
          import_mode: importMode,
          original_name: normalizedFileName,
          file_size: file.size,
          mime_type: file.type || undefined,
          chunk_size: chunkSize,
        };

        const response = await api.post<ApiResponse<ImportUpload>>(
          "/imports/uploads",
          payload,
        );

        currentUploadId = response.data.data.id;

        if (!currentUploadId) {
          throw new Error(t("errors.unexpected"));
        }

        setUploadId(currentUploadId);

        saveStoredSession({
          uploadId: currentUploadId,
          fileName: normalizedFileName,
          fileSize: file.size,
          annualPeriodId: selectedPeriodId,
          importType,
          importMode,
        });
      }

      /*
       * Always retrieve the authoritative upload state from the server.
       */
      let currentUpload = await getUpload(currentUploadId);

      updateUploadFromServer(currentUpload);

      if (isUploadDead(currentUpload.status)) {
        throw new TerminalImportError(
          currentUpload.error_message ||
            t("errors.upload_session_unavailable", {
              status: currentUpload.status,
            }),
        );
      }

      /*
       * Resume chunk upload only if the server still expects chunks.
       */
      if (currentUpload.status === "UPLOADING") {
        if (!file) {
          throw new Error(
            t("errors.reselect_file_to_resume", {
              file: currentUpload.original_name,
            }),
          );
        }

        if (
          normalizeFileName(file.name) !==
            normalizeFileName(currentUpload.original_name) ||
          file.size !== currentUpload.file_size
        ) {
          throw new Error(t("errors.resume_file_mismatch"));
        }

        const serverChunkSize = currentUpload.chunk_size;

        if (
          !Number.isSafeInteger(serverChunkSize) ||
          serverChunkSize <= 0 ||
          serverChunkSize > IMPORT_UPLOAD_CONFIG.MAX_CHUNK_SIZE
        ) {
          throw new Error(t("errors.invalid_chunk_size"));
        }

        const alreadyUploadedChunks =
          currentUpload.uploaded_chunks ?? 0;

        setUploadStatus(t("upload_status.uploading"));

        await uploadFileChunks(
          currentUploadId,
          file,
          serverChunkSize,
          alreadyUploadedChunks,
        );

        setUploadStatus(t("upload_status.completing"));

        const completePayload: CompleteImportUploadRequest = {};

        /*
         * Send the completion transition once. Do not blindly retry this
         * POST after an ambiguous network failure unless the backend
         * explicitly guarantees idempotency for this endpoint.
         */
        await api.post<ApiResponse<ImportUpload>>(
          `/imports/uploads/${encodeURIComponent(currentUploadId)}/complete`,
          completePayload,
        );

        currentUpload = await getUpload(currentUploadId);
        updateUploadFromServer(currentUpload);
      }

      /*
       * Continue assembly and import monitoring.
       * This also handles an upload that was already ASSEMBLING when the
       * user clicked Resume.
       */
      await continueFromUpload(currentUpload);
    } catch (uploadError) {
      setError(
        getErrorMessage(
          uploadError,
          t("errors.unexpected"),
        ),
      );

      setUploadStatus(t("upload_status.failed"));
    } finally {
      setIsUploading(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Derived state                                                            */
  /* ------------------------------------------------------------------------ */

  const batchStatus = batch?.status;

  const isBatchCompleted = batchStatus === "COMPLETED";

  const isBatchFailed =
    batchStatus === "FAILED" ||
    batchStatus === "CANCELLED";

  const isLocked =
    isUploading ||
    isDiscarding ||
    uploadCompleted;

  const canUpload =
    Boolean(file || uploadId) &&
    Boolean(selectedPeriodId) &&
    !isLocked &&
    sessionRestored;

  const canDiscardSession =
    Boolean(uploadId) &&
    serverUploadStatus === "UPLOADING" &&
    !isUploading &&
    !isDiscarding &&
    !uploadCompleted;

  const rules =
    importType === "MASTER"
      ? [
          "rules.master.tin",
          "rules.master.new_memberships",
          "rules.master.paid_preserved",
          "rules.master.missing_unchanged",
        ]
      : importType === "PAID"
        ? [
            "rules.paid.matching_tin",
            "rules.paid.mark_paid",
            "rules.paid.unmatched",
            "rules.paid.missing_unchanged",
          ]
        : [
            "rules.unpaid.matching_tin",
            "rules.unpaid.mark_unpaid",
            "rules.unpaid.unknown_skipped",
            "rules.unpaid.missing_become_paid",
            "rules.unpaid.reconciliation_safety",
          ];

  const showProgress =
    Boolean(uploadId) &&
    (
      isUploading ||
      uploadProgress > 0 ||
      serverUploadStatus === "ASSEMBLING" ||
      serverUploadStatus === "COMPLETED"
    );

  const progressPercentage = Math.max(
    0,
    Math.min(100, uploadProgress),
  );

  /* ------------------------------------------------------------------------ */
  /* Main                                                                     */
  /* ------------------------------------------------------------------------ */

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
          <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
            {t("title")}
          </h1>

          <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>
      </header>

      {/* Configuration */}
      <Section title={t("configuration.title")}>
        <div className="divide-y">
          <SettingRow
            label={t("configuration.annual_period")}
            hint={
              selectedPeriod &&
              `${t("configuration.payment_deadline")}: ${
                selectedPeriod.end_date ??
                t("configuration.not_set")
              }`
            }
          >
            <div className="[&>div]:w-full">
              <AnnualPeriodSelect
                value={selectedPeriodId}
                onChange={handlePeriodChange}
                disabled={isLocked || Boolean(uploadId)}
              />
            </div>
          </SettingRow>

          <SettingRow
            label={t("configuration.import_type")}
            hint={t(
              importType === "MASTER"
                ? "types.master.description"
                : importType === "PAID"
                  ? "types.paid.description"
                  : "types.unpaid.description",
            )}
          >
            <Segmented
              label={t("configuration.import_type")}
              value={importType}
              disabled={isLocked || Boolean(uploadId)}
              onChange={handleImportTypeChange}
              options={[
                {
                  value: "MASTER",
                  label: t("types.master.title"),
                  icon: <Users className="h-4 w-4" />,
                },
                {
                  value: "PAID",
                  label: t("types.paid.title"),
                  icon: <CreditCard className="h-4 w-4" />,
                },
                {
                  value: "UNPAID",
                  label: t("types.unpaid.title"),
                  icon: <RefreshCw className="h-4 w-4" />,
                },
              ]}
            />
          </SettingRow>

          <SettingRow
            label={t("configuration.import_mode")}
            hint={t(
              importMode === "FULL"
                ? "mode_descriptions.full"
                : "mode_descriptions.incremental",
            )}
          >
            <Segmented
              label={t("configuration.import_mode")}
              value={importMode}
              disabled={isLocked || Boolean(uploadId)}
              onChange={handleImportModeChange}
              options={[
                {
                  value: "INCREMENTAL",
                  label: t("modes.incremental"),
                  icon: <RefreshCw className="h-4 w-4" />,
                },
                {
                  value: "FULL",
                  label: t("modes.full"),
                  icon: <ShieldCheck className="h-4 w-4" />,
                },
              ]}
            />
          </SettingRow>

          <div className="pt-4">
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <ShieldCheck className="h-4 w-4 shrink-0" />

                <span className="min-w-0 flex-1 truncate">
                  {t("rules.title")}
                </span>

                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>

              <ul className="mt-3 list-disc space-y-1 rounded-md bg-muted/50 py-3 pl-8 pr-4 text-xs leading-5 text-muted-foreground">
                {rules.map((key) => (
                  <li key={key}>
                    {t(key as Parameters<typeof t>[0])}
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </div>
      </Section>

      {/* File upload */}
      <Section
        title={t("upload.title")}
        footer={
          !uploadCompleted && (
            <>
              {file && !isUploading && !isDiscarding && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isLocked}
                  onClick={removeFile}
                >
                  {t("actions.cancel")}
                </Button>
              )}

              <Button
                type="button"
                onClick={handleUpload}
                disabled={!canUpload}
                className="max-w-full"
              >
                {isUploading && (
                  <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin" />
                )}

                <span className="truncate">
                  {isUploading
                    ? t("actions.processing")
                    : uploadId
                      ? t("actions.resume_import")
                      : t("actions.upload_and_import")}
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
              onDragOver={(event) => {
                event.preventDefault();

                if (!isLocked && selectedPeriodId && sessionRestored) {
                  setIsDragging(true);
                }
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setIsDragging(false);

                if (!isLocked && selectedPeriodId && sessionRestored) {
                  handleFile(event.dataTransfer.files[0]);
                }
              }}
              className={`flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors ${
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-muted-foreground/50 hover:bg-muted/30"
              } ${
                !selectedPeriodId || isLocked || !sessionRestored
                  ? "pointer-events-none opacity-60"
                  : "cursor-pointer"
              }`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
                <Upload className="h-5 w-5 text-muted-foreground" />
              </span>

              <span className="max-w-sm">
                <span className="block text-sm font-medium">
                  {uploadId
                    ? t("upload.session_requires_file")
                    : t("upload.drop_title")}
                </span>

                <span className="mt-1 block text-xs text-muted-foreground">
                  {t("upload.supported_formats")}
                </span>
              </span>

              <input
                id={FILE_INPUT_ID}
                type="file"
                accept=".xlsx,.csv"
                className="sr-only"
                disabled={
                  !selectedPeriodId ||
                  isLocked ||
                  !sessionRestored
                }
                onChange={(event) => {
                  handleFile(event.target.files?.[0]);

                  // Allow selecting the same file again after validation errors.
                  event.currentTarget.value = "";
                }}
              />
            </label>
          ) : (
            <div className="rounded-lg border">
              <div className="flex items-center gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
                  <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
                </span>

                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-sm font-medium"
                    title={file.name}
                  >
                    {file.name}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(file.size, locale)}
                  </p>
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

                {uploadCompleted && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                )}
              </div>

              {showProgress && (
                <div className="space-y-2 border-t px-4 py-3">
                  <div className="flex items-center gap-3 text-xs">
                    <span
                      className="min-w-0 flex-1 truncate text-muted-foreground"
                      title={uploadStatus}
                    >
                      {uploadStatus}
                    </span>

                    <span className="shrink-0 font-medium tabular-nums">
                      {formatNumber(progressPercentage, locale)}%
                    </span>
                  </div>

                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={progressPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{
                        width: `${progressPercentage}%`,
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
                    <span>
                      {formatFileSize(uploadedBytes, locale)}
                      {totalBytes > 0 &&
                        ` / ${formatFileSize(totalBytes, locale)}`}
                    </span>

                    {totalChunks > 0 && (
                      <span>
                        {formatNumber(uploadedChunks, locale)} /{" "}
                        {formatNumber(totalChunks, locale)} chunks
                      </span>
                    )}
                  </div>

                  {isUploading && (
                    <p className="truncate text-xs text-muted-foreground">
                      {t("upload.keep_page_open")}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Progress for a restored session when the browser File is absent */}
          {!file && showProgress && (
            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center gap-2">
                {serverUploadStatus === "COMPLETED" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                ) : (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                )}

                <p className="min-w-0 flex-1 truncate text-sm font-medium">
                  {uploadStatus}
                </p>

                <span className="shrink-0 text-sm font-semibold tabular-nums">
                  {formatNumber(progressPercentage, locale)}%
                </span>
              </div>

              <div
                className="h-1.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={progressPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{
                    width: `${progressPercentage}%`,
                  }}
                />
              </div>

              <div className="flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
                <span>
                  {formatFileSize(uploadedBytes, locale)}
                  {totalBytes > 0 &&
                    ` / ${formatFileSize(totalBytes, locale)}`}
                </span>

                {totalChunks > 0 && (
                  <span>
                    {formatNumber(uploadedChunks, locale)} /{" "}
                    {formatNumber(totalChunks, locale)} chunks
                  </span>
                )}
              </div>

              {serverUploadStatus === "UPLOADING" && (
                <p className="text-xs text-muted-foreground">
                  {t("upload.session_requires_file")}
                </p>
              )}

              {serverUploadStatus === "ASSEMBLING" && (
                <p className="text-xs text-muted-foreground">
                  {t("upload.keep_page_open")}
                </p>
              )}
            </div>
          )}

          {/* Restored session information */}
          {uploadId && (
            <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  {t("upload.restored_session")}
                </p>

                <p className="mt-1 break-all font-mono text-xs">
                  {uploadId}
                </p>

                {serverUploadStatus && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Server status:{" "}
                    <span className="font-medium text-foreground">
                      {serverUploadStatus}
                    </span>
                  </p>
                )}
              </div>

              {canDiscardSession && (
                <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="min-w-0 text-xs text-muted-foreground">
                    {t("upload.discard_session_description")}
                  </p>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={isDiscarding || isUploading}
                    onClick={handleDiscardSession}
                  >
                    {isDiscarding ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="mr-2 h-4 w-4" />
                    )}

                    {isDiscarding
                      ? t("upload_status.cancelling")
                      : t("actions.discard_session")}
                  </Button>
                </div>
              )}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />

              <div className="min-w-0 flex-1">
                <p className="break-words text-sm text-destructive">
                  {error}
                </p>

                {uploadId && (
                  <p
                    className="mt-1 break-all font-mono text-[11px] text-muted-foreground"
                    title={uploadId}
                  >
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
            <Button
              onClick={() => router.push("/dashboard/imports")}
              className="max-w-full"
            >
              <span className="truncate">
                {t("actions.view_imports")}
              </span>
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
            status: t(
              `statuses.${batch.status}` as
                | "statuses.FAILED"
                | "statuses.CANCELLED",
            ),
          })}
          footer={
            <Button
              variant="outline"
              onClick={() => router.push("/dashboard/imports")}
              className="max-w-full"
            >
              <span className="truncate">
                {t("actions.view_imports")}
              </span>
            </Button>
          }
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />

            <div className="min-w-0 flex-1">
              <p className="break-words text-sm text-muted-foreground">
                {batch.error_message ||
                  t("batch.failed_description")}
              </p>

              <p className="mt-1 break-all text-xs text-muted-foreground">
                {t("batch.batch_number")}: {batch.batch_number}
              </p>
            </div>
          </div>
        </Section>
      )}
    </main>
  );
}
