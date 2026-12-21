"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LogOut, Menu } from "lucide-react";
import {
  APP_ROUTES,
  DASHBOARD_NAV_ITEMS,
  USER_ROLE_LABELS,
} from "@/lib/constants";
import type { AuthUser } from "@/types";

export interface DashboardTopbarProps {
  user: AuthUser;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
  isLoggingOut?: boolean;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SE";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function getBreadcrumbLabel(pathname: string): string {
  if (pathname === APP_ROUTES.dashboard) return "Overview";
  const matched = DASHBOARD_NAV_ITEMS.find(
    (item) =>
      item.href !== APP_ROUTES.dashboard && pathname.startsWith(item.href)
  );
  return matched?.label ?? "Overview";
}

export function DashboardTopbar({
  user,
  onOpenMobileMenu,
  onLogout,
  isLoggingOut = false,
}: DashboardTopbarProps) {
  const pathname = usePathname();
  const sectionLabel = getBreadcrumbLabel(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border/80 bg-surface/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-border text-foreground transition-colors hover:bg-surface-muted lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs">
          <Link
            href={APP_ROUTES.dashboard}
            className="text-muted transition-colors hover:text-primary"
          >
            Workspace
          </Link>
          <span className="text-border-strong" aria-hidden="true">
            /
          </span>
          <span className="truncate font-medium text-foreground">
            {sectionLabel}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <Link
          href={APP_ROUTES.home}
          className="hidden text-xs font-medium text-muted transition-colors hover:text-primary sm:inline-flex"
        >
          View public site
        </Link>

        <span
          className="hidden h-5 w-px bg-border sm:inline-block"
          aria-hidden="true"
        />

        <span
          aria-label="Notifications"
          title="Notifications feed pending backend integration"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted"
        >
          <Bell className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
        </span>

        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted text-xs font-semibold text-primary"
          >
            {getInitials(user.fullName)}
          </span>
          <div className="hidden text-left leading-tight sm:block">
            <p className="max-w-[160px] truncate text-xs font-semibold text-foreground">
              {user.fullName}
            </p>
            <p className="truncate text-[11px] text-muted">
              {USER_ROLE_LABELS[user.role]}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          aria-label="Logout"
          className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-55 sm:px-3"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">
            {isLoggingOut ? "Signing out..." : "Logout"}
          </span>
        </button>
      </div>
    </header>
  );
}
