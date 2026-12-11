
export type ImportType = "MASTER_TRADERS" | "PAID_TRADERS";

export type ImportMode = "FULL" | "INCREMENTAL";

export type ImportStatus =
  | "COMPLETED"
  | "PROCESSING"
  | "FAILED"
  | "PENDING_VERIFICATION";

export interface ImportBatch {
  id: string;
  batch_number: string;
  file_name: string;
  import_type: ImportType;
  import_mode: ImportMode;
  annual_period: string;
  total_rows: number;
  successful_rows: number;
  failed_rows: number;
  created_by: string;
  created_at: string;
  status: ImportStatus;
}

export const importsMockData: ImportBatch[] = [
  {
    id: "IMP-001",
    batch_number: "IMP-2026-0001",
    file_name: "master_traders_2026.xlsx",
    import_type: "MASTER_TRADERS",
    import_mode: "FULL",
    annual_period: "2026/2027",
    total_rows: 12500,
    successful_rows: 12480,
    failed_rows: 20,
    created_by: "System Administrator",
    created_at: "2026-07-05T09:30:00",
    status: "COMPLETED",
  },
  {
    id: "IMP-002",
    batch_number: "IMP-2026-0002",
    file_name: "paid_traders_july.xlsx",
    import_type: "PAID_TRADERS",
    import_mode: "INCREMENTAL",
    annual_period: "2026/2027",
    total_rows: 3200,
    successful_rows: 3180,
    failed_rows: 20,
    created_by: "System Administrator",
    created_at: "2026-07-15T11:20:00",
    status: "COMPLETED",
  },
  {
    id: "IMP-003",
    batch_number: "IMP-2026-0003",
    file_name: "trader_updates_august.xlsx",
    import_type: "MASTER_TRADERS",
    import_mode: "INCREMENTAL",
    annual_period: "2026/2027",
    total_rows: 450,
    successful_rows: 440,
    failed_rows: 10,
    created_by: "System Administrator",
    created_at: "2026-08-03T14:10:00",
    status: "COMPLETED",
  },
  {
    id: "IMP-004",
    batch_number: "IMP-2026-0004",
    file_name: "paid_traders_september.xlsx",
    import_type: "PAID_TRADERS",
    import_mode: "FULL",
    annual_period: "2026/2027",
    total_rows: 8000,
    successful_rows: 0,
    failed_rows: 0,
    created_by: "System Administrator",
    created_at: "2026-09-05T08:15:00",
    status: "PENDING_VERIFICATION",
  },
  {
    id: "IMP-005",
    batch_number: "IMP-2026-0005",
    file_name: "master_traders_october.xlsx",
    import_type: "MASTER_TRADERS",
    import_mode: "INCREMENTAL",
    annual_period: "2026/2027",
    total_rows: 300,
    successful_rows: 0,
    failed_rows: 300,
    created_by: "System Administrator",
    created_at: "2026-10-02T10:45:00",
    status: "FAILED",
  },
  {
    id: "IMP-006",
    batch_number: "IMP-2026-0006",
    file_name: "paid_traders_november.xlsx",
    import_type: "PAID_TRADERS",
    import_mode: "INCREMENTAL",
    annual_period: "2026/2027",
    total_rows: 2100,
    successful_rows: 0,
    failed_rows: 0,
    created_by: "System Administrator",
    created_at: "2026-11-20T12:00:00",
    status: "PROCESSING",
  },
];
