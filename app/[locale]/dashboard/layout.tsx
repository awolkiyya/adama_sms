
"use client";

import * as React from "react";

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

import { Button } from "@/components/ui/button";
import { AuthProvider } from "@/providers/AuthProvider";
import { AppSidebar } from "@/components/app-sidebar";
import { Skeleton } from "@/components/ui/skeleton";

import { useSelector } from "react-redux";
import type { RootState } from "@/lib/store/store";

import { NAV_ITEMS } from "@/configs/navConfig";
import { cn } from "@/lib/utils";

import { useLocale } from "next-intl";
import { useTheme } from "next-themes";

import {
  Languages,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";

/* =====================================================
   CONFIGURATION
===================================================== */

const SUPPORTED_LOCALES = [
  {
    code: "en",
    label: "English",
    nativeLabel: "English",
  },
  {
    code: "am",
    label: "Amharic",
    nativeLabel: "አማርኛ",
  },
  {
    code: "or",
    label: "Afaan Oromo",
    nativeLabel: "Afaan Oromoo",
  },
] as const;

const THEME_OPTIONS = [
  {
    value: "light",
    label: "Light",
  },
  {
    value: "dark",
    label: "Dark",
  },
  {
    value: "system",
    label: "System",
  },
] as const;

/* =====================================================
   LOADER ANIMATIONS
===================================================== */

const LOADER_CSS = `
@keyframes sms-bar {
  0%, 100% {
    transform: scaleY(0.3);
    opacity: 0.5;
  }
  50% {
    transform: scaleY(1);
    opacity: 1;
  }
}

@keyframes sms-line {
  0% {
    stroke-dashoffset: 140;
    opacity: 0;
  }
  15% {
    opacity: 1;
  }
  70% {
    stroke-dashoffset: 0;
    opacity: 1;
  }
  100% {
    stroke-dashoffset: 0;
    opacity: 0;
  }
}

@keyframes sms-dot {
  0%, 60% {
    opacity: 0;
    transform: scale(0.4);
  }
  75%, 90% {
    opacity: 1;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(0.4);
  }
}

.sms-bar {
  transform-box: fill-box;
  transform-origin: bottom;
  animation: sms-bar 1.6s ease-in-out infinite;
}

.sms-line {
  stroke-dasharray: 140;
  animation: sms-line 2.4s ease-in-out infinite;
}

.sms-dot {
  transform-box: fill-box;
  transform-origin: center;
  animation: sms-dot 2.4s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .sms-bar,
  .sms-line,
  .sms-dot {
    animation: none;
  }

  .sms-bar {
    transform: scaleY(0.8);
  }

  .sms-line {
    stroke-dashoffset: 0;
    opacity: 1;
  }

  .sms-dot {
    opacity: 1;
  }
}
`;

/* =====================================================
   SMS COMMUNICATION LOADING GRAPHIC
===================================================== */

function ActivityGraphic({
  className,
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 140 110"
      className={cn("h-24 w-32", className)}
      fill="none"
      role="img"
      aria-label="SMS communication animation"
    >
      <circle
        cx="70"
        cy="53"
        r="43"
        className="fill-primary/5"
      />

      <circle
        cx="70"
        cy="53"
        r="33"
        className="fill-primary/5"
      />

      <g className="sms-signal">
        <path
          d="M48 23C42 29 39 37 39 45"
          className="stroke-primary/40"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        <path
          d="M92 23C98 29 101 37 101 45"
          className="stroke-primary/40"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>

      <rect
        x="30"
        y="30"
        width="80"
        height="51"
        rx="13"
        className="fill-primary"
      />

      <path
        d="M48 80L43 90L64 80"
        className="fill-primary"
      />

      <g className="sms-message">
        <rect
          x="43"
          y="43"
          width="38"
          height="4"
          rx="2"
          className="fill-primary-foreground"
        />

        <rect
          x="43"
          y="53"
          width="53"
          height="4"
          rx="2"
          className="fill-primary-foreground/80"
        />

        <rect
          x="43"
          y="63"
          width="28"
          height="4"
          rx="2"
          className="fill-primary-foreground/60"
        />
      </g>

      <circle
        cx="104"
        cy="77"
        r="15"
        className="fill-background stroke-border"
        strokeWidth="2"
      />

      <path
        d="M97 77L102 82L111 72"
        className="stroke-primary sms-check"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <circle
        cx="24"
        cy="23"
        r="3"
        className="fill-primary sms-dot"
      />

      <circle
        cx="116"
        cy="23"
        r="3"
        className="fill-primary sms-dot sms-dot-delay"
      />

      <circle
        cx="70"
        cy="101"
        r="2.5"
        className="fill-primary/50 sms-dot"
      />
    </svg>
  );
}

/* =====================================================
   APPLICATION LOADER
===================================================== */

function AppLoader({
  message = "Loading your workspace",
}: {
  message?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-svh flex-col items-center justify-center gap-5  px-6"
    >
      <style>{LOADER_CSS}</style>

      <div className="rounded-2xl  p-6">
        <ActivityGraphic />
      </div>

      <div className="text-center">
        <p className="text-sm font-semibold text-foreground">
          {message}
        </p>

        <p className="mt-1 text-xs text-muted-foreground">
          Please wait while we prepare your workspace.
        </p>
      </div>
    </div>
  );
}

/* =====================================================
   LANGUAGE SELECTOR
===================================================== */

function LanguageSelector() {
  const locale = useLocale();

  function changeLanguage(nextLocale: string) {
    if (nextLocale === locale) return;

    const pathname = window.location.pathname;
    const segments = pathname.split("/");

    // Locale prefix is always enabled.
    if (
      SUPPORTED_LOCALES.some(
        (item) => item.code === segments[1]
      )
    ) {
      segments[1] = nextLocale;
    } else {
      segments.splice(1, 0, nextLocale);
    }

    const nextPath =
      segments.join("/") || `/${nextLocale}`;

    window.location.assign(
      `${nextPath}${window.location.search}${window.location.hash}`
    );
  }

  return (
    <div className="flex h-9 items-center gap-2 rounded-md border border-transparent px-2 transition-colors hover:bg-accent hover:text-accent-foreground">
      <Languages className="size-4 shrink-0 text-muted-foreground" />

      <select
        value={locale}
        onChange={(event) =>
          changeLanguage(event.target.value)
        }
        aria-label="Select language"
        className="h-full max-w-[105px] cursor-pointer appearance-none bg-transparent text-sm font-medium text-foreground outline-none sm:max-w-[140px]"
      >
        {SUPPORTED_LOCALES.map((item) => (
          <option
            key={item.code}
            value={item.code}
          >
            {item.nativeLabel}
          </option>
        ))}
      </select>
    </div>
  );
}

/* =====================================================
   THEME SELECTOR
===================================================== */

function ThemeSelector() {
  const { theme, setTheme, resolvedTheme } = useTheme();

  const currentTheme =
    theme === "system" || !theme
      ? "system"
      : theme;

  const CurrentIcon =
    currentTheme === "light"
      ? Sun
      : currentTheme === "dark"
        ? Moon
        : Monitor;

  return (
    <div className="flex h-9 items-center gap-2 rounded-md border border-transparent px-2 transition-colors hover:bg-accent hover:text-accent-foreground">
      <CurrentIcon className="size-4 shrink-0 text-muted-foreground" />

      <select
        value={currentTheme}
        onChange={(event) =>
          setTheme(event.target.value)
        }
        aria-label="Select theme"
        className="h-full max-w-[85px] cursor-pointer appearance-none bg-transparent text-sm font-medium text-foreground outline-none sm:max-w-[105px]"
      >
        {THEME_OPTIONS.map((item) => (
          <option
            key={item.value}
            value={item.value}
          >
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/* =====================================================
   APPLICATION LAYOUT
===================================================== */

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <AppContent>{children}</AppContent>
    </AuthProvider>
  );
}

/* =====================================================
   APPLICATION CONTENT
===================================================== */

function AppContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useSelector(
    (state: RootState) => state.auth
  );

  /* ===================================================
     AUTHENTICATION LOADING
  =================================================== */

  if (isLoading) {
    return (
      <AppLoader message="Checking your session" />
    );
  }

  /* ===================================================
     WAITING FOR AUTH REDIRECT
  =================================================== */

  if (!user) {
    return (
      <AppLoader message="Preparing your sign-in session" />
    );
  }

  /* ===================================================
     MAIN APPLICATION
  =================================================== */

  return (
    <SidebarProvider>
      <AppSidebar navItems={NAV_ITEMS} />

      <SidebarInset className="relative flex min-h-svh min-w-0 flex-1 flex-col overflow-x-clip">

        {/* HEADER */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background/95 px-3 backdrop-blur-md sm:px-4">

          {/* LEFT: SIDEBAR */}
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger />
          </div>

          {/* RIGHT: LANGUAGE AND THEME */}
          <div className="flex shrink-0 items-center gap-1">

            <LanguageSelector />

            <div className="h-5 w-px bg-border" />

            <ThemeSelector />

          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="min-h-0 min-w-0 flex-1 overflow-x-auto bg-muted/20 p-4 md:p-6">
          {children}
        </main>

      </SidebarInset>
    </SidebarProvider>
  );
}

/* =====================================================
   OPTIONAL CONTENT SKELETON
===================================================== */

export function ContentLoadingSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading content"
      className="min-w-0 space-y-6"
    >
      {/* PAGE HEADING */}
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="min-w-0 rounded-xl border bg-card p-5"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-4 h-8 w-20" />
            <Skeleton className="mt-3 h-3 w-36" />
          </div>
        ))}
      </div>

      {/* MAIN CONTENT */}
      <div className="min-w-0 rounded-xl border bg-card p-5">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-5 h-64 w-full" />
      </div>
    </div>
  );
}

/* =====================================================
   TABLE LOADING SKELETON
===================================================== */

export function TableLoadingSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading records"
      className="min-w-0 space-y-3 rounded-xl border bg-card p-5"
    >
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-9 w-28" />
      </div>

      <Skeleton className="h-10 w-full" />

      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 border-b py-3 last:border-0"
        >
          <Skeleton className="size-9 shrink-0 rounded-full" />

          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>

          <Skeleton className="h-7 w-20 shrink-0" />
        </div>
      ))}
    </div>
  );
}
