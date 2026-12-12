
"use client";

import { useQuery } from "@tanstack/react-query";

import { dashboardService } from "@/services/dashboard-service";
import type { DashboardFilters } from "@/types/dashboard";

/* =========================================================
   QUERY KEYS
========================================================= */

export const dashboardKeys = {
  all: ["dashboard"] as const,

  summary: (annualPeriodId?: string) =>
    [...dashboardKeys.all, "summary", annualPeriodId ?? null] as const,
};

/* =========================================================
   DASHBOARD HOOK
========================================================= */

export function useDashboard(filters: DashboardFilters = {}) {
  const annualPeriodId = filters.annual_period_id;

  return useQuery({
    queryKey: dashboardKeys.summary(annualPeriodId),

    queryFn: async () => {
      const response = await dashboardService.getDashboard({
        annual_period_id: annualPeriodId,
      });

      if (!response.success) {
        throw new Error(
          response.message || "Failed to retrieve dashboard information."
        );
      }

      return response.data;
    },

    // Automatically refresh dashboard information.
    refetchInterval: 15 * 1000,

    // Do not poll while the browser tab is in the background.
    refetchIntervalInBackground: false,

    // Consider data fresh for 10 seconds.
    staleTime: 10 * 1000,

    // Refresh when the user returns to the dashboard.
    refetchOnWindowFocus: true,

    // Refresh when network connectivity returns.
    refetchOnReconnect: true,

    retry: 1,
  });
}
