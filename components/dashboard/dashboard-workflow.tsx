"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const steps = [
  {
    key: "annual_period",
    href: "/dashboard/annual-periods",
  },
  {
    key: "master_import",
    href: "/dashboard/imports",
  },
  {
    key: "payment_import",
    href: "/dashboard/imports",
  },
  {
    key: "sms_campaigns",
    href: "/dashboard/campaigns",
  },
];

export function DashboardWorkflow() {
  const t = useTranslations("dashboard.workflow");

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          {t("title")}
        </CardTitle>

        <p className="text-sm text-muted-foreground">
          {t("description")}
        </p>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2 ">
          {steps.map((step, index) => (
            <Link
              key={step.key}
              href={step.href}
              className="flex min-w-0 items-center justify-between gap-3 rounded-md border p-3 transition-colors hover:bg-muted"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-muted-foreground">
                  {t("step", { number: index + 1 })}
                </p>

                <p className="text-sm font-medium">
                  {t(`${step.key}.title`)}
                </p>

                <p className="text-xs text-muted-foreground">
                  {t(`${step.key}.description`)}
                </p>
              </div>

              <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">
          {t("important")}
        </p>
      </CardContent>
    </Card>
  );
}