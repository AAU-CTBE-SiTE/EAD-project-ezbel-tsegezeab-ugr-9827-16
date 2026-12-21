"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BedDouble,
  Bot,
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  Settings,
  UserCog,
  Users,
  X,
} from "lucide-react";
import {
  APP_ROUTES,
  DASHBOARD_NAV_ITEMS,
  USER_ROLE_LABELS,
  type DashboardNavItem,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";
import { BrandMark } from "./BrandMark";

const NAV_ICONS: Record<DashboardNavItem["icon"], typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  rooms: BedDouble,
  reservations: CalendarCheck,
  guests: Users,
  staff: UserCog,
  reports: BarChart3,
  ai: Bot,
  settings: Settings,
};

export interface DashboardSidebarProps {
  role: UserRole;
  userName?: string;
  userEmail?: string;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  onLogout?: () => void;
}

export function DashboardSidebar({
  role,
  userName,
  userEmail,
  mobileOpen = false,
  onCloseMobile,
  onLogout,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const visibleItems = DASHBOARD_NAV_ITEMS.filter((item) =>
    item.roles.includes(role)
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-primary text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <BrandMark variant="light" size="sm" href={APP_ROUTES.dashboard} />
        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-white/75 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav
        aria-label="Dashboard navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {visibleItems.map((item) => {
          const Icon = NAV_ICONS[item.icon];
          const isActive =
            item.href === APP_ROUTES.dashboard
              ? pathname === APP_ROUTES.dashboard
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-secondary text-white shadow-xs"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        {userName ? (
          <div className="mb-3 px-1">
            <p className="truncate text-sm font-medium text-white">
              {userName}
            </p>
            <p className="truncate text-xs text-white/65">
              {userEmail ?? USER_ROLE_LABELS[role]}
            </p>
          </div>
        ) : null}
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-foreground/45 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] shadow-elevated">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
