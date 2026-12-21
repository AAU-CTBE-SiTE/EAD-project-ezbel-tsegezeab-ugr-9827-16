"use client";

import { useEffect, useState } from "react";
import {
  BedDouble,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  LogIn,
  LogOut,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { Button, Card, ErrorMessage, SkeletonBlock } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/utils";
import { ApiError, reportService, reservationService } from "@/services";
import type { DashboardSummaryDto, ReservationDto } from "@/types";
import { OperationalShortcutsCard } from "./OperationalShortcutsCard";
import { RecentReservationsCard } from "./RecentReservationsCard";
import { RoomOccupancyCard } from "./RoomOccupancyCard";
import { StatCard } from "./StatCard";

const RECENT_RESERVATIONS_LIMIT = 5;

function getFirstName(fullName: string | undefined): string {
  if (!fullName) return "Team";
  const first = fullName.trim().split(/\s+/)[0];
  return first || "Team";
}

export function DashboardOverview() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [reloadKey, setReloadKey] = useState(0);

  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [reservations, setReservations] = useState<ReservationDto[]>([]);
  const [reservationsTotal, setReservationsTotal] = useState(0);
  const [reservationsLoading, setReservationsLoading] = useState(true);
  const [reservationsError, setReservationsError] = useState<string | null>(
    null
  );

  // Fetch dashboard summary from GET /api/v1/reports/dashboard
  useEffect(() => {
    let ignore = false;

    reportService
      .getDashboardSummary()
      .then((response) => {
        if (ignore) return;
        setSummary(response);
        setSummaryError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setSummary(null);
        if (err instanceof ApiError) {
          setSummaryError(err.message);
        } else {
          setSummaryError(
            "Unable to load hotel statistics from the StayEase API Gateway."
          );
        }
      })
      .finally(() => {
        if (ignore) return;
        setSummaryLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  // Fetch recent reservations from GET /api/v1/reservations
  useEffect(() => {
    let ignore = false;

    reservationService
      .list({
        page: 0,
        size: RECENT_RESERVATIONS_LIMIT,
        sort: "createdAt,desc",
      })
      .then((response) => {
        if (ignore) return;
        setReservations(response.content);
        setReservationsTotal(response.totalElements);
        setReservationsError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setReservations([]);
        setReservationsTotal(0);
        if (err instanceof ApiError) {
          setReservationsError(err.message);
        } else {
          setReservationsError(
            "Unable to load recent reservations from the StayEase API Gateway."
          );
        }
      })
      .finally(() => {
        if (ignore) return;
        setReservationsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const handleRefreshAll = () => {
    setSummaryLoading(true);
    setSummaryError(null);
    setReservationsLoading(true);
    setReservationsError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleRetrySummary = () => {
    setSummaryLoading(true);
    setSummaryError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleRetryReservations = () => {
    setReservationsLoading(true);
    setReservationsError(null);
    setReloadKey((prev) => prev + 1);
  };

  if (!user) return null;

  const isRefreshing = summaryLoading || reservationsLoading;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Welcome back, {getFirstName(user.fullName)}.
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {isAdmin
              ? "Here is a live overview of property occupancy, reservations, and revenue."
              : "Here is today's operational snapshot of rooms, arrivals, and departures."}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleRefreshAll}
          isLoading={isRefreshing}
          leftIcon={
            !isRefreshing ? (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            ) : undefined
          }
          className="self-start sm:self-auto"
        >
          Refresh data
        </Button>
      </div>

      {/* KPI Cards */}
      {summaryLoading ? (
        <div
          aria-busy="true"
          aria-label="Loading hotel statistics"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="space-y-4 p-6">
              <SkeletonBlock className="h-4 w-28" />
              <SkeletonBlock className="h-9 w-20" />
              <SkeletonBlock className="h-3 w-36" />
            </Card>
          ))}
        </div>
      ) : summaryError ? (
        <ErrorMessage
          title="Unable to load hotel statistics"
          message={summaryError}
          onRetry={handleRetrySummary}
        />
      ) : summary ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total rooms"
              value={summary.totalRooms}
              detail={`${summary.availableRooms} available · ${summary.occupiedRooms} occupied · ${summary.maintenanceRooms} maintenance`}
              icon={<BedDouble className="h-4 w-4" />}
              tone="default"
            />
            <StatCard
              label="Pending reservations"
              value={summary.pendingReservations}
              detail="Awaiting confirmation"
              icon={<Clock className="h-4 w-4" />}
              tone="amber"
            />
            <StatCard
              label="Today's check-ins"
              value={summary.todaysCheckIns}
              detail="Scheduled arrivals"
              icon={<LogIn className="h-4 w-4" />}
              tone="green"
            />
            <StatCard
              label="Today's check-outs"
              value={summary.todaysCheckOuts}
              detail="Scheduled departures"
              icon={<LogOut className="h-4 w-4" />}
              tone="blue"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Confirmed reservations"
              value={summary.confirmedReservations}
              detail="Ready for upcoming arrivals"
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="green"
            />
            <StatCard
              label="Occupancy rate"
              value={`${Math.round(summary.occupancyRate)}%`}
              detail={`${summary.occupiedRooms} of ${summary.totalRooms} rooms occupied`}
              icon={<TrendingUp className="h-4 w-4" />}
              tone="default"
            />
            {isAdmin ? (
              <StatCard
                label="Monthly revenue"
                value={formatCurrency(summary.monthlyRevenue, summary.currency)}
                detail="Reported by backend analytics"
                icon={<CircleDollarSign className="h-4 w-4" />}
                tone="default"
              />
            ) : (
              <StatCard
                label="Available rooms"
                value={summary.availableRooms}
                detail="Open for immediate check-in"
                icon={<CalendarClock className="h-4 w-4" />}
                tone="blue"
              />
            )}
          </div>
        </div>
      ) : null}

      {/* Room Occupancy + Operational Shortcuts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          {summaryLoading ? (
            <Card className="h-full space-y-4 p-6">
              <SkeletonBlock className="h-5 w-44" />
              <SkeletonBlock className="h-3 w-full" />
              <SkeletonBlock className="h-8 w-full" />
              <SkeletonBlock className="h-8 w-full" />
              <SkeletonBlock className="h-8 w-full" />
            </Card>
          ) : summary ? (
            <RoomOccupancyCard summary={summary} />
          ) : (
            <Card className="flex h-full items-center justify-center p-6">
              <p className="text-center text-xs text-muted">
                Room occupancy breakdown will appear once dashboard statistics
                are available from the API Gateway.
              </p>
            </Card>
          )}
        </div>

        <div className="lg:col-span-7">
          <OperationalShortcutsCard role={user.role} />
        </div>
      </div>

      {/* Recent Reservations */}
      <RecentReservationsCard
        reservations={reservations}
        totalElements={reservationsTotal}
        loading={reservationsLoading}
        error={reservationsError}
        onRetry={handleRetryReservations}
      />
    </div>
  );
}
