"use client";

import { useTranslations } from "next-intl";

import {
  Users,
  UserCheck,
  CircleDollarSign,
  MessageSquare,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import type { DashboardStatistics } from "@/types/dashboard";

interface DashboardStatsProps {
  statistics?: DashboardStatistics;
  isLoading?: boolean;
}

const numberFormatter = new Intl.NumberFormat("en-US");

export function DashboardStats({
  statistics,
  isLoading = false,
}: DashboardStatsProps) {
  const t = useTranslations("dashboard");

  const stats = [
    {
      title: t("cards.total_traders"),
      value: statistics?.total_traders ?? 0,
      description: t("cards.total_traders_description"),
      icon: Users,
    },
    {
      title: t("cards.annual_traders"),
      value: statistics?.annual_traders ?? 0,
      description: t("cards.annual_traders_description"),
      icon: UserCheck,
    },
    {
      title: t("cards.paid_traders"),
      value: statistics?.paid_traders ?? 0,
      description: t("cards.paid_traders_description"),
      icon: CircleDollarSign,
    },
    {
      title: t("cards.messages_sent"),
      value: statistics?.sms_submitted ?? 0,
      description: t("cards.messages_sent_description"),
      icon: MessageSquare,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <Card key={stat.title}>
            <CardContent className="flex items-start justify-between p-5">
              <div className="min-w-0 space-y-2">
                <p className="text-sm text-muted-foreground">
                  {stat.title}
                </p>

                {isLoading ? (
                  <div className="h-8 w-28 animate-pulse rounded-md bg-muted" />
                ) : (
                  <p className="text-2xl font-semibold tracking-tight tabular-nums">
                    {numberFormatter.format(stat.value)}
                  </p>
                )}

                <p className="text-xs text-muted-foreground">
                  {stat.description}
                </p>
              </div>

              <div className="shrink-0 rounded-md bg-muted p-2">
                <Icon className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}