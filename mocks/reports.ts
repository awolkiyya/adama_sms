
export interface AnnualReport {
    period: string;
    total_traders: number;
    paid: number;
    unpaid: number;
    unknown: number;
    removed: number;
  }
  
  export interface ImportReport {
    total_imports: number;
    completed: number;
    failed: number;
    pending_verification: number;
    total_rows: number;
    successful_rows: number;
    failed_rows: number;
  }
  
  export interface SmsReport {
    total_campaigns: number;
    completed_campaigns: number;
    scheduled_campaigns: number;
    failed_campaigns: number;
    total_recipients: number;
    accepted_submissions: number;
    failed_submissions: number;
    pending_submissions: number;
  }
  
  export const annualReportsMockData: AnnualReport[] = [
    {
      period: "2026/2027",
      total_traders: 10280,
      paid: 7840,
      unpaid: 1640,
      unknown: 800,
      removed: 120,
    },
    {
      period: "2025/2026",
      total_traders: 9680,
      paid: 8420,
      unpaid: 1260,
      unknown: 0,
      removed: 95,
    },
    {
      period: "2024/2025",
      total_traders: 8950,
      paid: 8100,
      unpaid: 850,
      unknown: 0,
      removed: 72,
    },
  ];
  
  export const importReportMockData: ImportReport = {
    total_imports: 28,
    completed: 23,
    failed: 3,
    pending_verification: 2,
    total_rows: 42850,
    successful_rows: 41620,
    failed_rows: 1230,
  };
  
  export const smsReportMockData: SmsReport = {
    total_campaigns: 18,
    completed_campaigns: 12,
    scheduled_campaigns: 2,
    failed_campaigns: 1,
    total_recipients: 32500,
    accepted_submissions: 29840,
    failed_submissions: 540,
    pending_submissions: 2120,
  };
  