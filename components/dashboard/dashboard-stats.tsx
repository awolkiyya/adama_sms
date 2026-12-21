
"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import {
  Users,
  FileText,
  UserRound,
  BadgeCheck,
  CircleX,
  MessageSquare,
  ArrowUpRight,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import type { DashboardStatistics } from "@/types/dashboard";

interface DashboardStatsProps {
  statistics?: DashboardStatistics;
  isLoading?: boolean;
}

interface StatStyle {
  icon: typeof Users;
  iconColor: string;
  iconBackground: string;
  accent: string;
}

const numberFormatter = new Intl.NumberFormat("en-US");

const ANIMATION_DURATION = 900;

const statStyles: StatStyle[] = [
  {
    icon: Users,
    iconColor: "text-blue-600 dark:text-blue-400",
    iconBackground: "bg-blue-50 dark:bg-blue-500/10",
    accent: "bg-blue-500",
  },
  {
    icon: FileText,
    iconColor: "text-indigo-600 dark:text-indigo-400",
    iconBackground: "bg-indigo-50 dark:bg-indigo-500/10",
    accent: "bg-indigo-500",
  },
  {
    icon: UserRound,
    iconColor: "text-violet-600 dark:text-violet-400",
    iconBackground: "bg-violet-50 dark:bg-violet-500/10",
    accent: "bg-violet-500",
  },
  {
    icon: BadgeCheck,
    iconColor: "text-emerald-600 dark:text-emerald-400",
    iconBackground: "bg-emerald-50 dark:bg-emerald-500/10",
    accent: "bg-emerald-500",
  },
  {
    icon: CircleX,
    iconColor: "text-rose-600 dark:text-rose-400",
    iconBackground: "bg-rose-50 dark:bg-rose-500/10",
    accent: "bg-rose-500",
  },
  {
    icon: MessageSquare,
    iconColor: "text-amber-600 dark:text-amber-400",
    iconBackground: "bg-amber-50 dark:bg-amber-500/10",
    accent: "bg-amber-500",
  },
];

function AnimatedNumber({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  const previousValue = useRef(0);
  const animationFrame = useRef<number | null>(null);

  useEffect(() => {
    const startValue = previousValue.current;
    const endValue = Number.isFinite(value) ? value : 0;

    if (animationFrame.current !== null) {
      cancelAnimationFrame(animationFrame.current);
      animationFrame.current = null;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || startValue === endValue) {
      setDisplayValue(endValue);
      previousValue.current = endValue;
      return;
    }

    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
      }

      const progress = Math.min(
        (timestamp - startTime) / ANIMATION_DURATION,
        1
      );

      // Ease-out cubic animation.
      const easedProgress = 1 - Math.pow(1 - progress, 3);

      const currentValue =
        startValue + (endValue - startValue) * easedProgress;

      setDisplayValue(Math.round(currentValue));

      if (progress < 1) {
        animationFrame.current = requestAnimationFrame(animate);
      } else {
        previousValue.current = endValue;
        setDisplayValue(endValue);
        animationFrame.current = null;
      }
    };

    animationFrame.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrame.current !== null) {
        cancelAnimationFrame(animationFrame.current);
        animationFrame.current = null;
      }
    };
  }, [value]);

  return (
    <span className="tabular-nums">
      {numberFormatter.format(displayValue)}
    </span>
  );
}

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
    },
    {
      title: t("cards.total_licenses"),
      value: statistics?.total_licenses ?? 0,
      description: t("cards.total_licenses_description"),
    },
    {
      title: t("cards.annual_traders"),
      value: statistics?.annual_traders ?? 0,
      description: t("cards.annual_traders_description"),
    },
    {
      title: t("cards.annual_renewed"),
      value: statistics?.annual_renewed ?? 0,
      description: t("cards.annual_renewed_description"),
    },
    {
      title: t("cards.annual_not_renewed"),
      value: statistics?.annual_not_renewed ?? 0,
      description: t("cards.annual_not_renewed_description"),
    },
    {
      title: t("cards.messages_sent"),
      value: statistics?.sms_submitted ?? 0,
      description: t("cards.messages_sent_description"),
    },
  ];

  return (
    <div
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      aria-busy={isLoading}
    >
      {stats.map((stat, index) => {
        const style = statStyles[index];
        const Icon = style.icon;

        return (
          <Card
            key={stat.title}
            className="group relative overflow-hidden border-border/70 bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-md"
          >
            <CardContent className="relative p-5">
              {/* Header */}
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </p>

                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${style.iconBackground}`}
                >
                  <Icon
                    className={`size-5 ${style.iconColor}`}
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Main statistic */}
              <div className="mt-5">
                {isLoading ? (
                  <div
                    className="h-9 w-32 animate-pulse rounded-md bg-muted"
                    aria-label={t("loading")}
                    role="status"
                  />
                ) : (
                  <p className="text-3xl font-bold tracking-tight text-foreground sm:text-[2rem]">
                    <AnimatedNumber value={stat.value} />
                  </p>
                )}

                <p className="mt-2 flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground">
                  <ArrowUpRight
                    className="size-3.5 shrink-0 opacity-60"
                    aria-hidden="true"
                  />
                  <span>{stat.description}</span>
                </p>
              </div>

              {/* Bottom accent */}
              <div
                aria-hidden="true"
                className={`absolute bottom-0 left-0 h-[3px] w-0 ${style.accent} transition-all duration-300 group-hover:w-full`}
              />
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
