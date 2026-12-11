"use client";

import { useTranslations } from "next-intl";

import { AnnualPeriodSelect } from "../input/AnnualPeriodSelect";

interface DashboardHeaderProps {
  selectedPeriodId: string | null;
  onPeriodChange: (periodId: string) => void;
  isLoading?: boolean;
}

export function DashboardHeader({
  selectedPeriodId,
  onPeriodChange,
  isLoading = false,
}: DashboardHeaderProps) {
  const t = useTranslations("dashboard");

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("title")}
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <div className="w-full sm:w-auto">
        <AnnualPeriodSelect
          value={selectedPeriodId}
          onChange={onPeriodChange}
          disabled={isLoading}
        />
      </div>
    </div>
  );
}