
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Users,
  Building2,
  MapPin,
  Hash,
  RefreshCw,
  AlertCircle,
  Loader2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  DataTable,
  DataTableToolbar,
  type DataTableColumn,
} from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

import type { AnnualPeriod } from "@/types/annual-period";
import type {
  AnnualTrader,
  AnnualTraderDetails,
  PaymentStatus,
  RenewalStatus,
} from "@/types/annual-trader";

import { AnnualPeriodSelect } from "@/components/input/AnnualPeriodSelect";
import {
  useAnnualTrader,
  useAnnualTraders,
} from "@/hooks/use-annual-traders";

// ======================================================
// CONSTANTS
// ======================================================

type RenewalStatusFilter = "ALL" | RenewalStatus;

const PAGE_SIZE_OPTIONS = ["10", "20", "50", "100"];

// ======================================================
// HELPERS
// ======================================================

function formatNumber(value: number | undefined | null): string {
  return new Intl.NumberFormat("en-US").format(value ?? 0);
}

function getInitials(name: string | null | undefined): string {
  if (!name?.trim()) {
    return "TR";
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function getLocation(
  license: AnnualTraderDetails["licenses"][number],
): string {
  return [
    license.city,
    license.subcity,
    license.wereda ? `Wereda ${license.wereda}` : null,
  ]
    .filter(Boolean)
    .join(", ");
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

// ======================================================
// STATUS BADGE
// ======================================================

function StatusBadge({ status }: { status: RenewalStatus }) {
  if (status === "RENEWED") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-green-200 bg-green-50 px-2.5 py-1 font-medium text-green-700 hover:bg-green-50"
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        Renewed
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="gap-1 border-amber-200 bg-amber-50 px-2.5 py-1 font-medium text-amber-700 hover:bg-amber-50"
    >
      <Clock className="h-3.5 w-3.5" />
      Not renewed
    </Badge>
  );
}

// ======================================================
// SUMMARY CARD
// ======================================================

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  iconClassName,
}: {
  title: string;
  value: number;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
}) {
  return (
    <Card className="shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="flex items-center justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
            {formatNumber(value)}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            {description}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${iconClassName}`}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}

// ======================================================
// ERROR STATE
// ======================================================

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
      <div className="rounded-full bg-destructive/10 p-3 text-destructive">
        <AlertCircle className="h-6 w-6" />
      </div>

      <div>
        <p className="font-medium">
          Unable to load annual traders
        </p>

        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          {message}
        </p>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRetry}
      >
        <RefreshCw className="mr-2 h-4 w-4" />
        Try again
      </Button>
    </div>
  );
}

// ======================================================
// PAGE
// ======================================================

export default function AnnualTradersPage() {
  // ====================================================
  // FILTER STATE
  // ====================================================

  const [search, setSearch] = useState("");

  const [status, setStatus] =
    useState<RenewalStatusFilter>("ALL");

  const [periodId, setPeriodId] = useState<string | null>(null);

  const [selectedPeriod, setSelectedPeriod] =
    useState<AnnualPeriod | null>(null);

  const [minLicenses, setMinLicenses] = useState("");
  const [maxLicenses, setMaxLicenses] = useState("");

  const [pageSize, setPageSize] = useState("10");

  // ====================================================
  // CURSOR PAGINATION STATE
  // ====================================================

  const [cursorHistory, setCursorHistory] = useState<
    Array<string | undefined>
  >([undefined]);

  const [cursorIndex, setCursorIndex] = useState(0);

  const currentCursor = cursorHistory[cursorIndex];

  const numericPageSize = Number(pageSize);

  // ====================================================
  // DETAILS STATE
  // ====================================================

  const [selectedTrader, setSelectedTrader] =
    useState<AnnualTrader | null>(null);

  // ====================================================
  // FILTER VALIDATION
  // ====================================================

  const minValue =
    minLicenses.trim() === ""
      ? undefined
      : Number(minLicenses);

  const maxValue =
    maxLicenses.trim() === ""
      ? undefined
      : Number(maxLicenses);

  const invalidLicenseRange =
    (minValue !== undefined &&
      (!Number.isInteger(minValue) || minValue < 0)) ||
    (maxValue !== undefined &&
      (!Number.isInteger(maxValue) || maxValue < 0)) ||
    (minValue !== undefined &&
      maxValue !== undefined &&
      minValue > maxValue);

  // ====================================================
  // CURSOR RESET
  // ====================================================

  function resetCursor() {
    setCursorHistory([undefined]);
    setCursorIndex(0);
  }

  // ====================================================
  // READ INITIAL URL SEARCH
  // ====================================================

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const initialSearch = (
      params.get("tin") ??
      params.get("search") ??
      ""
    ).trim();

    if (initialSearch) {
      setSearch(initialSearch);
    }
  }, []);

  // ====================================================
  // PERIOD SELECTION
  // ====================================================

  function handlePeriodChange(
    selectedId: string,
    selected: AnnualPeriod,
  ) {
    setPeriodId(selectedId);
    setSelectedPeriod(selected);
    resetCursor();
    setSelectedTrader(null);
  }

  // ====================================================
  // SEARCH
  // ====================================================

  function handleSearchChange(value: string) {
    setSearch(value);
    resetCursor();
  }

  // ====================================================
  // RENEWAL STATUS FILTER
  // ====================================================

  function handleStatusChange(value: string) {
    if (
      value !== "ALL" &&
      value !== "RENEWED" &&
      value !== "NOT_RENEWED"
    ) {
      return;
    }

    setStatus(value);
    resetCursor();
  }

  // ====================================================
  // LICENSE COUNT FILTERS
  // ====================================================

  function handleMinLicensesChange(value: string) {
    setMinLicenses(value);
    resetCursor();
  }

  function handleMaxLicensesChange(value: string) {
    setMaxLicenses(value);
    resetCursor();
  }

  // ====================================================
  // PAGE SIZE
  // ====================================================

  function handlePageSizeChange(value: string | null) {
    if (!value || !PAGE_SIZE_OPTIONS.includes(value)) {
      return;
    }

    setPageSize(value);
    resetCursor();
  }

  // ====================================================
  // API FILTERS
  // ====================================================

  const apiFilters = useMemo(
    () => ({
      annual_period_id: periodId ?? undefined,

      search: search.trim() || undefined,

      payment_status:
        status === "ALL"
          ? undefined
          : (status === "RENEWED"
              ? "PAID"
              : "UNPAID") as PaymentStatus,

      min_license_count: minValue,
      max_license_count: maxValue,

      per_page: numericPageSize,

      cursor: currentCursor,
    }),
    [
      periodId,
      search,
      status,
      minValue,
      maxValue,
      numericPageSize,
      currentCursor,
    ],
  );

  // ====================================================
  // ANNUAL TRADERS QUERY
  // ====================================================

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useAnnualTraders(apiFilters, {
    enabled: Boolean(periodId) && !invalidLicenseRange,
  });

  const traders = data?.data ?? [];

  // Summary and pagination are nested inside API meta.
  const summary = data?.meta?.summary;

  const pagination = data?.meta?.pagination;

  // ====================================================
  // CURSOR NAVIGATION
  // ====================================================

  const nextCursor = pagination?.next_cursor ?? null;

  function handleNextPage() {
    if (!nextCursor || isFetching) {
      return;
    }

    setCursorHistory((previous) => {
      const next = previous.slice(0, cursorIndex + 1);

      next.push(nextCursor);

      return next;
    });

    setCursorIndex((previous) => previous + 1);
  }

  function handlePreviousPage() {
    if (cursorIndex <= 0 || isFetching) {
      return;
    }

    setCursorIndex((previous) => previous - 1);
  }

  // ====================================================
  // RESET FILTERS
  // ====================================================

  function resetFilters() {
    setSearch("");
    setStatus("ALL");
    setMinLicenses("");
    setMaxLicenses("");

    resetCursor();

    const url = new URL(window.location.href);

    url.searchParams.delete("tin");
    url.searchParams.delete("search");

    window.history.replaceState({}, "", url.toString());
  }

  const hasFilters =
    search.trim() !== "" ||
    status !== "ALL" ||
    minLicenses !== "" ||
    maxLicenses !== "";

  // ====================================================
  // TOOLBAR FILTERS
  // ====================================================

  const toolbarFilters = useMemo(
    () => [
      {
        id: "renewal_status",
        label: "Renewal Status",
        value: status,
        options: [
          { label: "All statuses", value: "ALL" },
          { label: "Renewed", value: "RENEWED" },
          { label: "Not renewed", value: "NOT_RENEWED" },
        ],
        onChange: handleStatusChange,
      },
    ],
    [status],
  );

  // ====================================================
  // TABLE COLUMNS
  // ====================================================

  const columns = useMemo<DataTableColumn<AnnualTrader>[]>(
    () => [
      {
        id: "number",
        header: "No.",
        rowNumber: true,
        headerClassName: "w-16 text-center",
        className: "w-16 text-center",
      },
      {
        id: "trader",
        header: "Trader",
        headerClassName: "min-w-[190px]",
        className: "min-w-[190px]",
        cell: (trader) => (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {getInitials(trader.owner_name)}
            </div>

            <div className="min-w-0">
              <p className="truncate font-medium">
                {trader.owner_name || "Unnamed trader"}
              </p>

              <p className="text-xs text-muted-foreground">
                Trader
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "tin",
        header: "TIN",
        accessor: "tin",
        headerClassName: "min-w-[130px]",
        className: "font-mono text-sm",
      },
      {
        id: "phone",
        header: "Phone Number",
        accessor: "phone_number",
        headerClassName: "min-w-[130px]",
        className: "text-sm",
        cell: (trader) => trader.phone_number || "—",
      },
      {
        id: "totalLicenses",
        header: "Total Licenses",
        headerClassName: "text-center",
        className: "text-center",
        cell: (trader) => (
          <Badge
            variant="secondary"
            className="min-w-8 justify-center font-semibold tabular-nums"
          >
            {formatNumber(trader.license_count)}
          </Badge>
        ),
      },
      {
        id: "renewed",
        header: "Renewed",
        headerClassName: "text-center",
        className: "text-center",
        cell: (trader) => (
          <span className="font-semibold tabular-nums text-green-700">
            {formatNumber(trader.renewed_license_count)}
          </span>
        ),
      },
      {
        id: "notRenewed",
        header: "Not Renewed",
        headerClassName: "text-center",
        className: "text-center",
        cell: (trader) => (
          <span className="font-semibold tabular-nums text-amber-700">
            {formatNumber(trader.not_renewed_license_count)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Action",
        headerClassName: "pr-5 text-right",
        className: "pr-5 text-right",
        cell: (trader) => (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8"
            onClick={() => setSelectedTrader(trader)}
          >
            <Eye className="mr-2 h-3.5 w-3.5" />
            Details
          </Button>
        ),
      },
    ],
    [],
  );

  // ====================================================
  // DETAILS QUERY
  // ====================================================

  const {
    data: detailsResponse,
    isLoading: isDetailsLoading,
    isError: isDetailsError,
    error: detailsError,
    refetch: refetchDetails,
  } = useAnnualTrader(selectedTrader?.id ?? "", {
    enabled: Boolean(selectedTrader?.id),
  });

  const traderDetails = detailsResponse?.data ?? null;

  const selectedRenewedCount =
    traderDetails?.renewed_license_count ?? 0;

  const selectedNotRenewedCount =
    traderDetails?.not_renewed_license_count ?? 0;

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div className="space-y-6 p-4 md:p-6 lg:p-8">
      {/* PAGE HEADER */}
      <PageHeader
        title="Annual Traders"
        description="Manage traders, business licenses and annual renewal records."
        actions={
          <div className="w-full sm:w-[260px]">
            <AnnualPeriodSelect
              value={periodId}
              onChange={handlePeriodChange}
            />
          </div>
        }
      />

      {/* SELECTED PERIOD */}
      {selectedPeriod && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <FileText className="h-4 w-4" />

          Selected annual period:

          <span className="font-semibold text-foreground">
            {selectedPeriod.name}
          </span>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Traders"
          value={summary?.total_traders ?? 0}
          description="Annual trader registrations"
          icon={Users}
          iconClassName="bg-blue-50 text-blue-600"
        />

        <SummaryCard
          title="Total Licenses"
          value={summary?.total_licenses ?? 0}
          description="Registered business licenses"
          icon={FileText}
          iconClassName="bg-indigo-50 text-indigo-600"
        />

        <SummaryCard
          title="Renewed Licenses"
          value={summary?.renewed_licenses ?? 0}
          description="Successfully renewed licenses"
          icon={CheckCircle2}
          iconClassName="bg-green-50 text-green-600"
        />

        <SummaryCard
          title="Not Renewed Licenses"
          value={summary?.not_renewed_licenses ?? 0}
          description="Licenses awaiting renewal"
          icon={Clock}
          iconClassName="bg-amber-50 text-amber-600"
        />
      </div>

      {/* TRADERS TABLE */}
      <Card className="overflow-hidden shadow-sm">
        <CardHeader className="space-y-4 border-b bg-muted/10 px-5 py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">
                  Traders
                </CardTitle>

                {periodId && (
                  <Badge variant="secondary">
                    {formatNumber(summary?.total_traders ?? 0)}
                  </Badge>
                )}
              </div>

              <p className="mt-1 text-sm text-muted-foreground">
                View traders and their individual business licenses.
              </p>
            </div>

            {isFetching && periodId && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating records...
              </div>
            )}
          </div>

          {/* SEARCH AND FILTER TOOLBAR */}
          <DataTableToolbar
            searchValue={search}
            onSearchChange={handleSearchChange}
            searchPlaceholder="Search TIN, owner, business or license..."
            filters={toolbarFilters}
          />

          {/* LICENSE COUNT RANGE */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="min-licenses"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Minimum licenses
                </label>

                <Input
                  id="min-licenses"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="No minimum"
                  value={minLicenses}
                  onChange={(event) =>
                    handleMinLicensesChange(event.target.value)
                  }
                  className="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="max-licenses"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Maximum licenses
                </label>

                <Input
                  id="max-licenses"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="No maximum"
                  value={maxLicenses}
                  onChange={(event) =>
                    handleMaxLicensesChange(event.target.value)
                  }
                  className="h-9"
                />
              </div>
            </div>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-9 shrink-0 gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset filters
              </Button>
            )}
          </div>

          {invalidLicenseRange && (
            <p className="text-xs font-medium text-destructive">
              Enter valid non-negative whole numbers. Minimum license
              count cannot be greater than maximum license count.
            </p>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {/* NO PERIOD SELECTED */}
          {!periodId ? (
            <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
              <FileText className="h-9 w-9 text-muted-foreground" />

              <p className="mt-3 font-medium">
                Select an annual period
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Choose an annual period to view its registered traders.
              </p>
            </div>
          ) : invalidLicenseRange ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Correct the license count range to see results.
            </div>
          ) : isError ? (
            <ErrorState
              message={getErrorMessage(
                error,
                "An unexpected error occurred.",
              )}
              onRetry={() => refetch()}
            />
          ) : isLoading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading annual traders...
            </div>
          ) : (
            <>
              <DataTable
                data={traders}
                columns={columns}
                getRowId={(trader) => trader.id}
                rowNumberStart={0}
                emptyTitle="No traders found"
                emptyDescription="No annual traders match your search or filters."
              />

              {/* CURSOR PAGINATION */}
              <div className="flex flex-col gap-4 border-t bg-muted/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-muted-foreground">
                  Showing{" "}
                  <span className="font-medium text-foreground">
                    {formatNumber(traders.length)}
                  </span>{" "}
                  records on this page

                  <span className="ml-2 text-xs">
                    (Page {cursorIndex + 1})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Rows per page
                  </span>

                  <Select
                    value={pageSize}
                    onValueChange={handlePageSizeChange}
                  >
                    <SelectTrigger className="h-8 w-[76px]">
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                      {PAGE_SIZE_OPTIONS.map((size) => (
                        <SelectItem key={size} value={size}>
                          {size}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="mx-1 h-5 w-px bg-border" />

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8"
                    disabled={cursorIndex === 0 || isFetching}
                    onClick={handlePreviousPage}
                  >
                    Previous
                  </Button>

                  <span className="min-w-[70px] text-center text-sm font-medium tabular-nums">
                    {cursorIndex + 1}
                  </span>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8"
                    disabled={!nextCursor || isFetching}
                    onClick={handleNextPage}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* TRADER DETAILS SHEET */}
      <Sheet
        open={Boolean(selectedTrader)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTrader(null);
          }
        }}
      >
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
        >
          {selectedTrader && (
            <>
              {/* SHEET HEADER */}
              <SheetHeader className="border-b px-6 py-5 pr-12 text-left">
                <SheetTitle className="text-xl">
                  Trader Details
                </SheetTitle>

                <SheetDescription>
                  Trader information and registered business licenses.
                </SheetDescription>
              </SheetHeader>

              {/* SCROLLABLE CONTENT */}
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                {/* TRADER INFORMATION */}
                <div className="rounded-xl border bg-muted/20 p-4">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                      {getInitials(selectedTrader.owner_name)}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {selectedTrader.owner_name || "Unnamed trader"}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        Trader information
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        TIN
                      </p>

                      <p className="mt-1 break-all font-mono text-sm font-medium">
                        {selectedTrader.tin}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Phone Number
                      </p>

                      <p className="mt-1 text-sm font-medium">
                        {selectedTrader.phone_number || "—"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* DETAILS LOADING */}
                {isDetailsLoading && (
                  <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Loading license details...
                  </div>
                )}

                {/* DETAILS ERROR */}
                {isDetailsError && (
                  <div className="rounded-xl border border-destructive/30 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-destructive">
                      <AlertCircle className="h-4 w-4" />
                      Unable to load license details
                    </div>

                    <p className="mt-2 text-sm text-muted-foreground">
                      {getErrorMessage(
                        detailsError,
                        "An unexpected error occurred.",
                      )}
                    </p>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => refetchDetails()}
                    >
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Try again
                    </Button>
                  </div>
                )}

                {/* LICENSE DETAILS */}
                {traderDetails && (
                  <>
                    {/* LICENSE SUMMARY */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      <div className="rounded-lg border p-3">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Building2 className="h-4 w-4 shrink-0" />
                          <p className="text-xs">Total</p>
                        </div>

                        <p className="mt-2 text-xl font-bold tabular-nums">
                          {formatNumber(traderDetails.license_count)}
                        </p>
                      </div>

                      <div className="rounded-lg border border-green-200 bg-green-50/50 p-3">
                        <div className="flex items-center gap-2 text-green-700">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <p className="text-xs">Renewed</p>
                        </div>

                        <p className="mt-2 text-xl font-bold tabular-nums text-green-700">
                          {formatNumber(selectedRenewedCount)}
                        </p>
                      </div>

                      <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                        <div className="flex items-center gap-2 text-amber-700">
                          <Clock className="h-4 w-4 shrink-0" />
                          <p className="text-xs">Not Renewed</p>
                        </div>

                        <p className="mt-2 text-xl font-bold tabular-nums text-amber-700">
                          {formatNumber(selectedNotRenewedCount)}
                        </p>
                      </div>
                    </div>

                    {/* LICENSE LIST */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h3 className="font-semibold">
                            Business Licenses
                          </h3>

                          <p className="text-xs text-muted-foreground">
                            Individual license renewal records
                          </p>
                        </div>

                        <Badge variant="outline">
                          {traderDetails.licenses.length} licenses
                        </Badge>
                      </div>

                      {traderDetails.licenses.length === 0 ? (
                        <div className="rounded-xl border border-dashed px-4 py-10 text-center">
                          <FileText className="mx-auto h-8 w-8 text-muted-foreground" />

                          <p className="mt-3 text-sm font-medium">
                            No business licenses found
                          </p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            This trader has no licenses registered for this period.
                          </p>
                        </div>
                      ) : (
                        traderDetails.licenses.map((license, index) => (
                          <div
                            key={license.id}
                            className="rounded-xl border p-4 transition-colors hover:bg-muted/20"
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div className="flex min-w-0 gap-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground">
                                  {index + 1}
                                </div>

                                <div className="min-w-0">
                                  <p className="break-words font-semibold">
                                    {license.business_name ||
                                      "Unnamed business"}
                                  </p>

                                  <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <Hash className="h-3 w-3 shrink-0" />

                                    <span className="break-all">
                                      {license.license_number || "—"}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <StatusBadge
                                status={license.renewal_status}
                              />
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1.5">
                                <MapPin className="h-4 w-4 shrink-0" />

                                {getLocation(license) ||
                                  "Location unavailable"}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* FIXED SHEET FOOTER */}
              <div className="flex justify-end border-t bg-background px-6 py-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedTrader(null)}
                >
                  Close
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
