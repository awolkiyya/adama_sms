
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

    staleTime: 60 * 1000,

    refetchOnWindowFocus: true,

    retry: 1,
  });
}
