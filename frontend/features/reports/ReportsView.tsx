"use client";

import { useEffect, useState } from "react";
import { BarChart3, RotateCcw } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorMessage,
  Input,
  ReservationStatusBadge,
  SkeletonBlock,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { ROOM_CATEGORY_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import { ApiError, reportService } from "@/services";
import type { AnalyticsReportDto } from "@/types";
import { RevenueTrendChart } from "./RevenueTrendChart";

function getDefaultDateRange(): { from: string; to: string } {
  const now = new Date();
  const to = formatIsoDate(now);
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return { from: formatIsoDate(start), to };
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function ReportsView() {
  const defaults = getDefaultDateRange();

  const [from, setFrom] = useState(defaults.from);
  const [to, setTo] = useState(defaults.to);
  const [reloadKey, setReloadKey] = useState(0);

  const [report, setReport] = useState<AnalyticsReportDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const invalidRange = Boolean(from) && Boolean(to) && to < from;

  useEffect(() => {
    if (!from || !to || invalidRange) return;

    let ignore = false;

    reportService
      .getAnalytics({ from, to })
      .then((response) => {
        if (ignore) return;
        setReport(response);
        setError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setReport(null);
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError(
            "Unable to load analytics reports from the StayEase API Gateway."
          );
        }
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [from, to, invalidRange, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleResetRange = () => {
    const nextDefaults = getDefaultDateRange();
    setFrom(nextDefaults.from);
    setTo(nextDefaults.to);
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const isCustomRange = from !== defaults.from || to !== defaults.to;

  return (
    <div className="space-y-6">
      {/* Header matching reports.png */}
      <div>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Turn a good stay into a great strategy.
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          A clear view of occupancy, revenue, and reservation performance from
          live backend records.
        </p>
      </div>

      {/* Date Range Toolbar */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid w-full gap-4 sm:max-w-md sm:grid-cols-2">
            <Input
              label="From"
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setLoading(true);
              }}
            />
            <Input
              label="To"
              type="date"
              min={from || undefined}
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setLoading(true);
              }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isCustomRange ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleResetRange}
                leftIcon={
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                Reset dates
              </Button>
            ) : null}
            <p className="text-xs text-muted">
              Filters apply to all analytics figures below.
            </p>
          </div>
        </div>
      </Card>

      {invalidRange ? (
        <ErrorMessage
          title="Invalid date range"
          message="The 'To' date must be on or after the 'From' date."
        />
      ) : loading ? (
        <div aria-busy="true" aria-label="Loading analytics" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="space-y-3 p-5">
                <SkeletonBlock className="h-3.5 w-28" />
                <SkeletonBlock className="h-9 w-24" />
              </Card>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="p-6 lg:col-span-8">
              <SkeletonBlock className="h-56 w-full" />
            </Card>
            <Card className="p-6 lg:col-span-4">
              <SkeletonBlock className="h-56 w-full" />
            </Card>
          </div>
        </div>
      ) : error ? (
        <ErrorMessage
          title="Unable to load reports"
          message={error}
          onRetry={handleRetry}
        />
      ) : !report ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" aria-hidden="true" />}
          title="No analytics available"
          description="No report payload was returned for the selected period."
        />
      ) : (
        <>
          {/* KPI Summary Row */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="p-5 sm:p-6">
              <p className="text-xs font-medium text-muted">Current occupancy</p>
              <p className="mt-3 font-sans text-3xl font-semibold text-foreground tabular-nums">
                {Math.round(report.occupancyRate)}%
              </p>
            </Card>
            <Card className="p-5 sm:p-6">
              <p className="text-xs font-medium text-muted">Total revenue</p>
              <p className="mt-3 font-sans text-3xl font-semibold text-foreground tabular-nums">
                {formatCurrency(report.totalRevenue, report.currency)}
              </p>
            </Card>
            <Card className="p-5 sm:p-6">
              <p className="text-xs font-medium text-muted">
                Reservations in range
              </p>
              <p className="mt-3 font-sans text-3xl font-semibold text-foreground tabular-nums">
                {report.totalReservations}
              </p>
            </Card>
            <Card className="p-5 sm:p-6">
              <p className="text-xs font-medium text-muted">
                Average daily rate
              </p>
              <p className="mt-3 font-sans text-3xl font-semibold text-foreground tabular-nums">
                {formatCurrency(report.averageDailyRate, report.currency)}
              </p>
            </Card>
          </div>

          {/* Trend Chart + Category Performance */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle className="font-sans text-base font-semibold">
                  Revenue trends
                </CardTitle>
                <CardDescription className="text-xs">
                  Daily revenue reported between {report.from} and {report.to}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RevenueTrendChart
                  points={report.revenueTrends}
                  currency={report.currency}
                />
              </CardContent>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle className="font-sans text-base font-semibold">
                  Rooms by category
                </CardTitle>
                <CardDescription className="text-xs">
                  Bookings, revenue, and occupancy by room tier.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {report.categoryPerformance.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted">
                    No category performance data returned.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {report.categoryPerformance.map((item) => {
                      const pct = Math.max(
                        0,
                        Math.min(100, Math.round(item.occupancyRate))
                      );
                      return (
                        <div key={item.category} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-foreground">
                              {ROOM_CATEGORY_LABELS[item.category]}
                            </span>
                            <span className="text-muted tabular-nums">
                              {item.bookingsCount}{" "}
                              {item.bookingsCount === 1 ? "booking" : "bookings"}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full rounded-full bg-primary transition-all"
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-muted tabular-nums">
                            <span>{pct}% occupancy</span>
                            <span>
                              {formatCurrency(item.revenue, report.currency)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Reservation Status Distribution Table */}
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="font-sans text-base font-semibold">
                Reservation statistics
              </CardTitle>
              <CardDescription className="text-xs">
                Breakdown by reservation lifecycle status.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 sm:p-0">
              {report.statusDistribution.length === 0 ? (
                <p className="p-6 text-center text-xs text-muted">
                  No reservation status statistics returned for this period.
                </p>
              ) : (
                <TableContainer className="rounded-none border-0 shadow-none">
                  <Table className="min-w-[480px]">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Status</TableHead>
                        <TableHead>Reservations</TableHead>
                        <TableHead className="text-right">Share</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.statusDistribution.map((row) => (
                        <TableRow key={row.status}>
                          <TableCell>
                            <ReservationStatusBadge status={row.status} />
                          </TableCell>
                          <TableCell className="font-medium tabular-nums">
                            {row.count}
                          </TableCell>
                          <TableCell className="text-right text-muted tabular-nums">
                            {Math.round(row.percentage)}%
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
