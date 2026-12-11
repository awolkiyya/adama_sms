
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SummaryCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: LucideIcon;
  iconClassName?: string;
  className?: string;
}

export function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  iconClassName,
  className,
}: SummaryCardProps) {
  return (
    <div
      className={cn(
        "min-w-0 border p-4 transition-colors sm:p-5",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="truncate text-sm font-medium text-muted-foreground">
            {title}
          </p>

          <p className="break-words text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {value}
          </p>
        </div>

        {Icon && (
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground",
              iconClassName,
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
          </div>
        )}
      </div>

      {description && (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}
