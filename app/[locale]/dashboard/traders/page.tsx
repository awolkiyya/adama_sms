
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { isAxiosError } from "axios";
import { useLocale, useTranslations } from "next-intl";
import {
  Eye,
  MoreHorizontal,
  Users,
  Building2,
  Phone,
  Hash,
  CalendarDays,
  UserRound,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  ClipboardList,
  ArrowUpRight,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  DataTable,
  DataTableToolbar,
  type DataTableColumn,
} from "@/components/shared/data-table";

import { PageHeader } from "@/components/shared/page-header";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";

import Can from "@/components/access/Can";
import ProtectedRoute from "@/components/access/ProtectedRoute";

import { useTraders } from "@/hooks/useTraders";

import type {
  Trader,
  TraderLicense,
  TraderFilters,
} from "@/types/trader";

import { api } from "@/lib/api/api-client";

// ======================================================
// CONSTANTS
// ======================================================

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50] as const;

const LOCALE_MAP: Record<string, string> = {
  en: "en-GB",
  am: "am-ET",
  or: "om-ET",
};

type ExportFormat = "xlsx" | "csv";

// ======================================================
// HELPERS
// ======================================================

function formatDate(
  value: string | null,
  locale: string,
): string {
  if (!value) return "—";

  const datePart = value.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);

  if (!match) return "—";

  const [, year, month, day] = match;

  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
  );

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return "—";
  }

  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatNumber(
  value: number,
  locale: string,
): string {
  return new Intl.NumberFormat(locale).format(value);
}

function getInitials(name: string | null): string {
  if (!name?.trim()) return "—";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function getLicenseLocation(license: TraderLicense): string {
  return [
    license.city,
    license.subcity,
    license.wereda,
  ]
    .filter(
      (value): value is string =>
        Boolean(value?.trim()),
    )
    .join(", ") || "—";
}

function getExportTimestamp(): string {
  return new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function getResponseContentType(headers: unknown): string {
  if (
    typeof headers === "object" &&
    headers !== null &&
    "get" in headers &&
    typeof headers.get === "function"
  ) {
    const value = headers.get("content-type");

    return typeof value === "string"
      ? value.toLowerCase()
      : "";
  }

  if (typeof headers === "object" && headers !== null) {
    const record = headers as Record<string, unknown>;

    const value =
      record["content-type"] ??
      record["Content-Type"];

    return typeof value === "string"
      ? value.toLowerCase()
      : "";
  }

  return "";
}

async function getBlobErrorMessage(
  blob: Blob,
): Promise<string | null> {
  try {
    const text = await blob.text();

    if (!text.trim()) return null;

    const parsed: unknown = JSON.parse(text);

    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "message" in parsed &&
      typeof parsed.message === "string"
    ) {
      return parsed.message;
    }

    return null;
  } catch {
    return null;
  }
}

async function getExportErrorMessage(
  error: unknown,
): Promise<string> {
  const defaultMessage =
    "Unable to export traders. Please try again.";

  if (!isAxiosError(error)) {
    return error instanceof Error
      ? error.message
      : defaultMessage;
  }

  const status = error.response?.status;

  if (status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (status === 403) {
    return "You do not have permission to export traders.";
  }

  if (status === 422) {
    return "The export request is invalid. Please try again.";
  }

  const responseData: unknown = error.response?.data;

  if (responseData instanceof Blob) {
    const message = await getBlobErrorMessage(responseData);

    if (message) return message;
  }

  if (
    typeof responseData === "object" &&
    responseData !== null &&
    "message" in responseData &&
    typeof responseData.message === "string"
  ) {
    return responseData.message;
  }

  return error.message || defaultMessage;
}

function parseLicenseCount(
  value: string,
): number | undefined {
  if (value.trim() === "") return undefined;

  const parsed = Number(value);

  if (
    !Number.isSafeInteger(parsed) ||
    parsed < 0
  ) {
    return undefined;
  }

  return parsed;
}

// ======================================================
// DETAIL ITEM
// ======================================================

function DetailItem({
  icon: Icon,
  label,
  value,
  mono = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string | null | undefined;
  mono?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-lg border p-3.5">
      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
        <Icon className="size-4 text-muted-foreground" />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs font-medium text-muted-foreground">
          {label}
        </p>

        <p
          className={`break-words text-sm font-medium ${
            mono ? "font-mono" : ""
          }`}
        >
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

// ======================================================
// CURSOR PAGINATION
// ======================================================

function CursorPagination({
  page,
  pageSize,
  displayedCount,
  hasPreviousPage,
  hasNextPage,
  isFetching,
  locale,
  onPreviousPage,
  onNextPage,
  onPageSizeChange,
}: {
  page: number;
  pageSize: number;
  displayedCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  isFetching: boolean;
  locale: string;
  onPreviousPage: () => void;
  onNextPage: () => void;
  onPageSizeChange: (size: number) => void;
}) {
  const startItem =
    displayedCount === 0
      ? 0
      : (page - 1) * pageSize + 1;

  const endItem =
    displayedCount === 0
      ? 0
      : startItem + displayedCount - 1;

  const buttonClass =
    "inline-flex size-8 items-center justify-center rounded-md border text-sm transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>Rows per page</span>

        <select
          value={pageSize}
          onChange={(event) =>
            onPageSizeChange(Number(event.target.value))
          }
          disabled={isFetching}
          className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Rows per page"
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>

        <span className="whitespace-nowrap">
          {formatNumber(startItem, locale)}–
          {formatNumber(endItem, locale)} on this page
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <span className="mr-2 text-sm text-muted-foreground">
          Page {formatNumber(page, locale)}
        </span>

        <button
          type="button"
          className={buttonClass}
          onClick={onPreviousPage}
          disabled={!hasPreviousPage || isFetching}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" />
        </button>

        <button
          type="button"
          className={buttonClass}
          onClick={onNextPage}
          disabled={!hasNextPage || isFetching}
          aria-label="Next page"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

// ======================================================
// LICENSE DETAILS
// ======================================================

function LicenseDetails({
  license,
}: {
  license: TraderLicense;
}) {
  return (
    <div className="rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
            <Building2 className="size-4 text-muted-foreground" />
          </div>

          <div className="min-w-0">
            <p className="break-words text-sm font-semibold">
              {license.business_name || "—"}
            </p>

            <p className="mt-1 font-mono text-xs text-muted-foreground">
              {license.license_number}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-start gap-2 border-t pt-3">
        <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />

        <p className="text-sm text-muted-foreground">
          {getLicenseLocation(license)}
        </p>
      </div>
    </div>
  );
}

// ======================================================
// MAIN TRADERS CONTENT
// ======================================================

function TradersPageContent() {
  const t = useTranslations("traders");
  const locale = useLocale();
  const router = useRouter();

  const dateLocale = LOCALE_MAP[locale] ?? "en-GB";

  const [search, setSearch] = useState("");

  const [minLicenseCount, setMinLicenseCount] = useState("");
  const [maxLicenseCount, setMaxLicenseCount] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [cursor, setCursor] = useState<string | null>(null);

  const [cursorHistory, setCursorHistory] = useState<
    (string | null)[]
  >([]);

  const [selectedTrader, setSelectedTrader] =
    useState<Trader | null>(null);

  const [exportingFormat, setExportingFormat] =
    useState<ExportFormat | null>(null);

  // ====================================================
  // LICENSE COUNT FILTER VALIDATION
  // ====================================================

  const parsedMinLicenseCount = parseLicenseCount(
    minLicenseCount,
  );

  const parsedMaxLicenseCount = parseLicenseCount(
    maxLicenseCount,
  );

  const hasInvalidLicenseCount =
    (minLicenseCount.trim() !== "" &&
      parsedMinLicenseCount === undefined) ||
    (maxLicenseCount.trim() !== "" &&
      parsedMaxLicenseCount === undefined) ||
    (parsedMinLicenseCount !== undefined &&
      parsedMaxLicenseCount !== undefined &&
      parsedMaxLicenseCount < parsedMinLicenseCount);

  // ====================================================
  // API FILTERS
  // ====================================================

  const filters = useMemo<TraderFilters>(
    () => ({
      search: search.trim() || undefined,

      min_license_count:
        !hasInvalidLicenseCount
          ? parsedMinLicenseCount
          : undefined,

      max_license_count:
        !hasInvalidLicenseCount
          ? parsedMaxLicenseCount
          : undefined,

      cursor: cursor ?? undefined,
      per_page: pageSize,
      sort_by: "created_at",
      sort_direction: "desc",
    }),
    [
      search,
      parsedMinLicenseCount,
      parsedMaxLicenseCount,
      hasInvalidLicenseCount,
      cursor,
      pageSize,
    ],
  );

  // ====================================================
  // FETCH TRADERS
  // ====================================================

  const {
    data,
    isLoading,
    isFetching,
    isPlaceholderData,
    isError,
    error,
    refetch,
  } = useTraders(filters);

  const traders = data?.data ?? [];

  const pagination = data?.meta?.pagination;
  const summary = data?.meta?.summary;

  const totalRegistered = summary?.total_traders ?? 0;
  const displayedCount = traders.length;

  const hasNextPage =
    !isPlaceholderData &&
    pagination?.type === "cursor" &&
    pagination.has_more;

  const nextCursor =
    !isPlaceholderData &&
    pagination?.type === "cursor"
      ? pagination.next_cursor
      : null;

  const hasPreviousPage = cursorHistory.length > 0;

  const hasActiveFilters =
    search.trim() !== "" ||
    minLicenseCount.trim() !== "" ||
    maxLicenseCount.trim() !== "";

  // ====================================================
  // CURSOR NAVIGATION
  // ====================================================

  const resetPagination = () => {
    setCursor(null);
    setCursorHistory([]);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    resetPagination();
  };

  const handleMinLicenseCountChange = (value: string) => {
    setMinLicenseCount(value);
    resetPagination();
  };

  const handleMaxLicenseCountChange = (value: string) => {
    setMaxLicenseCount(value);
    resetPagination();
  };

  const handleResetFilters = () => {
    setSearch("");
    setMinLicenseCount("");
    setMaxLicenseCount("");
    resetPagination();
  };

  const handleNextPage = () => {
    if (
      isFetching ||
      isPlaceholderData ||
      !nextCursor ||
      !hasNextPage
    ) {
      return;
    }

    setCursorHistory((previous) => [
      ...previous,
      cursor,
    ]);

    setCursor(nextCursor);
    setCurrentPage((previous) => previous + 1);
  };

  const handlePreviousPage = () => {
    if (
      isFetching ||
      isPlaceholderData ||
      !hasPreviousPage
    ) {
      return;
    }

    const previousCursor =
      cursorHistory[cursorHistory.length - 1];

    setCursorHistory((previous) =>
      previous.slice(0, -1),
    );

    setCursor(previousCursor);
    setCurrentPage((previous) =>
      Math.max(previous - 1, 1),
    );
  };

  const handlePageSizeChange = (size: number) => {
    if (
      isFetching ||
      size === pageSize ||
      !PAGE_SIZE_OPTIONS.includes(
        size as (typeof PAGE_SIZE_OPTIONS)[number],
      )
    ) {
      return;
    }

    setPageSize(size);
    resetPagination();
  };

  // ====================================================
  // TRADER DETAILS
  // ====================================================

  const handleViewTrader = (trader: Trader) => {
    setSelectedTrader(trader);
  };

  const handleCloseDetails = () => {
    setSelectedTrader(null);
  };

  // ====================================================
  // NAVIGATE TO ANNUAL TRADERS
  // ====================================================

  const handleViewAnnualTraders = () => {
    if (!selectedTrader?.tin) return;

    const tin = selectedTrader.tin;

    setSelectedTrader(null);

    router.push(
      `/dashboard/annual-traders?search=${encodeURIComponent(tin)}`,
    );
  };

  // ====================================================
  // EXPORT
  // ====================================================

  const handleExport = async (format: ExportFormat) => {
    if (exportingFormat !== null || hasInvalidLicenseCount) {
      return;
    }

    setExportingFormat(format);

    try {
      const params = new URLSearchParams();

      const searchValue = search.trim();

      if (searchValue) {
        params.set("search", searchValue);
      }

      if (parsedMinLicenseCount !== undefined) {
        params.set(
          "min_license_count",
          String(parsedMinLicenseCount),
        );
      }

      if (parsedMaxLicenseCount !== undefined) {
        params.set(
          "max_license_count",
          String(parsedMaxLicenseCount),
        );
      }

      params.set("format", format);

      const response = await api(
        `/traders/export?${params.toString()}`,
        {
          method: "GET",
          responseType: "blob",
          headers: {
            Accept:
              format === "xlsx"
                ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                : "text/csv",
          },
        },
      );

      const blob: unknown = response.data;

      if (!(blob instanceof Blob) || blob.size === 0) {
        throw new Error("The export file is empty.");
      }

      const contentType = getResponseContentType(
        response.headers,
      );

      if (
        contentType.includes("application/json") ||
        contentType.includes("+json")
      ) {
        const message = await getBlobErrorMessage(blob);

        throw new Error(
          message || "The server could not generate the export file.",
        );
      }

      const filename =
        `adama-traders-${getExportTimestamp()}.${format}`;

      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = filename;
      link.style.display = "none";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(downloadUrl);
      }, 1000);
    } catch (exportError: unknown) {
      console.error("Trader export failed:", exportError);

      const message = await getExportErrorMessage(exportError);

      window.alert(message);
    } finally {
      setExportingFormat(null);
    }
  };

  // ====================================================
  // TABLE
  // ====================================================

  const rowNumberStart =
    (currentPage - 1) * pageSize;

  const columns: DataTableColumn<Trader>[] = [
    {
      id: "number",
      header: "#",
      rowNumber: true,
      headerClassName: "w-14 text-center",
      className:
        "w-14 text-center font-medium tabular-nums text-muted-foreground",
    },
    {
      id: "trader",
      header: t("columns.trader"),
      className: "min-w-[190px] py-3.5",
      headerClassName: "min-w-[190px]",
      cell: (trader) => (
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
            {getInitials(trader.owner_name)}
          </div>

          <p className="truncate text-sm font-medium text-foreground">
            {trader.owner_name || t("owner_not_provided")}
          </p>
        </div>
      ),
    },
    {
      id: "tin",
      header: t("columns.tin"),
      accessor: "tin",
      className:
        "min-w-[150px] font-mono text-sm tabular-nums",
    },
    {
      id: "phone_number",
      header: t("columns.phone_number"),
      accessor: "phone_number",
      className:
        "min-w-[140px] font-mono text-sm text-muted-foreground",
    },
    {
      id: "license_count",
      header: t("columns.license_count"),
      className: "min-w-[120px] text-right",
      cell: (trader) => (
        <span className="font-medium tabular-nums">
          {formatNumber(
            trader.license_count ?? 0,
            dateLocale,
          )}
        </span>
      ),
    },
    {
      id: "actions",
      header: t("columns.actions"),
      actions: true,
      stopRowClick: true,
      headerClassName: "w-20 text-right",
      className: "w-20 text-right",
      cell: (trader) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            className="inline-flex size-8 items-center justify-center rounded-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t("actions.for_trader", {
              name:
                trader.licenses?.[0]?.business_name ||
                trader.owner_name ||
                "",
            })}
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-44">
            <Can resource="traders" action="view">
              <DropdownMenuItem
                onClick={() => handleViewTrader(trader)}
              >
                <Eye className="mr-2 size-4" />
                {t("actions.view_details")}
              </DropdownMenuItem>
            </Can>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="size-4" />

              <span>
                {formatNumber(totalRegistered, dateLocale)}{" "}
                {t("registered_traders")}
              </span>
            </div>

            <Can resource="traders" action="export">
              <DropdownMenu>
                <DropdownMenuTrigger
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
                  disabled={
                    exportingFormat !== null ||
                    hasInvalidLicenseCount
                  }
                >
                  {exportingFormat ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Download className="size-4" />
                  )}

                  {exportingFormat
                    ? t("export.exporting")
                    : t("export.button")}
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    disabled={exportingFormat !== null}
                    onClick={() => handleExport("xlsx")}
                  >
                    <FileSpreadsheet className="mr-2 size-4" />
                    {t("export.excel")}
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    disabled={exportingFormat !== null}
                    onClick={() => handleExport("csv")}
                  >
                    <FileText className="mr-2 size-4" />
                    {t("export.csv")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </Can>
          </div>
        }
      />

      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="space-y-4 border-b p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">
                {t("records_title")}
              </h2>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {isFetching && !isLoading && (
                  <span className="size-2 animate-pulse rounded-full bg-primary" />
                )}

                <span>
                  {formatNumber(displayedCount, dateLocale)}{" "}
                  {t("displayed_records")}
                </span>
              </div>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              {t("search_description")}
            </p>
          </div>

          <DataTableToolbar
            searchValue={search}
            onSearchChange={handleSearchChange}
            searchPlaceholder={t("search_placeholder")}
            onReset={
              hasActiveFilters
                ? handleResetFilters
                : undefined
            }
          />

          {/* LICENSE COUNT RANGE FILTERS */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="min-license-count"
                className="text-sm font-medium"
              >
                {t("filters.min_license_count")}
              </label>

              <input
                id="min-license-count"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={minLicenseCount}
                onChange={(event) =>
                  handleMinLicenseCountChange(
                    event.target.value,
                  )
                }
                placeholder="0"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="max-license-count"
                className="text-sm font-medium"
              >
                {t("filters.max_license_count")}
              </label>

              <input
                id="max-license-count"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={maxLicenseCount}
                onChange={(event) =>
                  handleMaxLicenseCountChange(
                    event.target.value,
                  )
                }
                placeholder="—"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          {hasInvalidLicenseCount && (
            <p className="text-sm text-destructive" role="alert">
              {t("filters.invalid_range")}
            </p>
          )}
        </div>

        {isLoading && (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">
              {t("loading")}
            </span>
          </div>
        )}

        {!isLoading && isError && (
          <div className="flex min-h-64 flex-col items-center justify-center gap-2 p-6 text-center">
            <p className="text-sm font-medium text-destructive">
              {t("error_title")}
            </p>

            <p className="max-w-md text-sm text-muted-foreground">
              {error?.message || t("unexpected_error")}
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
            >
              {t("try_again")}
            </Button>
          </div>
        )}

        {!isLoading && !isError && (
          <>
            <DataTable
              data={traders}
              columns={columns}
              getRowId={(trader) => trader.id}
              rowNumberStart={rowNumberStart}
              emptyTitle={t("empty_title")}
              emptyDescription={
                hasActiveFilters
                  ? t("empty_search")
                  : t("empty_records")
              }
              emptyAction={
                hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {t("clear_search")}
                  </button>
                ) : undefined
              }
            />

            <CursorPagination
              page={currentPage}
              pageSize={pageSize}
              displayedCount={displayedCount}
              hasPreviousPage={hasPreviousPage}
              hasNextPage={hasNextPage}
              isFetching={isFetching || isPlaceholderData}
              locale={dateLocale}
              onPreviousPage={handlePreviousPage}
              onNextPage={handleNextPage}
              onPageSizeChange={handlePageSizeChange}
            />
          </>
        )}
      </section>

      {/* ==================================================
          TRADER DETAILS
      ================================================== */}

      <Dialog
        open={selectedTrader !== null}
        onOpenChange={(open) => {
          if (!open) handleCloseDetails();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {selectedTrader && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
                    {getInitials(selectedTrader.owner_name)}
                  </div>

                  <div className="min-w-0">
                    <DialogTitle className="truncate text-lg">
                      {selectedTrader.owner_name ||
                        t("owner_not_provided")}
                    </DialogTitle>

                    <DialogDescription className="mt-1 font-mono text-xs">
                      {selectedTrader.tin}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              {/* TRADER INFORMATION */}
              <section>
                <h3 className="mb-3 text-sm font-semibold">
                  {t("details.section_title")}
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">
                  <DetailItem
                    icon={UserRound}
                    label={t("details.owner_name")}
                    value={selectedTrader.owner_name}
                  />

                  <DetailItem
                    icon={Hash}
                    label={t("details.tin")}
                    value={selectedTrader.tin}
                    mono
                  />

                  <DetailItem
                    icon={Phone}
                    label={t("details.phone_number")}
                    value={selectedTrader.phone_number}
                    mono
                  />

                  <DetailItem
                    icon={ClipboardList}
                    label={t("details.license_count")}
                    value={formatNumber(
                      selectedTrader.license_count ?? 0,
                      dateLocale,
                    )}
                  />

                  <DetailItem
                    icon={CalendarDays}
                    label={t("details.last_imported")}
                    value={formatDate(
                      selectedTrader.last_imported_at,
                      dateLocale,
                    )}
                  />
                </div>
              </section>

              <DialogFooter className="flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  onClick={handleViewAnnualTraders}
                  className="gap-2"
                >
                  <ClipboardList className="size-4" />
                  {t("details.view_annual_traders")}
                  <ArrowUpRight className="size-4" />
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseDetails}
                >
                  {t("details.close")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}

// ======================================================
// PROTECTED PAGE
// ======================================================

export default function TradersPage() {
  return (
    <ProtectedRoute resource="traders" action="view">
      <TradersPageContent />
    </ProtectedRoute>
  );
}
