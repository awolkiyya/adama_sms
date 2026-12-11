
"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { EmptyState } from "../empty-state";

export type SortDirection = "asc" | "desc";

export interface DataTableColumn<T> {
  id: string;
  header: ReactNode;

  // Display a model field.
  accessor?: keyof T;

  // Custom cell rendering.
  cell?: (row: T, index: number) => ReactNode;

  // Column styling.
  className?: string;
  headerClassName?: string;

  // Responsive visibility.
  hiddenOnMobile?: boolean;

  // Automatically generate row numbers.
  rowNumber?: boolean;

  // Identify an actions column.
  actions?: boolean;

  // Prevent clicks in this column from triggering row clicks.
  stopRowClick?: boolean;

  // Enable sorting for this column.
  sortable?: boolean;

  // Custom value used for sorting.
  sortValue?: (
    row: T,
  ) => string | number | Date | null | undefined;

  // Custom comparison function.
  sortComparator?: (a: T, b: T) => number;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string | number;

  // Empty state.
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;

  // Loading state.
  isLoading?: boolean;
  loadingRows?: number;

  // Row interaction.
  onRowClick?: (row: T) => void;

  // Number of records before the current page.
  rowNumberStart?: number;

  // Additional styling.
  className?: string;

  // Initial sorting.
  defaultSort?: {
    columnId: string;
    direction: SortDirection;
  };

  // Controlled sorting.
  sortColumn?: string;
  sortDirection?: SortDirection;
  onSortChange?: (
    columnId: string,
    direction: SortDirection,
  ) => void;
}

// Get the value used for sorting.
function getSortValue<T>(
  column: DataTableColumn<T>,
  row: T,
): unknown {
  if (column.sortValue) {
    return column.sortValue(row);
  }

  if (column.accessor) {
    return row[column.accessor];
  }

  return undefined;
}

// Compare different data types.
function compareValues(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;

  const valueA = a instanceof Date ? a.getTime() : a;
  const valueB = b instanceof Date ? b.getTime() : b;

  if (
    typeof valueA === "number" &&
    typeof valueB === "number"
  ) {
    return valueA - valueB;
  }

  if (
    typeof valueA === "boolean" &&
    typeof valueB === "boolean"
  ) {
    return Number(valueA) - Number(valueB);
  }

  return String(valueA).localeCompare(
    String(valueB),
    undefined,
    {
      numeric: true,
      sensitivity: "base",
    },
  );
}

export function DataTable<T>({
  data,
  columns,
  getRowId,
  emptyTitle = "No records found",
  emptyDescription = "There are no records to display.",
  emptyAction,
  isLoading = false,
  loadingRows = 5,
  onRowClick,
  rowNumberStart = 0,
  className,
  defaultSort,
  sortColumn: controlledSortColumn,
  sortDirection: controlledSortDirection,
  onSortChange,
}: DataTableProps<T>) {
  // Internal sorting state.
  const [internalSortColumn, setInternalSortColumn] =
    useState(defaultSort?.columnId ?? "");

  const [internalSortDirection, setInternalSortDirection] =
    useState<SortDirection>(
      defaultSort?.direction ?? "asc",
    );

  // Determine whether sorting is controlled externally.
  const isControlled = controlledSortColumn !== undefined;

  const activeSortColumn = isControlled
    ? controlledSortColumn
    : internalSortColumn;

  const activeSortDirection = isControlled
    ? controlledSortDirection ?? "asc"
    : internalSortDirection;

  // Handle column header clicks.
  const handleSort = (column: DataTableColumn<T>) => {
    if (!column.sortable) return;

    const nextDirection: SortDirection =
      activeSortColumn === column.id &&
      activeSortDirection === "asc"
        ? "desc"
        : "asc";

    if (!isControlled) {
      setInternalSortColumn(column.id);
      setInternalSortDirection(nextDirection);
    }

    onSortChange?.(column.id, nextDirection);
  };

  // Sort data before rendering.
  const sortedData = useMemo(() => {
    if (!activeSortColumn) {
      return data;
    }

    const column = columns.find(
      (item) => item.id === activeSortColumn,
    );

    if (!column?.sortable) {
      return data;
    }

    return [...data].sort((a, b) => {
      // Custom comparator takes priority.
      if (column.sortComparator) {
        const result = column.sortComparator(a, b);

        if (result === 0) return 0;

        return activeSortDirection === "asc"
          ? result
          : -result;
      }

      const aValue = getSortValue(column, a);
      const bValue = getSortValue(column, b);

      // Keep empty values at the bottom in both directions.
      if (aValue == null && bValue == null) return 0;
      if (aValue == null) return 1;
      if (bValue == null) return -1;

      const result = compareValues(aValue, bValue);

      return activeSortDirection === "asc"
        ? result
        : -result;
    });
  }, [
    data,
    columns,
    activeSortColumn,
    activeSortDirection,
  ]);

  // Render table cell content.
  const renderCell = (
    column: DataTableColumn<T>,
    row: T,
    rowIndex: number,
  ): ReactNode => {
    if (column.rowNumber) {
      return rowNumberStart + rowIndex + 1;
    }

    if (column.cell) {
      return column.cell(row, rowIndex);
    }

    if (column.accessor) {
      return String(row[column.accessor] ?? "—");
    }

    return null;
  };

  // Shared table styles.
  const tableWrapperClass = cn(
    "w-full overflow-hidden bg-background",
    className,
  );

  // Shared header renderer.
  const renderTableHeader = () => (
    <thead className="border-b bg-muted/40">
      <tr>
        {columns.map((column) => {
          const isSorted = activeSortColumn === column.id;

          const headerLabel =
            typeof column.header === "string"
              ? column.header
              : column.id;

          const nextSortDirection =
            isSorted && activeSortDirection === "asc"
              ? "descending"
              : "ascending";

          return (
            <th
              key={column.id}
              scope="col"
              aria-sort={
                isSorted
                  ? activeSortDirection === "asc"
                    ? "ascending"
                    : "descending"
                  : "none"
              }
              className={cn(
                "h-11 whitespace-nowrap px-4 text-left align-middle font-medium text-muted-foreground",
                column.headerClassName,
                column.hiddenOnMobile &&
                  "hidden md:table-cell",
              )}
            >
              {column.sortable ? (
                <button
                  type="button"
                  onClick={() => handleSort(column)}
                  aria-label={`Sort by ${headerLabel}, ${nextSortDirection}`}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSorted && "text-foreground",
                  )}
                >
                  <span>{column.header}</span>

                  {isSorted ? (
                    activeSortDirection === "asc" ? (
                      <ArrowUp className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <ArrowDown className="h-3.5 w-3.5 shrink-0" />
                    )
                  ) : (
                    <ArrowUpDown className="h-3.5 w-3.5 shrink-0 opacity-40" />
                  )}
                </button>
              ) : (
                column.header
              )}
            </th>
          );
        })}
      </tr>
    </thead>
  );

  // Loading state.
  if (isLoading) {
    return (
      <div className={tableWrapperClass}>
        <div className="overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            {renderTableHeader()}

            <tbody>
              {Array.from({ length: loadingRows }).map(
                (_, rowIndex) => (
                  <tr
                    key={rowIndex}
                    className="border-b last:border-0"
                  >
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={cn(
                          "p-4 align-middle",
                          column.className,
                          column.hiddenOnMobile &&
                            "hidden md:table-cell",
                        )}
                      >
                        <div
                          className={cn(
                            "h-4 animate-pulse rounded bg-muted",
                            column.rowNumber
                              ? "mx-auto w-5"
                              : column.actions
                                ? "ml-auto w-8"
                                : "w-3/4",
                          )}
                        />
                      </td>
                    ))}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Empty state.
  if (sortedData.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  // Table content.
  return (
    <div className={tableWrapperClass}>
      <div className="overflow-x-auto">
        <table className="w-full caption-bottom text-sm">
          {renderTableHeader()}

          <tbody>
            {sortedData.map((row, rowIndex) => (
              <tr
                key={getRowId(row)}
                onClick={
                  onRowClick
                    ? () => onRowClick(row)
                    : undefined
                }
                className={cn(
                  "border-b transition-colors last:border-0 hover:bg-muted/30",
                  onRowClick && "cursor-pointer",
                )}
              >
                {columns.map((column) => (
                  <td
                    key={column.id}
                    onClick={
                      column.stopRowClick || column.actions
                        ? (event) => event.stopPropagation()
                        : undefined
                    }
                    className={cn(
                      "p-4 align-middle",
                      column.className,
                      column.hiddenOnMobile &&
                        "hidden md:table-cell",
                    )}
                  >
                    {renderCell(column, row, rowIndex)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
