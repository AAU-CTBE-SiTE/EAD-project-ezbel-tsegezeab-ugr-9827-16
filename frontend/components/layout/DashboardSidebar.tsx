"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  BedDouble,
  Bot,
  Building2,
  CalendarCheck,
  HelpCircle,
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
import { env } from "@/lib/env";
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
  pendingReservationsCount?: number;
  mobileOpen?: boolean;
  isLoggingOut?: boolean;
  onCloseMobile?: () => void;
  onLogout?: () => void;
}

export function DashboardSidebar({
  role,
  userName,
  userEmail,
  pendingReservationsCount,
  mobileOpen = false,
  isLoggingOut = false,
  onCloseMobile,
  onLogout,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const visibleItems = DASHBOARD_NAV_ITEMS.filter((item) =>
    item.roles.includes(role)
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-primary-deep text-white">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <BrandMark
          variant="light"
          size="sm"
          compactSidebar
          href={APP_ROUTES.dashboard}
        />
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

      {/* Property badge matching reference sidebar */}
      <div className="px-4 pb-4">
        <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/10 text-white/90">
            <Building2 className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {env.appName}
            </p>
            <p className="truncate text-[10px] text-white/60">
              Boutique Hotel
            </p>
          </div>
        </div>
      </div>

      {/* Workspace navigation */}
      <nav
        aria-label="Dashboard navigation"
        className="flex-1 overflow-y-auto px-3 pb-4"
      >
        <p className="mb-2 px-3 text-[10px] font-medium tracking-[0.18em] text-white/45 uppercase">
          Workspace
        </p>
        <div className="space-y-1">
          {visibleItems.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const isActive =
              item.implemented &&
              (item.href === APP_ROUTES.dashboard
                ? pathname === APP_ROUTES.dashboard
                : pathname.startsWith(item.href));

            const showCount =
              item.icon === "reservations" &&
              typeof pendingReservationsCount === "number" &&
              pendingReservationsCount > 0;

            if (!item.implemented) {
              return (
                <div
                  key={item.href}
                  aria-disabled="true"
                  title={`${item.label} module is scheduled for an upcoming phase`}
                  className="flex cursor-not-allowed items-center justify-between gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-white/45 select-none"
                >
                  <span className="flex items-center gap-3 truncate">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="rounded border border-white/15 px-1.5 py-0.5 text-[9px] font-medium tracking-wider text-white/50 uppercase">
                    Soon
                  </span>
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-secondary text-white shadow-xs"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                )}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {showCount ? (
                  <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {pendingReservationsCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Help card & Logout */}
      <div className="space-y-3 border-t border-white/10 p-4">
        <div className="rounded-lg border border-white/10 bg-white/[0.05] p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <HelpCircle className="h-3.5 w-3.5 text-white/80" aria-hidden="true" />
            <span>A little help?</span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-white/60">
            Visit the public site or reach our team for support.
          </p>
          <Link
            href={APP_ROUTES.contact}
            onClick={onCloseMobile}
            className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-white/90 transition-colors hover:text-white"
          >
            <span>Help &amp; contact</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        {userName ? (
          <div className="px-1 lg:hidden">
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
          disabled={isLoggingOut}
          className="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-55"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile / tablet slide-over drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation menu"
        >
          <div
            className="fixed inset-0 bg-foreground/45 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] shadow-elevated">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
