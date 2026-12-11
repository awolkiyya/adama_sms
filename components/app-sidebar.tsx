
"use client";

import * as React from "react";
import { useSelector } from "react-redux";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";

import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import ModuleSearchDialog from "@/components/dashboard/ModuleSearchDialog";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

import { Button } from "@/components/ui/button";

import type { RootState } from "@/lib/store/store";
import { usePermission } from "@/hooks/usePermission";

import type { NavItem } from "@/types/commen";
import type { PermissionAction } from "@/types/permission";

/* =====================================================
   SIDEBAR SKELETON
===================================================== */

function SidebarSkeleton() {
  return (
    <div className="min-w-0 animate-pulse space-y-4 overflow-hidden p-4">
      <div className="size-10 rounded-xl border border-sidebar-border bg-sidebar-accent/60" />

      <div className="h-4 w-32 max-w-full rounded-md bg-sidebar-accent/50" />

      <div className="h-3 w-24 max-w-full rounded-md bg-sidebar-accent/40" />

      <div className="mt-6 space-y-2">
        <div className="h-4 w-full rounded-md bg-sidebar-accent/40" />
        <div className="h-4 w-3/4 rounded-md bg-sidebar-accent/40" />
        <div className="h-4 w-1/2 rounded-md bg-sidebar-accent/40" />
      </div>
    </div>
  );
}

/* =====================================================
   SAFE TRANSLATION
===================================================== */

function translateSafely(
  translate: (key: string) => string,
  key: string,
): string {
  try {
    const result = translate(key);

    if (
      !result ||
      result === key ||
      result.includes("MISSING_MESSAGE")
    ) {
      return key;
    }

    return result;
  } catch {
    return key;
  }
}

/* =====================================================
   FILTER + TRANSLATE NAVIGATION
===================================================== */

/**
 * Builds flat navigation based on the authenticated
 * user's permissions returned by the Laravel API.
 *
 * Permission format:
 * resource.action
 *
 * Backend authorization remains the security boundary.
 */
function buildNav(
  items: NavItem[],
  can: (
    resource: string,
    action: PermissionAction,
  ) => boolean,
  tNav: (key: string) => string,
): NavItem[] {
  return items
    .filter((item) => {
      if (item.items?.length) {
        return false;
      }

      if (!item.permission) {
        return true;
      }

      return can(
        item.permission.resource,
        item.permission.action,
      );
    })
    .map((item) => ({
      ...item,
      title: translateSafely(tNav, item.title),
      items: undefined,
    }));
}

/* =====================================================
   APP SIDEBAR
===================================================== */

interface AppSidebarProps
  extends React.ComponentProps<typeof Sidebar> {
  navItems: NavItem[];
}

export function AppSidebar({
  navItems,
  ...props
}: AppSidebarProps) {
  /* ===================================================
     STATE
  =================================================== */

  const [searchOpen, setSearchOpen] = React.useState(false);

  /* ===================================================
     REDUX AUTH STATE
  =================================================== */

  const { user, isLoading } = useSelector(
    (state: RootState) => state.auth,
  );

  /* ===================================================
     PERMISSIONS
  =================================================== */

  const { can } = usePermission();

  /* ===================================================
     SIDEBAR STATE
  =================================================== */

  const { state } = useSidebar();

  const isCollapsed = state === "collapsed";

  /* ===================================================
     TRANSLATIONS
  =================================================== */

  const tSystem = useTranslations("system");
  const tNav = useTranslations("navigation");

  const systemTitle = translateSafely(
    tSystem,
    "title",
  );

  /* ===================================================
     AUTHORIZED NAVIGATION
  =================================================== */

  const authorizedNav = React.useMemo(
    () => buildNav(navItems, can, tNav),
    [navItems, can, tNav],
  );

  /* ===================================================
     LOADING
  =================================================== */

  if (isLoading) {
    return (
      <Sidebar collapsible="icon" {...props}>
        <SidebarHeader className="min-w-0 overflow-hidden">
          <SidebarSkeleton />
        </SidebarHeader>
      </Sidebar>
    );
  }

  /* ===================================================
     NO AUTHENTICATED USER
  =================================================== */

  if (!user) {
    return null;
  }

  /* ===================================================
     RENDER
  =================================================== */

  return (
    <Sidebar
      collapsible="icon"
      className="min-w-0 overflow-hidden border-r border-sidebar-border bg-primary"
      {...props}
    >
      {/* ================================================
          MODULE SEARCH DIALOG
      ================================================ */}

      <ModuleSearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        navItems={authorizedNav}
      />

      {/* ================================================
          HEADER
      ================================================ */}

      <SidebarHeader
        className="
          flex min-w-0 flex-row items-center gap-2
          overflow-hidden border-b bg-background p-2 pb-4
          text-sidebar-foreground
        "
      >
        <img
          src="/images/logo.png"
          alt="Adama City Trade SMS Management System"
          className="size-8 shrink-0 object-contain"
        />

        <div className="grid min-w-0 flex-1 overflow-hidden text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
          <span className="truncate font-semibold tracking-tight">
            {systemTitle}
          </span>

          <span className="truncate text-xs text-sidebar-foreground/70">
            {user.name?.toLocaleUpperCase()}
          </span>
        </div>
      </SidebarHeader>

      {/* ================================================
          MODULE SEARCH BUTTON
      ================================================ */}

      <div
        className={`min-w-0 overflow-hidden py-2 ${
          isCollapsed
            ? "flex justify-center px-1"
            : "px-2"
        }`}
      >
        <Button
          type="button"
          variant={isCollapsed ? "ghost" : "outline"}
          size={isCollapsed ? "icon" : "default"}
          onClick={() => setSearchOpen(true)}
          aria-label="Search modules"
          title={isCollapsed ? "Search modules" : undefined}
          className={
            isCollapsed
              ? "size-8 shrink-0"
              : "w-full min-w-0 justify-start"
          }
        >
          <Search
            className="size-4 shrink-0"
            aria-hidden="true"
          />

          {!isCollapsed && (
            <>
              <span className="min-w-0 flex-1 truncate text-left">
                Search modules
              </span>

              <kbd className="hidden shrink-0 rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
                Ctrl K
              </kbd>
            </>
          )}
        </Button>
      </div>

      {/* ================================================
          NAVIGATION
      ================================================ */}

      <SidebarContent className="min-w-0 overflow-x-hidden bg-primary">
        <NavMain items={authorizedNav} />
      </SidebarContent>

      {/* ================================================
          USER
      ================================================ */}

      <SidebarFooter
        className="
          min-w-0 overflow-hidden border-t border-sidebar-border
          bg-background text-sidebar-foreground
        "
      >
        <NavUser user={user} />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
