
"use client";

import {
  Bell,
  ChevronsUpDown,
  LogOut,
  Settings,
  Loader2,
} from "lucide-react";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  SidebarMenu,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { getInitials } from "@/utils/getInitials";
import { useLogout } from "@/hooks/auth/useLogout";
import type { AuthUser } from "@/types/auth";

interface NavUserProps {
  user: AuthUser;
}

export function NavUser({ user }: NavUserProps) {
  const { isMobile } = useSidebar();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations();

  const logoutMutation = useLogout();
  const isLoggingOut = logoutMutation.isPending;

  const userName = user.name || "System Administrator";
  const userEmail = user.email || "";

  const avatarSrc =
    "avatar" in user && typeof user.avatar === "string"
      ? user.avatar
      : undefined;

  /**
   * Safely resolve optional translations.
   */
  const getLabel = (key: string, fallback: string): string => {
    try {
      const translate = t as (key: string) => string;
      return translate(`nav.user.${key}`);
    } catch {
      return fallback;
    }
  };

  /**
   * Navigate within the current locale.
   */
  const navigate = (path: string) => {
    router.push(`/${locale}${path}`);
  };

  /**
   * Logout authenticated user.
   */
  const handleLogout = () => {
    if (isLoggingOut) return;

    logoutMutation.mutate();
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          {/* User menu trigger */}
          <DropdownMenuTrigger
            disabled={isLoggingOut}
            data-sidebar="menu-button"
            data-size="lg"
            className="
              group/menu-button
              flex h-12 w-full items-center gap-2
              overflow-hidden rounded-md px-2
              text-left text-sm
              outline-none transition-colors
              hover:bg-sidebar-accent
              hover:text-sidebar-accent-foreground
              focus-visible:ring-2
              focus-visible:ring-sidebar-ring
              disabled:pointer-events-none
              disabled:opacity-50
              data-[popup-open]:bg-sidebar-accent
              data-[popup-open]:text-sidebar-accent-foreground
            "
          >
            <Avatar className="h-8 w-8 shrink-0 rounded-lg">
              <AvatarImage
                src={avatarSrc}
                alt={userName}
              />

              <AvatarFallback className="rounded-lg">
                {getInitials(userName)}
              </AvatarFallback>
            </Avatar>

            <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">
                {userName}
              </span>

              <span className="truncate text-xs text-muted-foreground">
                {userEmail}
              </span>
            </div>

            <ChevronsUpDown className="ml-auto size-4 shrink-0" />
          </DropdownMenuTrigger>

          {/* Dropdown content */}
          <DropdownMenuContent
            className="w-56 min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            {/* User information */}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-2 py-2 text-left text-sm">
                  <Avatar className="h-8 w-8 shrink-0 rounded-lg">
                    <AvatarImage
                      src={avatarSrc}
                      alt={userName}
                    />

                    <AvatarFallback className="rounded-lg">
                      {getInitials(userName)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">
                      {userName}
                    </span>

                    <span className="truncate text-xs text-muted-foreground">
                      {userEmail}
                    </span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            {/* Logout */}
            <DropdownMenuItem
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="text-destructive focus:text-destructive"
            >
              {isLoggingOut ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <LogOut className="mr-2 size-4" />
              )}

              <span>
                {isLoggingOut
                  ? "Logging out..."
                  : getLabel("logout", "Logout")}
              </span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
