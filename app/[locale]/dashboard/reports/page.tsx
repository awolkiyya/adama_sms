"use client";

import { useMemo, useState } from "react";
import {
  Users,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileSpreadsheet,
  MessageSquare,
  Download,
  Printer,
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  LayoutDashboard,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  annualReportsMockData,
  importReportMockData,
  smsReportMockData,
} from "@/mocks/reports";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { PageHeader } from "@/components/shared/page-header";
import { SummaryCard, SummaryGrid } from "@/components/shared/summary";

import ProtectedRoute from "@/components/access/ProtectedRoute";

import type { LucideIcon } from "lucide-react";

/* -------------------------------------------------------------------------- */
/*  Design tokens                                                             */
/* -------------------------------------------------------------------------- */

const COLORS = {
  success: "#10b981",
  danger: "#ef4444",
  warning: "#f59e0b",
  info: "#3b82f6",
  neutral: "#94a3b8",
  grid: "rgba(148, 163, 184, 0.25)",
};

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function formatNumber(value: number) {
  return value.toLocaleString("en-US");
}

function getPercentage(value: number, total: number) {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

interface ReportMetric {
  label: string;
  value: number;
  color: string; // hex
}

/* -------------------------------------------------------------------------- */
/*  Layout primitives                                                         */
/* -------------------------------------------------------------------------- */

function ReportSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 break-inside-avoid">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

function ReportCard({
  title,
  description,
  badge,
  className,
  children,
}: {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={`min-w-0 ${className ?? ""}`}>
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h3 className="text-sm font-semibold">{title}</h3>
            {description && (
              <p className="text-sm text-muted-foreground">{description}</p>
            )}
          </div>
          {badge && <div className="shrink-0">{badge}</div>}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function ReportStat({
  title,
  value,
  description,
  icon: Icon,
  iconClassName,
}: {
  title: string;
  value: number;
  description?: string;
  icon: LucideIcon;
  iconClassName?: string;
}) {
  return (
    <SummaryCard
      title={title}
      value={formatNumber(value)}
      description={description}
      icon={Icon}
      iconClassName={iconClassName}
    />
  );
}

function Callout({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "warning";
  children: React.ReactNode;
}) {
  const isWarning = tone === "warning";
  const Icon = isWarning ? AlertCircle : Info;

  return (
    <div
      className={`flex gap-3 rounded-lg border p-3 ${
        isWarning
          ? "border-amber-500/20 bg-amber-500/5"
          : "bg-muted/30"
      }`}
    >
      <Icon
        className={`mt-0.5 size-4 shrink-0 ${
          isWarning ? "text-amber-600" : "text-muted-foreground"
        }`}
      />
      <p className="text-xs leading-relaxed text-muted-foreground">
        {children}
      </p>
    </div>
  );
}

/** Headline KPI used on the overview tab. */
function HealthCard({
  title,
  icon: Icon,
  rate,
  caption,
  color,
  stats,
}: {
  title: string;
  icon: LucideIcon;
  rate: number;
  caption: string;
  color: string;
  stats: { label: string; value: number }[];
}) {
  return (
    <Card className="min-w-0">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">{title}</h3>
          <Icon className="size-4 text-muted-foreground" />
        </div>

        <div>
          <p className="text-3xl font-semibold tabular-nums">{rate}%</p>
          <p className="mt-1 text-xs text-muted-foreground">{caption}</p>
        </div>

        <div
          className="h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label={title}
          aria-valuenow={rate}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${rate}%`, backgroundColor: color }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 border-t pt-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
              <p className="mt-1 text-sm font-semibold tabular-nums">
                {formatNumber(stat.value)}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Chart building blocks                                                     */
/* -------------------------------------------------------------------------- */

interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
  suffixFor,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
  suffixFor?: (key?: string) => string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      {label && <p className="mb-1.5 font-medium">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={`${entry.dataKey}-${entry.name}`}
            className="flex items-center justify-between gap-6"
          >
            <span className="flex items-center gap-2 text-muted-foreground">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium tabular-nums">
              {typeof entry.value === "number"
                ? formatNumber(entry.value)
                : entry.value}
              {suffixFor?.(entry.dataKey)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Donut chart with a centered headline figure and a legend. */
function DonutChart({
  metrics,
  centerValue,
  centerLabel,
}: {
  metrics: ReportMetric[];
  centerValue: string;
  centerLabel: string;
}) {
  const total = metrics.reduce((sum, m) => sum + m.value, 0);
  const hasData = total > 0;
  const data = hasData
    ? metrics
    : [{ label: "No data", value: 1, color: COLORS.neutral }];

  return (
    <div className="grid items-center gap-6 sm:grid-cols-[220px_1fr]">
      <div className="relative mx-auto h-[220px] w-full max-w-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius={72}
              outerRadius={100}
              paddingAngle={hasData ? 3 : 0}
              cornerRadius={4}
              stroke="none"
              startAngle={90}
              endAngle={-270}
            >
              {data.map((entry) => (
                <Cell key={entry.label} fill={entry.color} />
              ))}
            </Pie>
            {hasData && (
              <Tooltip content={<ChartTooltip />} />
            )}
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums">
            {centerValue}
          </span>
          <span className="text-xs text-muted-foreground">{centerLabel}</span>
        </div>
      </div>

      <ul className="space-y-3">
        {metrics.map((metric) => (
          <li
            key={metric.label}
            className="flex items-center justify-between gap-3"
          >
            <span className="flex min-w-0 items-center gap-2 text-sm">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: metric.color }}
              />
              <span className="truncate text-muted-foreground">
                {metric.label}
              </span>
            </span>

            <span className="flex shrink-0 items-center gap-2">
              <span className="text-sm font-semibold tabular-nums">
                {formatNumber(metric.value)}
              </span>
              <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                {getPercentage(metric.value, total)}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal progress bar used for compact breakdowns. */
function MetricBar({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const percentage = getPercentage(value, total);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <div className="flex shrink-0 items-center gap-2">
          <span className="font-medium tabular-nums">
            {formatNumber(value)}
          </span>
          <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
            {percentage}%
          </span>
        </div>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={label}
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

/** Vertical bar chart for a small set of categories. */
function CategoryBarChart({
  data,
  height = 220,
}: {
  data: ReportMetric[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
        >
          <CartesianGrid
            vertical={false}
            stroke={COLORS.grid}
            strokeDasharray="3 3"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12 }}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(148, 163, 184, 0.12)" }}
            content={<ChartTooltip />}
          />
          <Bar dataKey="value" name="Count" radius={[6, 6, 0, 0]} maxBarSize={56}>
            {data.map((entry) => (
              <Cell key={entry.label} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Small trend pill comparing the selected period to the previous one. */
function TrendBadge({ delta }: { delta: number | null }) {
  if (delta === null) {
    return <Badge variant="outline">No previous period</Badge>;
  }

  const Icon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  const tone =
    delta > 0
      ? "text-emerald-600"
      : delta < 0
        ? "text-red-600"
        : "text-muted-foreground";

  return (
    <Badge variant="outline" className={`gap-1 ${tone}`}>
      <Icon className="size-3" />
      {delta > 0 ? "+" : ""}
      {delta} pts vs previous
    </Badge>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page content                                                              */
/* -------------------------------------------------------------------------- */

function ReportsPageContent() {
  const [selectedPeriod, setSelectedPeriod] = useState(
    annualReportsMockData[0]?.period ?? ""
  );

  const [activeTab, setActiveTab] = useState("overview");

  const report = useMemo(
    () =>
      annualReportsMockData.find((item) => item.period === selectedPeriod) ??
      annualReportsMockData[0],
    [selectedPeriod]
  );

  /* ---------------------------- Annual traders ---------------------------- */

  const activeTraders = report
    ? Math.max(0, report.total_traders - report.removed)
    : 0;

  const paymentTotal = report
    ? report.paid + report.unpaid + report.unknown
    : 0;

  const paymentRate = getPercentage(report?.paid ?? 0, paymentTotal);

  /** All periods, oldest to newest, with a computed payment rate. */
  const trendData = useMemo(
    () =>
      [...annualReportsMockData]
        .sort((a, b) => a.period.localeCompare(b.period))
        .map((item) => ({
          period: item.period,
          Paid: item.paid,
          Unpaid: item.unpaid,
          Unknown: item.unknown,
          paymentRate: getPercentage(
            item.paid,
            item.paid + item.unpaid + item.unknown
          ),
        })),
    []
  );

  const paymentRateDelta = useMemo(() => {
    const index = trendData.findIndex((item) => item.period === selectedPeriod);
    if (index <= 0) return null;
    return trendData[index].paymentRate - trendData[index - 1].paymentRate;
  }, [trendData, selectedPeriod]);

  const paymentMetrics: ReportMetric[] = report
    ? [
        { label: "Paid", value: report.paid, color: COLORS.success },
        { label: "Unpaid", value: report.unpaid, color: COLORS.danger },
        { label: "Unknown", value: report.unknown, color: COLORS.warning },
      ]
    : [];

  const traderBreakdown: ReportMetric[] = report
    ? [
        { label: "Active", value: activeTraders, color: COLORS.info },
        { label: "Removed", value: report.removed, color: COLORS.neutral },
      ]
    : [];

  /* -------------------------------- Imports ------------------------------- */

  const importSuccessRate = getPercentage(
    importReportMockData.successful_rows,
    importReportMockData.total_rows
  );

  const importMetrics: ReportMetric[] = [
    {
      label: "Successful rows",
      value: importReportMockData.successful_rows,
      color: COLORS.success,
    },
    {
      label: "Failed rows",
      value: importReportMockData.failed_rows,
      color: COLORS.danger,
    },
  ];

  const importBatchMetrics: ReportMetric[] = [
    {
      label: "Completed",
      value: importReportMockData.completed,
      color: COLORS.success,
    },
    {
      label: "Failed",
      value: importReportMockData.failed,
      color: COLORS.danger,
    },
    {
      label: "Pending",
      value: importReportMockData.pending_verification,
      color: COLORS.warning,
    },
  ];

  /* ---------------------------------- SMS --------------------------------- */

  const smsSubmissionTotal =
    smsReportMockData.accepted_submissions +
    smsReportMockData.failed_submissions +
    smsReportMockData.pending_submissions;

  const smsAcceptanceRate = getPercentage(
    smsReportMockData.accepted_submissions,
    smsSubmissionTotal
  );

  const smsMetrics: ReportMetric[] = [
    {
      label: "Gateway accepted",
      value: smsReportMockData.accepted_submissions,
      color: COLORS.success,
    },
    {
      label: "Failed",
      value: smsReportMockData.failed_submissions,
      color: COLORS.danger,
    },
    {
      label: "Pending",
      value: smsReportMockData.pending_submissions,
      color: COLORS.warning,
    },
  ];

  const smsCampaignMetrics: ReportMetric[] = [
    {
      label: "Completed",
      value: smsReportMockData.completed_campaigns,
      color: COLORS.success,
    },
    {
      label: "Scheduled",
      value: smsReportMockData.scheduled_campaigns,
      color: COLORS.info,
    },
    {
      label: "Failed",
      value: smsReportMockData.failed_campaigns,
      color: COLORS.danger,
    },
  ];

  /* ----------------------------- Needs attention --------------------------- */

  const attentionItems: { label: string; detail: string; tab: string }[] = [];

  if (report && report.unknown > 0) {
    attentionItems.push({
      label: `${formatNumber(report.unknown)} traders with unknown payment status`,
      detail: "Review these records to complete the annual payment picture.",
      tab: "traders",
    });
  }
  if (importReportMockData.pending_verification > 0) {
    attentionItems.push({
      label: `${formatNumber(importReportMockData.pending_verification)} import batches awaiting verification`,
      detail: "Reconciliation is blocked until these batches are verified.",
      tab: "imports",
    });
  }
  if (importReportMockData.failed > 0) {
    attentionItems.push({
      label: `${formatNumber(importReportMockData.failed)} failed import batches`,
      detail: `${formatNumber(importReportMockData.failed_rows)} rows did not import.`,
      tab: "imports",
    });
  }
  if (smsReportMockData.failed_submissions > 0) {
    attentionItems.push({
      label: `${formatNumber(smsReportMockData.failed_submissions)} failed SMS submissions`,
      detail: "The gateway rejected these submission requests.",
      tab: "sms",
    });
  }
  if (smsReportMockData.failed_campaigns > 0) {
    attentionItems.push({
      label: `${formatNumber(smsReportMockData.failed_campaigns)} failed campaigns`,
      detail: "Check campaign settings and recipient lists.",
      tab: "sms",
    });
  }

  /* -------------------------------- Actions ------------------------------- */

  const handleExport = () => {
    if (!report) return;

    const rows = [
      ["Category", "Metric", "Value"],
      ["Annual Traders", "Annual Period", report.period],
      ["Annual Traders", "Total Traders", report.total_traders],
      ["Annual Traders", "Active Traders", activeTraders],
      ["Annual Traders", "Paid", report.paid],
      ["Annual Traders", "Unpaid", report.unpaid],
      ["Annual Traders", "Unknown", report.unknown],
      ["Annual Traders", "Removed", report.removed],
      ["Annual Traders", "Payment Rate (%)", paymentRate],
      ["Imports", "Total Imports", importReportMockData.total_imports],
      ["Imports", "Completed", importReportMockData.completed],
      ["Imports", "Failed", importReportMockData.failed],
      [
        "Imports",
        "Pending Verification",
        importReportMockData.pending_verification,
      ],
      ["Imports", "Total Rows", importReportMockData.total_rows],
      ["Imports", "Successful Rows", importReportMockData.successful_rows],
      ["Imports", "Failed Rows", importReportMockData.failed_rows],
      ["Imports", "Row Success Rate (%)", importSuccessRate],
      ["SMS", "Total Campaigns", smsReportMockData.total_campaigns],
      ["SMS", "Completed Campaigns", smsReportMockData.completed_campaigns],
      ["SMS", "Scheduled Campaigns", smsReportMockData.scheduled_campaigns],
      ["SMS", "Failed Campaigns", smsReportMockData.failed_campaigns],
      ["SMS", "Total Recipients", smsReportMockData.total_recipients],
      ["SMS", "Gateway Accepted", smsReportMockData.accepted_submissions],
      ["SMS", "Failed Submissions", smsReportMockData.failed_submissions],
      ["SMS", "Pending Submissions", smsReportMockData.pending_submissions],
      ["SMS", "Gateway Acceptance Rate (%)", smsAcceptanceRate],
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `adama-trade-report-${selectedPeriod.replace(/\//g, "-")}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const handlePrint = () => window.print();

  /* ------------------------------ Empty state ----------------------------- */

  if (!report) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <FileSpreadsheet className="mx-auto mb-3 size-8 text-muted-foreground" />
        <h2 className="font-semibold">No report data available</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Create an annual period to start viewing reports.
        </p>
      </div>
    );
  }

  /* -------------------------------- Render -------------------------------- */

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 print:space-y-6">
      {/* Header */}
      <PageHeader
        title="Reports"
        description="Monitor annual trader records, data imports, and SMS campaign activity."
        actions={
          <div className="flex flex-col gap-2 sm:flex-row print:hidden">
            <Select
              value={selectedPeriod}
              onValueChange={(value) => {
                if (value) setSelectedPeriod(value);
              }}
            >
              <SelectTrigger className="w-full sm:w-[170px]">
                <SelectValue placeholder="Annual period" />
              </SelectTrigger>

              <SelectContent>
                {annualReportsMockData.map((item) => (
                  <SelectItem key={item.period} value={item.period}>
                    {item.period}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              onClick={handlePrint}
              className="w-full sm:w-auto"
            >
              <Printer className="mr-2 size-4" />
              Print
            </Button>

            <Button
              variant="outline"
              onClick={handleExport}
              className="w-full sm:w-auto"
            >
              <Download className="mr-2 size-4" />
              Export CSV
            </Button>
          </div>
        }
      />

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (value !== null && value !== undefined) {
            setActiveTab(String(value));
          }
        }}
        className="space-y-6"
      >
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto p-1 sm:w-fit print:hidden">
          <TabsTrigger value="overview" className="gap-2">
            <LayoutDashboard className="size-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="traders" className="gap-2">
            <Users className="size-4" />
            Traders
          </TabsTrigger>
          <TabsTrigger value="imports" className="gap-2">
            <FileSpreadsheet className="size-4" />
            Imports
          </TabsTrigger>
          <TabsTrigger value="sms" className="gap-2">
            <MessageSquare className="size-4" />
            SMS
          </TabsTrigger>
        </TabsList>

      <TabsContent value="overview" className="mt-0 space-y-6">
        <ReportSection
          title="Overview"
          description={`Key performance indicators across traders, imports, and SMS for ${report.period}.`}
        >
          <div className="grid gap-4 md:grid-cols-3">
            <HealthCard
              title="Payment rate"
              icon={Users}
              rate={paymentRate}
              caption="Paid share of known payment records"
              color={COLORS.success}
              stats={[
                { label: "Active traders", value: activeTraders },
                { label: "Unpaid", value: report.unpaid },
              ]}
            />
            <HealthCard
              title="Import success"
              icon={FileSpreadsheet}
              rate={importSuccessRate}
              caption="Rows imported without errors"
              color={COLORS.info}
              stats={[
                { label: "Total rows", value: importReportMockData.total_rows },
                { label: "Failed rows", value: importReportMockData.failed_rows },
              ]}
            />
            <HealthCard
              title="Gateway acceptance"
              icon={MessageSquare}
              rate={smsAcceptanceRate}
              caption="SMS submissions accepted by the provider"
              color={COLORS.warning}
              stats={[
                { label: "Recipients", value: smsReportMockData.total_recipients },
                { label: "Failed", value: smsReportMockData.failed_submissions },
              ]}
            />
          </div>
        </ReportSection>
      </TabsContent>

      {/* ------------------------- Annual Trader Report ------------------------ */}
      <TabsContent value="traders" className="mt-0">
      <ReportSection
        title="Annual Trader Report"
        description={`Trader membership and payment statistics for ${report.period}.`}
      >
        <SummaryGrid>
          <ReportStat
            title="Total Traders"
            value={report.total_traders}
            icon={Users}
            description="Traders in this annual report"
          />
          <ReportStat
            title="Active Traders"
            value={activeTraders}
            icon={Activity}
            description="Excluding removed records"
            iconClassName="text-blue-600"
          />
          <ReportStat
            title="Paid Traders"
            value={report.paid}
            icon={CheckCircle2}
            description={`${paymentRate}% of known payment records`}
            iconClassName="text-emerald-600"
          />
          <ReportStat
            title="Unpaid Traders"
            value={report.unpaid}
            icon={Clock}
            description="Officially identified as unpaid"
            iconClassName="text-red-600"
          />
        </SummaryGrid>

        <div className="grid gap-4 lg:grid-cols-5">
          <ReportCard
            className="lg:col-span-3"
            title="Annual Payment Status"
            description="Distribution of payment statuses for the selected period."
            badge={<TrendBadge delta={paymentRateDelta} />}
          >
            <DonutChart
              metrics={paymentMetrics}
              centerValue={`${paymentRate}%`}
              centerLabel="Paid"
            />
          </ReportCard>

          <ReportCard
            className="lg:col-span-2"
            title="Trader Records"
            description="Active versus removed traders."
          >
            <CategoryBarChart data={traderBreakdown} height={200} />

            <div className="grid grid-cols-2 gap-3 border-t pt-4">
              <div>
                <p className="text-xs text-muted-foreground">Removed</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {formatNumber(report.removed)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Active</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {formatNumber(activeTraders)}
                </p>
              </div>
            </div>
          </ReportCard>
        </div>
      </ReportSection>
      </TabsContent>

      {/* --------------------------- Data Import Report ------------------------ */}
      <TabsContent value="imports" className="mt-0">
      <ReportSection
        title="Data Import Report"
        description="Spreadsheet import activity, validation results, and verification status."
      >
        <SummaryGrid>
          <ReportStat
            title="Total Imports"
            value={importReportMockData.total_imports}
            icon={FileSpreadsheet}
            description="All import batches"
          />
          <ReportStat
            title="Completed"
            value={importReportMockData.completed}
            icon={CheckCircle2}
            description="Successfully processed batches"
            iconClassName="text-emerald-600"
          />
          <ReportStat
            title="Failed"
            value={importReportMockData.failed}
            icon={AlertCircle}
            description="Batches that failed"
            iconClassName="text-red-600"
          />
          <ReportStat
            title="Pending Verification"
            value={importReportMockData.pending_verification}
            icon={Clock}
            description="Awaiting administrator verification"
            iconClassName="text-amber-600"
          />
        </SummaryGrid>

        <div className="grid gap-4 lg:grid-cols-2">
          <ReportCard
            title="Import Batch Status"
            description="Number of import batches by outcome."
          >
            <CategoryBarChart data={importBatchMetrics} />
          </ReportCard>

          <ReportCard
            title="Import Row Results"
            description={`${formatNumber(importReportMockData.total_rows)} total rows processed across import batches.`}
            badge={
              <Badge variant="outline">{importSuccessRate}% successful</Badge>
            }
          >
            <DonutChart
              metrics={importMetrics}
              centerValue={`${importSuccessRate}%`}
              centerLabel="Success"
            />
          </ReportCard>
        </div>

        {importReportMockData.pending_verification > 0 && (
          <Callout tone="warning">
            Some import batches are awaiting verification. Full-import
            reconciliation must not update missing traders or payment statuses
            until the relevant batch has been verified.
          </Callout>
        )}
      </ReportSection>
      </TabsContent>

      {/* ---------------------------- SMS Campaign Report ---------------------- */}
      <TabsContent value="sms" className="mt-0">
      <ReportSection
        title="SMS Campaign Report"
        description="Campaign activity and SMS gateway submission statistics."
      >
        <SummaryGrid>
          <ReportStat
            title="Total Campaigns"
            value={smsReportMockData.total_campaigns}
            icon={MessageSquare}
            description="All campaign records"
          />
          <ReportStat
            title="Completed"
            value={smsReportMockData.completed_campaigns}
            icon={CheckCircle2}
            description="Completed campaigns"
            iconClassName="text-emerald-600"
          />
          <ReportStat
            title="Scheduled"
            value={smsReportMockData.scheduled_campaigns}
            icon={Clock}
            description="Campaigns waiting to run"
            iconClassName="text-blue-600"
          />
          <ReportStat
            title="Failed"
            value={smsReportMockData.failed_campaigns}
            icon={AlertCircle}
            description="Campaigns that failed"
            iconClassName="text-red-600"
          />
        </SummaryGrid>

        <div className="grid gap-4 lg:grid-cols-2">
          <ReportCard
            title="Campaign Status"
            description="Number of campaigns by status."
          >
            <CategoryBarChart data={smsCampaignMetrics} />
          </ReportCard>

          <ReportCard
            title="SMS Submission Results"
            description={`${formatNumber(smsReportMockData.total_recipients)} campaign recipients.`}
            badge={
              <Badge variant="outline">{smsAcceptanceRate}% accepted</Badge>
            }
          >
            <DonutChart
              metrics={smsMetrics}
              centerValue={`${smsAcceptanceRate}%`}
              centerLabel="Accepted"
            />

            <div className="space-y-4 border-t pt-4">
              {smsMetrics.map((metric) => (
                <MetricBar
                  key={metric.label}
                  label={metric.label}
                  value={metric.value}
                  total={smsSubmissionTotal}
                  color={metric.color}
                />
              ))}
            </div>
          </ReportCard>
        </div>

        <Callout>
          Gateway acceptance means the SMS provider accepted the submission
          request. It does not confirm delivery to the recipient&apos;s phone.
        </Callout>
      </ReportSection>
      </TabsContent>

      </Tabs>

      {/* Footer */}
      <div className="flex flex-col gap-1 border-t pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>Adama Trade SMS Management System</p>
        <p>Report period: {report.period}</p>
      </div>
    </main>
  );
}

export default function ReportsPage() {
  return (
    <ProtectedRoute resource="reports" action="view">
      <ReportsPageContent />
    </ProtectedRoute>
  );
}