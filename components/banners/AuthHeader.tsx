
"use client";

import * as React from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";

interface AuthHeaderProps {
  /** Route the logo link sends the user to. */
  backHref?: string;

  /** Application name displayed beside the logo. */
  appName?: string;

  /** Optional subtitle below the application name. */
  subtitle?: string;

  /** Additional header classes. */
  className?: string;
}

export function AuthHeader({
  backHref,
  appName = "Adama City",
  subtitle = "Trade SMS Management System",
  className,
}: AuthHeaderProps) {
  const locale = useLocale();

  const destination = backHref ?? `/${locale}`;

  return (
    <header
      className={`
        fixed inset-x-0 top-0 z-50
        w-full
        border-b border-border/60
        bg-background/80
        backdrop-blur-xl
        supports-[backdrop-filter]:bg-background/60
        ${className ?? ""}
      `}
    >
      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Application branding */}
        <Link
          href={destination}
          className="flex min-w-0 shrink-0 items-center gap-3"
          aria-label={`${appName} home`}
        >
          <img
            src="/images/logo.png"
            alt={`${appName} logo`}
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 object-contain"
          />

          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-serif text-sm font-semibold tracking-tight text-foreground sm:text-base">
              {appName}
            </span>

            <span className="mt-1 truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground sm:text-[11px]">
              {subtitle}
            </span>
          </span>
        </Link>

        {/* Header actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
