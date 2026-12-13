
"use client";

import { useMemo, useState } from "react";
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
  X,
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

// Format date without UTC timezone shifting.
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

// Format numbers according to the active locale.
function formatNumber(
  value: number,
  locale: string,
): string {
  return new Intl.NumberFormat(locale).format(value);
}

// Generate trader initials.
function getInitials(name: string | null): string {
  if (!name?.trim()) return "—";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

// Build readable business location.
function getTraderLocation(trader: Trader): string {
  return [
    trader.city,
    trader.subcity,
    trader.wereda,
  ]
    .filter((value): value is string => Boolean(value?.trim()))
    .join(", ") || "—";
}

// Generate a safe export timestamp.
function getExportTimestamp(): string {
  return new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

// Extract a useful error message from Axios errors.
// Axios returns error response data as Blob when responseType is "blob".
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
    return "The export filters are invalid. Please check your input.";
  }

  const responseData: unknown = error.response?.data;

  if (responseData instanceof Blob) {
    try {
      const text = await responseData.text();

      if (text.trim()) {
        try {
          const parsed: unknown = JSON.parse(text);

          if (
            typeof parsed === "object" &&
            parsed !== null &&
            "message" in parsed &&
            typeof parsed.message === "string"
          ) {
            return parsed.message;
          }
        } catch {
          // Response was not JSON.
        }
      }
    } catch {
      // Unable to read response blob.
    }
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
// MAIN TRADERS CONTENT
// ======================================================

function TradersPageContent() {
  const t = useTranslations("traders");
  const locale = useLocale();

  const dateLocale = LOCALE_MAP[locale] ?? "en-GB";

  // Listing search.
  const [search, setSearch] = useState("");

  // Cursor pagination.
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [cursor, setCursor] = useState<string | null>(null);

  const [cursorHistory, setCursorHistory] = useState<
    (string | null)[]
  >([]);

  // Selected trader.
  const [selectedTrader, setSelectedTrader] =
    useState<Trader | null>(null);

  // Export state.
  const [exportingFormat, setExportingFormat] =
    useState<ExportFormat | null>(null);

  // Export location filters.
  const [exportCity, setExportCity] = useState("");
  const [exportSubcity, setExportSubcity] = useState("");
  const [exportWereda, setExportWereda] = useState("");

  // ====================================================
  // API FILTERS
  // ====================================================

  const filters = useMemo<TraderFilters>(
    () => ({
      search: search.trim() || undefined,
      cursor: cursor ?? undefined,
      per_page: pageSize,
      sort_by: "created_at",
      sort_direction: "desc",
    }),
    [search, cursor, pageSize],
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

  const hasActiveFilters = search.trim() !== "";

  const hasExportLocationFilters =
    exportCity.trim() !== "" ||
    exportSubcity.trim() !== "" ||
    exportWereda.trim() !== "";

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

  const handleResetFilters = () => {
    setSearch("");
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
  // EXPORT FILTERS
  // ====================================================

  const handleResetExportFilters = () => {
    setExportCity("");
    setExportSubcity("");
    setExportWereda("");
  };

  // ====================================================
  // EXPORT
  // ====================================================

  const handleExport = async (format: ExportFormat) => {
    if (exportingFormat !== null) return;

    setExportingFormat(format);

    try {
      const params = new URLSearchParams();

      const searchValue = search.trim();
      const cityValue = exportCity.trim();
      const subcityValue = exportSubcity.trim();
      const weredaValue = exportWereda.trim();

      if (searchValue) params.set("search", searchValue);
      if (cityValue) params.set("city", cityValue);
      if (subcityValue) params.set("subcity", subcityValue);
      if (weredaValue) params.set("wereda", weredaValue);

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

      const blob = response.data as Blob;

      // Axios header values are a union type.
      // Narrow the value before using string methods.
      const rawContentType: unknown =
        response.headers["content-type"];

      const contentType =
        typeof rawContentType === "string"
          ? rawContentType.toLowerCase()
          : "";

      // Handle an error response returned with HTTP 200.
      if (
        contentType.includes("application/json") ||
        contentType.includes("+json")
      ) {
        throw new Error(
          await getExportErrorMessage({
            response: {
              data: blob,
              status: response.status,
            },
            message: "Unable to export traders.",
          } as Parameters<typeof getExportErrorMessage>[0],
        ));
      }

      if (!(blob instanceof Blob) || blob.size === 0) {
        throw new Error("The export file is empty.");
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

      // Allow the browser to start downloading before revoking.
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
      className: "min-w-[210px] py-3.5",
      headerClassName: "min-w-[210px]",
      cell: (trader) => (
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
            {getInitials(trader.owner_name)}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {trader.owner_name || t("owner_not_provided")}
            </p>

            <p className="text-xs text-muted-foreground">
              {trader.tin}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "tin",
      header: t("columns.tin"),
      accessor: "tin",
      className: "min-w-[130px] font-mono text-sm",
    },
    {
      id: "business_name",
      header: t("columns.business_name"),
      accessor: "business_name",
      className: "min-w-[200px] text-sm",
    },
    {
      id: "phone_number",
      header: t("columns.phone_number"),
      accessor: "phone_number",
      className:
        "min-w-[140px] font-mono text-sm text-muted-foreground",
    },
    {
      id: "location",
      header: t("columns.location"),
      className: "min-w-[200px] text-sm",
      cell: (trader) => (
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />

          <span className="text-sm text-muted-foreground">
            {getTraderLocation(trader)}
          </span>
        </div>
      ),
    },
    {
      id: "last_imported_at",
      header: t("columns.last_imported"),
      className:
        "min-w-[140px] whitespace-nowrap text-sm text-muted-foreground",
      cell: (trader) =>
        formatDate(trader.last_imported_at, dateLocale),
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
                trader.business_name ||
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
      {/* Page Header */}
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
                  disabled={exportingFormat !== null}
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

      {/* Trader Records */}
      <section className="overflow-hidden rounded-lg border bg-card">
        {/* Section Header and Toolbar */}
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

          {/* Export Location Filters */}
          <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-muted-foreground" />

                <h3 className="text-sm font-medium">
                  Export location filters
                </h3>
              </div>

              {hasExportLocationFilters && (
                <button
                  type="button"
                  onClick={handleResetExportFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-3.5" />
                  Clear location filters
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="export-city"
                  className="text-xs font-medium text-muted-foreground"
                >
                  City
                </label>

                <input
                  id="export-city"
                  type="text"
                  value={exportCity}
                  onChange={(event) =>
                    setExportCity(event.target.value)
                  }
                  placeholder="Enter city"
                  maxLength={255}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="export-subcity"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Subcity
                </label>

                <input
                  id="export-subcity"
                  type="text"
                  value={exportSubcity}
                  onChange={(event) =>
                    setExportSubcity(event.target.value)
                  }
                  placeholder="Enter subcity"
                  maxLength={255}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="export-wereda"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Wereda
                </label>

                <input
                  id="export-wereda"
                  type="text"
                  value={exportWereda}
                  onChange={(event) =>
                    setExportWereda(event.target.value)
                  }
                  placeholder="Enter wereda"
                  maxLength={255}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              These location filters apply to Excel and CSV exports.
              Leave them empty to export all locations.
            </p>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex min-h-64 items-center justify-center">
            <p className="text-sm text-muted-foreground">
              {t("loading")}
            </p>
          </div>
        )}

        {/* Error State */}
        {!isLoading && isError && (
          <div className="flex min-h-64 flex-col items-center justify-center gap-2 p-6 text-center">
            <p className="text-sm font-medium text-destructive">
              {t("error_title")}
            </p>

            <p className="max-w-md text-sm text-muted-foreground">
              {error?.message || t("unexpected_error")}
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              {t("try_again")}
            </button>
          </div>
        )}

        {/* Data Table */}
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

            {/* Cursor Pagination */}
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

      {/* Trader Details Dialog */}
      <Dialog
        open={selectedTrader !== null}
        onOpenChange={(open) => {
          if (!open) handleCloseDetails();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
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

              <div className="space-y-4">
                <div>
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
                      icon={Building2}
                      label={t("details.business_name")}
                      value={selectedTrader.business_name}
                    />

                    <DetailItem
                      icon={Phone}
                      label={t("details.phone_number")}
                      value={selectedTrader.phone_number}
                      mono
                    />

                    <DetailItem
                      icon={MapPin}
                      label={t("details.city")}
                      value={selectedTrader.city}
                    />

                    <DetailItem
                      icon={MapPin}
                      label={t("details.subcity")}
                      value={selectedTrader.subcity}
                    />

                    <DetailItem
                      icon={MapPin}
                      label={t("details.wereda")}
                      value={selectedTrader.wereda}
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
                </div>
              </div>

              <DialogFooter>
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
