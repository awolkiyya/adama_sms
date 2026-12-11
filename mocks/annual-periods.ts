
export type AnnualPeriodStatus = "ACTIVE" | "CLOSED" | "UPCOMING";

export interface AnnualPeriod {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: AnnualPeriodStatus;
  total_traders: number;
  paid_traders: number;
  unpaid_traders: number;
  unknown_traders: number;
}

export const annualPeriodsMockData: AnnualPeriod[] = [
  {
    id: "PER-2026",
    name: "2026/2027",
    start_date: "2026-07-01",
    end_date: "2027-06-30",
    status: "ACTIVE",
    total_traders: 10280,
    paid_traders: 7840,
    unpaid_traders: 1640,
    unknown_traders: 800,
  },
  {
    id: "PER-2025",
    name: "2025/2026",
    start_date: "2025-07-01",
    end_date: "2026-06-30",
    status: "CLOSED",
    total_traders: 9680,
    paid_traders: 8420,
    unpaid_traders: 1260,
    unknown_traders: 0,
  },
  {
    id: "PER-2024",
    name: "2024/2025",
    start_date: "2024-07-01",
    end_date: "2025-06-30",
    status: "CLOSED",
    total_traders: 8950,
    paid_traders: 8100,
    unpaid_traders: 850,
    unknown_traders: 0,
  },
  {
    id: "PER-2027",
    name: "2027/2028",
    start_date: "2027-07-01",
    end_date: "2028-06-30",
    status: "UPCOMING",
    total_traders: 0,
    paid_traders: 0,
    unpaid_traders: 0,
    unknown_traders: 0,
  },
];
