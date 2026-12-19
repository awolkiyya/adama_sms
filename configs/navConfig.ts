
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  UserRoundCheck,
  FileSpreadsheet,
  Megaphone,
  Settings,
  BarChart3,
} from "lucide-react";

import type { NavItem } from "@/types/commen";

export const NAV_ITEMS: NavItem[] = [
  {
    title: "dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
    permission: {
      resource: "dashboard",
      action: "view",
    },
  },
  {
    title: "all_traders",
    url: "/dashboard/traders",
    icon: Users,
    permission: {
      resource: "traders",
      action: "view",
    },
  },
  {
    title: "annual_periods",
    url: "/dashboard/annual-periods",
    icon: CalendarDays,
    permission: {
      resource: "annual_periods",
      action: "view",
    },
  },
  {
    title: "annual_traders",
    url: "/dashboard/annual-traders",
    icon: UserRoundCheck,
    permission: {
      resource: "annual_traders",
      action: "view",
    },
  },
  {
    title: "import_history",
    url: "/dashboard/imports",
    icon: FileSpreadsheet,
    permission: {
      resource: "imports",
      action: "view",
    },
  },
  {
    title: "sms_campaigns",
    url: "/dashboard/campaigns",
    icon: Megaphone,
    permission: {
      resource: "sms_campaigns",
      action: "view",
    },
  },
  {
    title: "notification_settings",
    url: "/dashboard/notification-settings",
    icon: Settings,
    permission: {
      resource: "notification_settings",
      action: "view",
    },
  },
];
