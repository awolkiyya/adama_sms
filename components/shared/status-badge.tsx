
import { cn } from "@/lib/utils";

type StatusBadgeProps = {
  status: string;
  className?: string;
};

const statusStyles: Record<string, string> = {
  ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-700",
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-700",
  SUCCESS: "border-emerald-200 bg-emerald-50 text-emerald-700",
  SENT: "border-emerald-200 bg-emerald-50 text-emerald-700",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700",

  UNPAID: "border-amber-200 bg-amber-50 text-amber-700",
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  UNKNOWN: "border-amber-200 bg-amber-50 text-amber-700",
  UPCOMING: "border-amber-200 bg-amber-50 text-amber-700",

  FAILED: "border-red-200 bg-red-50 text-red-700",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
  CANCELLED: "border-red-200 bg-red-50 text-red-700",
  EXPIRED: "border-red-200 bg-red-50 text-red-700",

  CLOSED: "border-slate-200 bg-slate-100 text-slate-700",
  ARCHIVED: "border-slate-200 bg-slate-100 text-slate-700",
  REMOVED: "border-slate-200 bg-slate-100 text-slate-700",

  PROCESSING: "border-blue-200 bg-blue-50 text-blue-700",
  DRAFT: "border-blue-200 bg-blue-50 text-blue-700",
  VERIFIED: "border-blue-200 bg-blue-50 text-blue-700",
};

export function StatusBadge({
  status,
  className,
}: StatusBadgeProps) {
  const normalizedStatus = status.trim().toUpperCase();

  const label = normalizedStatus
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());

  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium",
        statusStyles[normalizedStatus] ??
          "border-muted bg-muted text-muted-foreground",
        className,
      )}
    >
      {label}
    </span>
  );
}
