"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import {
  FileSpreadsheet,
  CheckCircle2,
  Clock3,
  AlertCircle,
  X,
  MoreHorizontal,
  Eye,
  RefreshCw,
} from "lucide-react";

import {
  DataTable,
  DataTablePagination,
  DataTableToolbar,
  type DataTableColumn,
  type DataTableFilter,
} from "@/components/shared/data-table";

import { PageHeader } from "@/components/shared/page-header";

import {
  SummaryCard,
  SummaryGrid,
} from "@/components/shared/summary";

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
import ProtectedRoute from "@/components/access/ProtectedRoute";

import { useImports } from "@/hooks/use-imports";

import type {
  ImportBatch,
  ImportFilters,
  ImportMode,
  ImportSortField,
  ImportStatus,
  ImportType,
  PaginationMeta,
} from "@/types/import";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

const DEFAULT_PAGE_SIZE = 10;

type SortDirection = "asc" | "desc";

/* -------------------------------------------------------------------------- */
/* Pagination Metadata Helpers                                                */
/* -------------------------------------------------------------------------- */

function isPaginationMeta(
  value: unknown,
): value is PaginationMeta {
  if (!value || typeof value !== "object") {
    return false;
  }

  const meta = value as Record<string, unknown>;

  return (
    typeof meta.current_page === "number" &&
    typeof meta.per_page === "number" &&
    typeof meta.total === "number" &&
    typeof meta.last_page === "number"
  );
}

function extractPaginationMeta(
  topLevelMeta: unknown,
  nestedMeta: unknown,
): Partial<PaginationMeta> {
  if (
    topLevelMeta &&
    typeof topLevelMeta === "object" &&
    "pagination" in topLevelMeta
  ) {
    const pagination = (
      topLevelMeta as Record<string, unknown>
    ).pagination;

    if (isPaginationMeta(pagination)) {
      return pagination;
    }
  }

  if (isPaginationMeta(topLevelMeta)) {
    return topLevelMeta;
  }

  if (isPaginationMeta(nestedMeta)) {
    return nestedMeta;
  }

  return {};
}

/* -------------------------------------------------------------------------- */
/* Localization Helpers                                                       */
/* -------------------------------------------------------------------------- */

function getIntlLocale(locale: string): string {
  const localeMap: Record<string, string> = {
    en: "en-ET",
    am: "am-ET",
    or: "om-ET",
  };

  return localeMap[locale] ?? "en-ET";
}

function formatNumber(
  value: number | null | undefined,
  locale: string,
): string {
  return new Intl.NumberFormat(getIntlLocale(locale)).format(
    Number(value ?? 0),
  );
}

/**
 * Display timestamps using the Ethiopian calendar.
 *
 * Database timestamps remain Gregorian.
 * Display timezone: Africa/Addis_Ababa.
 */
function formatDate(
  value: string | null | undefined,
  locale: string,
): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const intlLocale = getIntlLocale(locale);

  try {
    return new Intl.DateTimeFormat(
      `${intlLocale}-u-ca-ethiopic`,
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Africa/Addis_Ababa",
      },
    ).format(date);
  } catch {
    return new Intl.DateTimeFormat(intlLocale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Addis_Ababa",
    }).format(date);
  }
}

/* -------------------------------------------------------------------------- */
/* Import Helpers                                                             */
/* -------------------------------------------------------------------------- */

function getFileName(batch: ImportBatch): string {
  return batch.upload?.original_name ?? "";
}

function getPeriodName(batch: ImportBatch): string {
  return batch.annual_period?.name ?? "—";
}

function getImporterName(batch: ImportBatch): string {
  return batch.imported_by?.name ?? "";
}

function getTotalRows(batch: ImportBatch): number {
  return Number(batch.statistics?.total_rows ?? 0);
}

function getValidRows(batch: ImportBatch): number {
  return Number(batch.statistics?.valid_rows ?? 0);
}

function getInvalidRows(batch: ImportBatch): number {
  return Number(batch.statistics?.invalid_rows ?? 0);
}

/**
 * Unique valid traders are distinct TINs, not valid spreadsheet rows.
 *
 * This value must be calculated by the backend and returned in:
 * statistics.unique_valid_traders
 *
 * Do not fall back to valid_rows because duplicate TINs can exist.
 */
function getUniqueValidTraders(
  batch: ImportBatch,
): number | null {
  const value = batch.statistics?.unique_valid_traders;

  if (value === null || value === undefined) {
    return null;
  }

  const count = Number(value);

  return Number.isFinite(count) && count >= 0
    ? count
    : null;
}

function getSuccessfulRows(batch: ImportBatch): number {
  return Number(batch.statistics?.successful_rows ?? 0);
}

function getFailedRows(batch: ImportBatch): number {
  return Number(batch.statistics?.failed_rows ?? 0);
}

function getSkippedRows(batch: ImportBatch): number {
  return Number(batch.statistics?.skipped_rows ?? 0);
}

function getPendingRows(batch: ImportBatch): number {
  return Number(batch.statistics?.pending_rows ?? 0);
}

function getUploadProgress(batch: ImportBatch): number | null {
  const progress = batch.upload?.upload_progress;

  if (progress === null || progress === undefined) {
    return null;
  }

  const numericProgress = Number(progress);

  if (!Number.isFinite(numericProgress)) {
    return null;
  }

  return Math.min(100, Math.max(0, numericProgress));
}

/* -------------------------------------------------------------------------- */
/* Display Components                                                         */
/* -------------------------------------------------------------------------- */

function ImportTypeLabel({
  type,
}: {
  type: ImportType;
}) {
  const t = useTranslations("imports");

  const labels: Record<ImportType, string> = {
    MASTER: t("types.master"),
    PAID: t("types.paid"),
    UNPAID: t("types.unpaid"),
  };

  return (
    <span className="text-sm">
      {labels[type]}
    </span>
  );
}

function ImportModeLabel({
  mode,
}: {
  mode: ImportMode;
}) {
  const t = useTranslations("imports");

  return (
    <span className="inline-flex whitespace-nowrap rounded-md border px-2 py-1 text-xs font-medium">
      {mode === "FULL"
        ? t("modes.full")
        : t("modes.incremental")}
    </span>
  );
}

function ImportStatusBadge({
  status,
}: {
  status: ImportStatus;
}) {
  const t = useTranslations("imports");

  const config: Record<
    ImportStatus,
    {
      className: string;
      icon: typeof CheckCircle2;
    }
  > = {
    VALIDATING: {
      className:
        "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400",
      icon: Clock3,
    },

    PROCESSING: {
      className:
        "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400",
      icon: RefreshCw,
    },

    COMPLETED: {
      className:
        "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400",
      icon: CheckCircle2,
    },

    FAILED: {
      className:
        "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400",
      icon: AlertCircle,
    },

    CANCELLED: {
      className: "bg-muted text-muted-foreground",
      icon: X,
    },
  };

  const item = config[status];
  const Icon = item.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${item.className}`}
    >
      <Icon className="size-3.5 shrink-0" />
      {t(`statuses.${status}`)}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Page Content                                                               */
/* -------------------------------------------------------------------------- */

function ImportsPageContent() {
  const t = useTranslations("imports");
  const locale = useLocale();

  /* ------------------------------------------------------------------------ */
  /* Search and filters                                                       */
  /* ------------------------------------------------------------------------ */

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [typeFilter, setTypeFilter] =
    useState<ImportType | "ALL">("ALL");

  const [modeFilter, setModeFilter] =
    useState<ImportMode | "ALL">("ALL");

  const [statusFilter, setStatusFilter] =
    useState<ImportStatus | "ALL">("ALL");

  /* ------------------------------------------------------------------------ */
  /* Sorting                                                                  */
  /* ------------------------------------------------------------------------ */

  const [sortField, setSortField] =
    useState<ImportSortField>("created_at");

  const [sortDirection, setSortDirection] =
    useState<SortDirection>("desc");

  /* ------------------------------------------------------------------------ */
  /* Pagination                                                               */
  /* ------------------------------------------------------------------------ */

  const [currentPage, setCurrentPage] = useState(1);

  const [pageSize, setPageSize] =
    useState(DEFAULT_PAGE_SIZE);

  /* ------------------------------------------------------------------------ */
  /* Details dialog                                                           */
  /* ------------------------------------------------------------------------ */

  const [selectedImport, setSelectedImport] =
    useState<ImportBatch | null>(null);

  const [detailsOpen, setDetailsOpen] = useState(false);

  /* ------------------------------------------------------------------------ */
  /* Localized formatting                                                     */
  /* ------------------------------------------------------------------------ */

  const number = (value?: number | null) =>
    formatNumber(value, locale);

  const date = (value?: string | null) =>
    formatDate(value, locale);

  /* ------------------------------------------------------------------------ */
  /* Debounced search                                                         */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [search]);

  /* ------------------------------------------------------------------------ */
  /* API filters                                                              */
  /* ------------------------------------------------------------------------ */

  const filters = useMemo<ImportFilters>(
    () => ({
      page: currentPage,
      per_page: pageSize,

      search: debouncedSearch || undefined,

      import_type:
        typeFilter === "ALL"
          ? undefined
          : typeFilter,

      import_mode:
        modeFilter === "ALL"
          ? undefined
          : modeFilter,

      status:
        statusFilter === "ALL"
          ? undefined
          : statusFilter,

      sort_by: sortField,
      sort_direction: sortDirection,
    }),
    [
      currentPage,
      pageSize,
      debouncedSearch,
      typeFilter,
      modeFilter,
      statusFilter,
      sortField,
      sortDirection,
    ],
  );

  /* ------------------------------------------------------------------------ */
  /* Import query                                                             */
  /* ------------------------------------------------------------------------ */

  const {
    data: importsResponse,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useImports(filters);

  /* ------------------------------------------------------------------------ */
  /* API response normalization                                               */
  /* ------------------------------------------------------------------------ */

  const responseData = importsResponse?.data;

  const imports: ImportBatch[] = Array.isArray(responseData)
    ? responseData
    : responseData?.data ?? [];

  const pagination = extractPaginationMeta(
    importsResponse?.meta,
    !Array.isArray(responseData)
      ? responseData?.meta
      : undefined,
  );

  const totalRecords = Number(pagination.total ?? 0);

  const safeCurrentPage = Number(
    pagination.current_page ?? currentPage,
  );

  const safePageSize = Number(
    pagination.per_page ?? pageSize,
  );

  const totalPages = Math.max(
    1,
    Number(pagination.last_page ?? 1),
  );

  const rowNumberStart =
    (safeCurrentPage - 1) * safePageSize;

  /* ------------------------------------------------------------------------ */
  /* Current page statistics                                                  */
  /* ------------------------------------------------------------------------ */

  const completedCount = imports.filter(
    (item) => item.status === "COMPLETED",
  ).length;

  const failedCount = imports.filter(
    (item) => item.status === "FAILED",
  ).length;

  const processingCount = imports.filter(
    (item) =>
      item.status === "VALIDATING" ||
      item.status === "PROCESSING",
  ).length;

  /* ------------------------------------------------------------------------ */
  /* Toolbar filters                                                          */
  /* ------------------------------------------------------------------------ */

  const toolbarFilters: DataTableFilter[] = useMemo(
    () => [
      {
        id: "type",
        label: t("filters.type"),
        value: typeFilter,
        options: [
          {
            label: t("filters.all_types"),
            value: "ALL",
          },
          {
            label: t("types.master"),
            value: "MASTER",
          },
          {
            label: t("types.paid"),
            value: "PAID",
          },
          {
            label: t("types.unpaid"),
            value: "UNPAID",
          },
        ],
        onChange: (value) => {
          setTypeFilter(value as ImportType | "ALL");
          setCurrentPage(1);
        },
      },
      {
        id: "mode",
        label: t("filters.mode"),
        value: modeFilter,
        options: [
          {
            label: t("filters.all_modes"),
            value: "ALL",
          },
          {
            label: t("modes.full"),
            value: "FULL",
          },
          {
            label: t("modes.incremental"),
            value: "INCREMENTAL",
          },
        ],
        onChange: (value) => {
          setModeFilter(value as ImportMode | "ALL");
          setCurrentPage(1);
        },
      },
      {
        id: "status",
        label: t("filters.status"),
        value: statusFilter,
        options: [
          {
            label: t("filters.all_statuses"),
            value: "ALL",
          },
          {
            label: t("statuses.VALIDATING"),
            value: "VALIDATING",
          },
          {
            label: t("statuses.PROCESSING"),
            value: "PROCESSING",
          },
          {
            label: t("statuses.COMPLETED"),
            value: "COMPLETED",
          },
          {
            label: t("statuses.FAILED"),
            value: "FAILED",
          },
          {
            label: t("statuses.CANCELLED"),
            value: "CANCELLED",
          },
        ],
        onChange: (value) => {
          setStatusFilter(value as ImportStatus | "ALL");
          setCurrentPage(1);
        },
      },
    ],
    [
      t,
      typeFilter,
      modeFilter,
      statusFilter,
    ],
  );

  /* ------------------------------------------------------------------------ */
  /* Handlers                                                                 */
  /* ------------------------------------------------------------------------ */

  function handleSearchChange(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleSort(
    columnId: string,
    direction: SortDirection,
  ) {
    const allowedFields: ImportSortField[] = [
      "batch_number",
      "total_rows",
      "status",
      "created_at",
    ];

    if (!allowedFields.includes(columnId as ImportSortField)) {
      return;
    }

    setSortField(columnId as ImportSortField);
    setSortDirection(direction);
    setCurrentPage(1);
  }

  function handleResetFilters() {
    setSearch("");
    setDebouncedSearch("");

    setTypeFilter("ALL");
    setModeFilter("ALL");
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

  function openDetails(batch: ImportBatch) {
    setSelectedImport(batch);
    setDetailsOpen(true);
  }

  const hasActiveFilters =
    search.trim() !== "" ||
    typeFilter !== "ALL" ||
    modeFilter !== "ALL" ||
    statusFilter !== "ALL";

  /* ------------------------------------------------------------------------ */
  /* Table columns                                                            */
  /* ------------------------------------------------------------------------ */

  const columns: DataTableColumn<ImportBatch>[] = [
    {
      id: "number",
      header: t("columns.number"),
      rowNumber: true,
      headerClassName: "w-14 text-center",
      className:
        "w-14 text-center font-medium tabular-nums text-muted-foreground",
    },
    {
      id: "batch_number",
      header: t("columns.batch_file"),
      sortable: true,
      sortValue: (batch) => batch.batch_number,
      className: "min-w-[280px] py-3.5 pl-5",
      headerClassName: "min-w-[280px] pl-5",
      cell: (batch) => (
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
            <FileSpreadsheet className="size-4 text-muted-foreground" />
          </div>

          <div className="min-w-0 space-y-1">
            <p
              className="truncate text-sm font-medium text-foreground"
              title={batch.batch_number}
            >
              {batch.batch_number}
            </p>

            <p
              className="max-w-[220px] truncate text-xs text-muted-foreground"
              title={
                getFileName(batch) || t("details.unknown_file")
              }
            >
              {getFileName(batch) || t("details.unknown_file")}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "import_type",
      header: t("columns.import_type"),
      accessor: "import_type",
      className: "min-w-[140px]",
      cell: (batch) => (
        <ImportTypeLabel type={batch.import_type} />
      ),
    },
    {
      id: "mode",
      header: t("columns.mode"),
      className: "min-w-[120px]",
      cell: (batch) => (
        <ImportModeLabel mode={batch.import_mode} />
      ),
    },
    {
      id: "annual_period",
      header: t("columns.annual_period"),
      className: "min-w-[140px] whitespace-nowrap",
      cell: (batch) => (
        <span className="text-sm">
          {getPeriodName(batch)}
        </span>
      ),
    },
    {
      id: "total_rows",
      header: t("columns.results"),
      sortable: true,
      sortValue: (batch) => getTotalRows(batch),
      className: "min-w-[190px]",
      cell: (batch) => {
        const uniqueTraders = getUniqueValidTraders(batch);

        return (
          <div className="space-y-1 text-sm">
            <p className="font-medium">
              {number(getSuccessfulRows(batch))}{" "}
              <span className="font-normal text-muted-foreground">
                {t("results.successful")}
              </span>
            </p>

            <p className="whitespace-nowrap text-xs text-muted-foreground">
              {number(getValidRows(batch))}{" "}
              {t("results.valid_rows")}
            </p>

            {uniqueTraders !== null && (
              <p className="whitespace-nowrap text-xs font-medium text-foreground">
                {number(uniqueTraders)}{" "}
                {t("results.unique_valid_traders")}
              </p>
            )}

            <p className="whitespace-nowrap text-xs text-muted-foreground">
              {number(getFailedRows(batch))}{" "}
              {t("results.failed")} /{" "}
              {number(getTotalRows(batch))}{" "}
              {t("results.total")}
            </p>
          </div>
        );
      },
    },
    {
      id: "status",
      header: t("columns.status"),
      accessor: "status",
      sortable: true,
      sortValue: (batch) => batch.status,
      className: "min-w-[150px]",
      cell: (batch) => (
        <ImportStatusBadge status={batch.status} />
      ),
    },
    {
      id: "actions",
      header: t("columns.actions"),
      actions: true,
      stopRowClick: true,
      headerClassName: "w-20 text-right",
      className: "w-20 pr-5 text-right",
      cell: (batch) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            className="inline-flex size-8 items-center justify-center rounded-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`${t("actions.view_details")}: ${batch.batch_number}`}
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem
              onClick={() => openDetails(batch)}
            >
              <Eye className="mr-2 size-4" />
              {t("actions.view_details")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Link
            href="/dashboard/imports/create"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <FileSpreadsheet className="size-4" />
            {t("new_import")}
          </Link>
        }
      />

      {/* Summary */}
      <SummaryGrid>
        <SummaryCard
          title={t("summary.total")}
          value={number(totalRecords)}
          description={t("summary.total_description")}
          icon={FileSpreadsheet}
        />

        <SummaryCard
          title={t("summary.completed")}
          value={number(completedCount)}
          description={t("summary.on_this_page")}
          icon={CheckCircle2}
          iconClassName="bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
        />

        <SummaryCard
          title={t("summary.failed")}
          value={number(failedCount)}
          description={t("summary.on_this_page")}
          icon={AlertCircle}
          iconClassName="bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400"
        />

        <SummaryCard
          title={t("summary.in_progress")}
          value={number(processingCount)}
          description={t("summary.in_progress_description")}
          icon={Clock3}
          iconClassName="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
        />
      </SummaryGrid>

      {/* Import Records */}
      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="space-y-4 border-b p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">
                {t("records.title")}
              </h2>

              <div className="flex items-center gap-3">
                {isFetching && (
                  <span className="text-xs text-muted-foreground">
                    {t("records.updating")}
                  </span>
                )}

                <span className="text-sm text-muted-foreground">
                  {number(totalRecords)}{" "}
                  {totalRecords === 1
                    ? t("records.matching_one")
                    : t("records.matching_other")}
                </span>
              </div>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              {t("records.description")}
            </p>
          </div>

          <DataTableToolbar
            searchValue={search}
            onSearchChange={handleSearchChange}
            searchPlaceholder={t("filters.search")}
            filters={toolbarFilters}
            onReset={
              hasActiveFilters
                ? handleResetFilters
                : undefined
            }
          />

          {hasActiveFilters && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {t("records.server_filters")}
              </p>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-8 shrink-0"
              >
                <X className="mr-1.5 size-3.5" />
                {t("records.clear_filters")}
              </Button>
            </div>
          )}
        </div>

        {/* Error */}
        {isError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <AlertCircle className="size-8 text-destructive" />

            <div>
              <h3 className="text-sm font-semibold">
                {t("errors.load_title")}
              </h3>

              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                {error instanceof Error
                  ? error.message
                  : t("errors.load_fallback")}
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
            >
              <RefreshCw className="mr-2 size-4" />
              {t("actions.try_again")}
            </Button>
          </div>
        ) : (
          <>
            <DataTable
              data={imports}
              columns={columns}
              getRowId={(batch) => batch.id}
              rowNumberStart={rowNumberStart}
              sortColumn={sortField}
              sortDirection={sortDirection}
              onSortChange={handleSort}
              emptyTitle={
                isLoading
                  ? t("records.loading")
                  : t("records.empty_title")
              }
              emptyDescription={
                hasActiveFilters
                  ? t("records.empty_filtered")
                  : t("records.empty")
              }
            />

            <DataTablePagination
              page={safeCurrentPage}
              pageSize={safePageSize}
              totalItems={totalRecords}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
            />
          </>
        )}
      </section>

      {/* Import Details Dialog */}
      <Dialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {t("details.title")}
            </DialogTitle>

            <DialogDescription>
              {t("details.description")}
            </DialogDescription>
          </DialogHeader>

          {selectedImport && (
            <div className="space-y-5">
              {/* Batch information */}
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">
                  {t("details.batch_number")}
                </p>

                <p className="mt-1 break-all font-semibold">
                  {selectedImport.batch_number}
                </p>

                <div className="mt-3">
                  <ImportStatusBadge
                    status={selectedImport.status}
                  />
                </div>
              </div>

              {/* Import metadata */}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 min-w-0">
                  <p className="text-xs text-muted-foreground">
                    {t("details.file_name")}
                  </p>

                  <p className="mt-1 break-all text-sm font-medium">
                    {getFileName(selectedImport) ||
                      t("details.unknown_file")}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("details.import_type")}
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    <ImportTypeLabel
                      type={selectedImport.import_type}
                    />
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("details.import_mode")}
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    {selectedImport.import_mode === "FULL"
                      ? t("modes.full")
                      : t("modes.incremental")}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("details.annual_period")}
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    {getPeriodName(selectedImport)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("details.imported_by")}
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    {getImporterName(selectedImport) ||
                      t("details.unknown_user")}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("details.total_rows")}
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    {number(getTotalRows(selectedImport))}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("details.imported_at")}
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    {date(selectedImport.created_at)}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("details.calendar_timezone")}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("details.completed_at")}
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    {date(selectedImport.completed_at)}
                  </p>
                </div>
              </div>

              {/* Upload information */}
              {selectedImport.upload && (
                <div className="space-y-3 border-t pt-4">
                  <h3 className="text-sm font-semibold">
                    {t("details.file_upload")}
                  </h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        {t("details.file_size")}
                      </p>

                      <p className="mt-1 text-sm font-medium">
                        {Number(
                          selectedImport.upload.file_size_mb ?? 0,
                        ).toFixed(2)}{" "}
                        MB
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        {t("details.upload_status")}
                      </p>

                      <p className="mt-1 text-sm font-medium">
                        {selectedImport.upload.status}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        {t("details.uploaded_chunks")}
                      </p>

                      <p className="mt-1 text-sm font-medium tabular-nums">
                        {selectedImport.upload.uploaded_chunks ?? "—"}{" "}
                        /{" "}
                        {selectedImport.upload.total_chunks ?? "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        {t("details.upload_progress")}
                      </p>

                      <p className="mt-1 text-sm font-medium tabular-nums">
                        {getUploadProgress(selectedImport) !== null
                          ? `${getUploadProgress(selectedImport)}%`
                          : "—"}
                      </p>
                    </div>
                  </div>

                  {selectedImport.upload.checksum && (
                    <div>
                      <p className="text-xs text-muted-foreground">
                        {t("details.checksum")}
                      </p>

                      <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                        {selectedImport.upload.checksum}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Validation statistics */}
              <div className="border-t pt-4">
                <h3 className="mb-3 text-sm font-semibold">
                  {t("details.validation_results")}
                </h3>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("details.total")}
                    </p>

                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {number(getTotalRows(selectedImport))}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("details.valid_rows")}
                    </p>

                    <p className="mt-1 text-lg font-semibold tabular-nums text-green-600">
                      {number(getValidRows(selectedImport))}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("details.invalid_rows")}
                    </p>

                    <p className="mt-1 text-lg font-semibold tabular-nums text-red-600">
                      {number(getInvalidRows(selectedImport))}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("details.unique_valid_traders")}
                    </p>

                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {getUniqueValidTraders(selectedImport) !== null
                        ? number(
                            getUniqueValidTraders(selectedImport),
                          )
                        : "—"}
                    </p>
                  </div>
                </div>

                {getUniqueValidTraders(selectedImport) === null && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    {t("details.unique_traders_not_available")}
                  </p>
                )}
              </div>

              {/* Processing statistics */}
              <div className="border-t pt-4">
                <h3 className="mb-3 text-sm font-semibold">
                  {t("details.processing_results")}
                </h3>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("details.total")}
                    </p>

                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {number(getTotalRows(selectedImport))}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("details.successful")}
                    </p>

                    <p className="mt-1 text-lg font-semibold tabular-nums text-green-600">
                      {number(getSuccessfulRows(selectedImport))}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("details.failed")}
                    </p>

                    <p className="mt-1 text-lg font-semibold tabular-nums text-red-600">
                      {number(getFailedRows(selectedImport))}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("details.skipped")}
                    </p>

                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {number(getSkippedRows(selectedImport))}
                    </p>
                  </div>
                </div>

                {getPendingRows(selectedImport) > 0 && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    {t("details.pending_message", {
                      count: number(getPendingRows(selectedImport)),
                    })}
                  </p>
                )}
              </div>

              {/* Status messages */}
              {selectedImport.status === "VALIDATING" && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/20 dark:text-blue-300">
                  {t("messages.validating")}
                </div>
              )}

              {selectedImport.status === "PROCESSING" && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/20 dark:text-blue-300">
                  {t("messages.processing")}
                </div>
              )}

              {selectedImport.status === "COMPLETED" && (
                <div className="rounded-lg border border-green-200 bg-green-50/60 p-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/20 dark:text-green-300">
                  {t("messages.completed")}
                </div>
              )}

              {selectedImport.status === "FAILED" && (
                <div className="rounded-lg border border-red-200 bg-red-50/60 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/20 dark:text-red-300">
                  <p className="font-medium">
                    {t("messages.failed_title")}
                  </p>

                  <p className="mt-1">
                    {selectedImport.error_message ??
                      t("messages.failed_fallback")}
                  </p>
                </div>
              )}

              {selectedImport.status === "CANCELLED" && (
                <div className="rounded-lg border bg-muted/50 p-3 text-sm text-muted-foreground">
                  {t("messages.cancelled")}
                </div>
              )}

              {/* Payment import explanation */}
              {selectedImport.import_type === "PAID" && (
                <div className="rounded-lg border p-3 text-sm text-muted-foreground">
                  {t("messages.paid_import")}
                </div>
              )}

              {selectedImport.import_type === "UNPAID" && (
                <div className="rounded-lg border p-3 text-sm text-muted-foreground">
                  {t("messages.unpaid_import")}
                </div>
              )}

              {/* Additional error information */}
              {selectedImport.error_message &&
                selectedImport.status !== "FAILED" && (
                  <div className="rounded-lg border p-3 text-sm text-muted-foreground">
                    {selectedImport.error_message}
                  </div>
                )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDetailsOpen(false)}
            >
              {t("actions.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Protected Imports Page                                                     */
/* -------------------------------------------------------------------------- */

export default function ImportsPage() {
  return (
    <ProtectedRoute resource="imports" action="view">
      <ImportsPageContent />
    </ProtectedRoute>
  );
}