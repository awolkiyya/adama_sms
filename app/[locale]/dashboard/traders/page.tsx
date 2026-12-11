
"use client";

import { useMemo, useState } from "react";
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
} from "lucide-react";

import {
  DataTable,
  DataTablePagination,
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

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

const LOCALE_MAP: Record<string, string> = {
  en: "en-GB",
  am: "am-ET",
  or: "om-ET",
};

// Format date without UTC timezone shifting.
function formatDate(
  value: string | null,
  locale: string,
): string {
  if (!value) {
    return "—";
  }

  const datePart = value.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);

  if (!match) {
    return "—";
  }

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
  if (!name?.trim()) {
    return "—";
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

// Reusable detail row.
function DetailItem({
  icon: Icon,
  label,
  value,
  mono = false,
}: {
  icon: React.ElementType;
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

// Main Traders content.
function TradersPageContent() {
  const t = useTranslations("traders");
  const locale = useLocale();

  const dateLocale = LOCALE_MAP[locale] ?? "en-GB";

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selected trader for the details dialog.
  const [selectedTrader, setSelectedTrader] =
    useState<Trader | null>(null);

  const filters = useMemo<TraderFilters>(
    () => ({
      search: search.trim() || undefined,
      page: currentPage,
      per_page: pageSize,
      sort_by: "created_at",
      sort_direction: "desc",
    }),
    [search, currentPage, pageSize],
  );

  // Fetch traders from Laravel API.
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useTraders(filters);

  const traders = data?.data ?? [];
  const pagination = data?.meta;

  const totalRecords = pagination?.total ?? 0;
  const totalPages = pagination?.last_page ?? 1;

  // Open trader details dialog.
  const handleViewTrader = (trader: Trader) => {
    setSelectedTrader(trader);
  };

  // Close trader details dialog.
  const handleCloseDetails = () => {
    setSelectedTrader(null);
  };

  // Table columns.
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
      sortable: true,
      sortValue: (trader) => trader.owner_name ?? "",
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
      sortable: true,
      className: "min-w-[130px] font-mono text-sm",
    },
    {
      id: "business_name",
      header: t("columns.business_name"),
      accessor: "business_name",
      sortable: true,
      className: "min-w-[200px] text-sm",
    },
    {
      id: "phone_number",
      header: t("columns.phone_number"),
      accessor: "phone_number",
      sortable: true,
      className: "min-w-[140px] text-sm text-muted-foreground",
    },
    {
      id: "last_imported_at",
      header: t("columns.last_imported"),
      sortable: true,
      sortValue: (trader) => {
        if (!trader.last_imported_at) {
          return null;
        }

        const timestamp = new Date(
          trader.last_imported_at,
        ).getTime();

        return Number.isNaN(timestamp) ? null : timestamp;
      },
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

  const hasActiveFilters = search.trim() !== "";

  // Reset search.
  const handleResetFilters = () => {
    setSearch("");
    setCurrentPage(1);
  };

  // Handle page changes.
  const handlePageChange = (page: number) => {
    setCurrentPage(
      Math.min(Math.max(page, 1), totalPages),
    );
  };

  // Handle page size changes.
  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  // Calculate row numbering.
  const rowNumberStart =
    ((pagination?.current_page ?? currentPage) - 1) *
    (pagination?.per_page ?? pageSize);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6">
      {/* Page Header */}
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="size-4" />

            <span>
              {formatNumber(
                pagination?.summary.total_traders ?? totalRecords,
                dateLocale,
              )}{" "}
              {t("registered_traders")}
            </span>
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
                  {formatNumber(totalRecords, dateLocale)}{" "}
                  {t("matching_records")}
                </span>
              </div>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              {t("search_description")}
            </p>
          </div>

          <DataTableToolbar
            searchValue={search}
            onSearchChange={(value) => {
              setSearch(value);
              setCurrentPage(1);
            }}
            searchPlaceholder={t("search_placeholder")}
            onReset={
              hasActiveFilters
                ? handleResetFilters
                : undefined
            }
          />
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

            {/* Server-side Pagination */}
            <DataTablePagination
              page={pagination?.current_page ?? currentPage}
              pageSize={pagination?.per_page ?? pageSize}
              totalItems={totalRecords}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
            />
          </>
        )}
      </section>

      {/* Trader Details Dialog */}
      <Dialog
        open={selectedTrader !== null}
        onOpenChange={(open) => {
          if (!open) {
            handleCloseDetails();
          }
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

// Protect the complete Traders page.
export default function TradersPage() {
  return (
    <ProtectedRoute
      resource="traders"
      action="view"
    >
      <TradersPageContent />
    </ProtectedRoute>
  );
}
