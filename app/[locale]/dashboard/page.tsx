
"use client";

import { useCallback, useState } from "react";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardStats } from "@/components/dashboard/dashboard-stats";
import { DashboardWorkflow } from "@/components/dashboard/dashboard-workflow";

import { useDashboard } from "@/hooks/use-dashboard";

export default function DashboardPage() {
  const [selectedPeriodId, setSelectedPeriodId] =
    useState<string | null>(null);

  /* =====================================================
     DASHBOARD DATA
  ===================================================== */

  const dashboardQuery = useDashboard({
    annual_period_id: selectedPeriodId ?? undefined,
  });

  /* =====================================================
     PERIOD SELECTION
  ===================================================== */

  const handlePeriodChange = useCallback((periodId: string) => {
    setSelectedPeriodId(periodId);
  }, []);

  /* =====================================================
     DATA
  ===================================================== */

  const dashboardData = dashboardQuery.data;

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8">
      <DashboardHeader
        selectedPeriodId={
          selectedPeriodId ?? dashboardData?.selected_period?.id ?? null
        }
        onPeriodChange={handlePeriodChange}
        isLoading={dashboardQuery.isLoading}
      />

      <DashboardStats
        statistics={dashboardData?.statistics}
        isLoading={dashboardQuery.isLoading}
      />

      <DashboardWorkflow />
    </main>
  );
}
