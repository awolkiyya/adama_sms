import type { AnnualPeriod } from "@/types/annual-period";

/* =========================================================
   DASHBOARD ANNUAL PERIOD
========================================================= */

export type DashboardAnnualPeriod = Pick<
  AnnualPeriod,
  "id" | "name" | "status"
>;

/* =========================================================
   DASHBOARD SELECTED PERIOD
========================================================= */

export type DashboardSelectedPeriod = DashboardAnnualPeriod | null;

/* =========================================================
   DASHBOARD STATISTICS
========================================================= */

export interface DashboardStatistics {
  total_traders: number;
  total_licenses: number;
  annual_traders: number;
  annual_renewed: number;
  annual_not_renewed: number;
  sms_submitted: number;
}

/* =========================================================
   DASHBOARD DATA
========================================================= */

export interface DashboardData {
  annual_periods: DashboardAnnualPeriod[];
  selected_period: DashboardSelectedPeriod;
  statistics: DashboardStatistics;
}

/* =========================================================
   API RESPONSE
========================================================= */

export interface DashboardResponse {
  success: boolean;
  message: string;
  data: DashboardData;
  errors: unknown | null;
  meta?: Record<string, unknown>;
}

/* =========================================================
   DASHBOARD QUERY PARAMETERS
========================================================= */

export interface DashboardFilters {
  annual_period_id?: string;
}