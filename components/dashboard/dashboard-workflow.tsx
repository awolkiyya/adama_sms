"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Info } from "lucide-react";

const steps = [
  { key: "annual_period", href: "/dashboard/annual-periods" },
  { key: "master_import", href: "/dashboard/imports" },
  { key: "payment_import", href: "/dashboard/imports" },
  { key: "sms_campaigns", href: "/dashboard/campaigns" },
];

export function DashboardWorkflow() {
  const t = useTranslations("dashboard.workflow");

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <header className="border-b px-5 py-4 sm:px-6">
        <h2 className="text-base font-semibold text-foreground">
          {t("title")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("description")}
        </p>
      </header>

      <ol className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, index) => (
          <li key={step.key} className="bg-card">
            <Link
              href={step.href}
              className="group flex h-full flex-col p-5 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span
                  aria-hidden="true"
                  className="flex size-8 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-sm font-semibold tabular-nums text-primary"
                >
                  {index + 1}
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 text-muted-foreground transition-all group-hover:translate-x-1 group-hover:text-primary motion-reduce:transition-none"
                />
              </div>

              <span className="sr-only">
                {t("step", { number: index + 1 })}
              </span>
              <h3 className="mt-4 text-sm font-semibold text-foreground">
                {t(`${step.key}.title`)}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {t(`${step.key}.description`)}
              </p>
            </Link>
          </li>
        ))}
      </ol>

      <div className="flex items-start gap-2.5 border-t bg-muted/40 px-5 py-3 sm:px-6">
        <Info
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-primary"
        />
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t("important")}
        </p>
      </div>
    </section>
  );
}