
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SummaryGridProps {
  children: ReactNode;
  columns?: 1 | 2 | 3 | 4|5;
  className?: string;
}

const columnClasses: Record<NonNullable<SummaryGridProps["columns"]>, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
  5: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-5",

};

export function SummaryGrid({
  children,
  columns = 4,
  className,
}: SummaryGridProps) {
  return (
    <div
      className={cn(
        "grid gap-4",
        columnClasses[columns],
        className,
      )}
    >
      {children}
    </div>
  );
}
