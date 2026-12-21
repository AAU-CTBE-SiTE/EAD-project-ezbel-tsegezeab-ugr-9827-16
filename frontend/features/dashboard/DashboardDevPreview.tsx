"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BedDouble,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  LogIn,
  LogOut,
  TrendingUp,
} from "lucide-react";
import { DashboardSidebar, DashboardTopbar } from "@/components/layout";
import { formatCurrency } from "@/lib/utils";
import {
  DEV_PREVIEW_RESERVATIONS,
  DEV_PREVIEW_SUMMARY,
  DEV_PREVIEW_USERS,
} from "./dev-preview-data";
import { OperationalShortcutsCard } from "./OperationalShortcutsCard";
import { RecentReservationsCard } from "./RecentReservationsCard";
import { RoomOccupancyCard } from "./RoomOccupancyCard";
import { StatCard } from "./StatCard";

type PreviewRole = "ADMIN" | "RECEPTIONIST";

/**
 * Development-only visual preview of the Phase 4 dashboard.
 * Does NOT touch AuthContext, cookies, tokens, or real API services.
 */
export function DashboardDevPreview() {
  const [role, setRole] = useState<PreviewRole>("ADMIN");
  const [mobileOpen, setMobileOpen] = useState(false);

  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const user = DEV_PREVIEW_USERS[role];
  const isAdmin = role === "ADMIN";
  const summary = DEV_PREVIEW_SUMMARY;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Unmistakable dev-only sample banner */}
      <div
        role="region"
        aria-label="Development preview notice"
        className="flex flex-wrap items-center justify-between gap-3 border-b border-status-amber-border bg-status-amber-bg px-4 py-2.5 text-status-amber-fg sm:px-6"
      >
        <div className="flex items-center gap-2 text-xs font-medium">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>DEVELOPMENT PREVIEW</strong> &middot; Sample data only. Real
            authentication and backend APIs are untouched.
          </span>
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Preview role">
          <span className="mr-1 text-[11px] font-medium">Inspect as:</span>
          {(["ADMIN", "RECEPTIONIST"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRole(option)}
              aria-pressed={role === option}
              className={`cursor-pointer rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                role === option
                  ? "bg-primary text-white"
                  : "border border-status-amber-border bg-surface text-foreground hover:bg-surface-muted"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1">
        <DashboardSidebar
          role={user.role}
          userName={user.fullName}
          userEmail={user.email}
          pendingReservationsCount={summary.pendingReservations}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={() => {
            // Preview-only no-op; never alters real auth state.
          }}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <DashboardTopbar
            user={user}
            onOpenMobileMenu={() => setMobileOpen(true)}
            onLogout={() => {
              // Preview-only no-op; never alters real auth state.
            }}
          />

          <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
            <div>
              <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Welcome back, {isAdmin ? "Admin" : "Receptionist"}.
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                {isAdmin
                  ? "Visual preview of the administrator overview (sample figures)."
                  : "Visual preview of the receptionist operational snapshot (sample figures)."}
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Total rooms (sample)"
                  value={summary.totalRooms}
                  detail={`${summary.availableRooms} available · ${summary.occupiedRooms} occupied · ${summary.maintenanceRooms} maintenance`}
                  icon={<BedDouble className="h-4 w-4" />}
                  tone="default"
                />
                <StatCard
                  label="Pending reservations (sample)"
                  value={summary.pendingReservations}
                  detail="Awaiting confirmation"
                  icon={<Clock className="h-4 w-4" />}
                  tone="amber"
                />
                <StatCard
                  label="Today's check-ins (sample)"
                  value={summary.todaysCheckIns}
                  detail="Scheduled arrivals"
                  icon={<LogIn className="h-4 w-4" />}
                  tone="green"
                />
                <StatCard
                  label="Today's check-outs (sample)"
                  value={summary.todaysCheckOuts}
                  detail="Scheduled departures"
                  icon={<LogOut className="h-4 w-4" />}
                  tone="blue"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                  label="Confirmed reservations (sample)"
                  value={summary.confirmedReservations}
                  detail="Ready for upcoming arrivals"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  tone="green"
                />
                <StatCard
                  label="Occupancy rate (sample)"
                  value={`${Math.round(summary.occupancyRate)}%`}
                  detail={`${summary.occupiedRooms} of ${summary.totalRooms} rooms occupied`}
                  icon={<TrendingUp className="h-4 w-4" />}
                  tone="default"
                />
                {isAdmin ? (
                  <StatCard
                    label="Monthly revenue (sample)"
                    value={formatCurrency(
                      summary.monthlyRevenue,
                      summary.currency
                    )}
                    detail="Sample preview figure only"
                    icon={<CircleDollarSign className="h-4 w-4" />}
                    tone="default"
                  />
                ) : (
                  <StatCard
                    label="Available rooms (sample)"
                    value={summary.availableRooms}
                    detail="Open for immediate check-in"
                    icon={<CalendarClock className="h-4 w-4" />}
                    tone="blue"
                  />
                )}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <RoomOccupancyCard summary={summary} />
              </div>
              <div className="lg:col-span-7">
                <OperationalShortcutsCard role={user.role} />
              </div>
            </div>

            <RecentReservationsCard
              reservations={DEV_PREVIEW_RESERVATIONS}
              totalElements={DEV_PREVIEW_RESERVATIONS.length}
              loading={false}
              error={null}
              onRetry={() => {
                // Sample preview no-op
              }}
            />
          </main>

          <footer className="border-t border-border/70 px-4 py-4 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-[11px] text-muted sm:flex-row">
              <p>
                &copy; {new Date().getFullYear()} StayEase. Thoughtful
                hospitality, simplified.
              </p>
              <p>Development Preview &middot; Sample Data Only</p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
