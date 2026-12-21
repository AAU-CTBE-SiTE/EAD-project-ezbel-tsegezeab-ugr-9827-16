"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BedDouble,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  User,
} from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  Pagination,
  ReservationStatusBadge,
  Select,
  SkeletonBlock,
} from "@/components/ui";
import { CancelReservationDialog } from "@/features/reservations/CancelReservationDialog";
import { useAuth } from "@/hooks/useAuth";
import { APP_ROUTES, RESERVATION_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ApiError, reservationService } from "@/services";
import {
  ALLOWED_RESERVATION_TRANSITIONS,
  type PageResponse,
  type ReservationDto,
  type ReservationStatus,
} from "@/types";

const STATUS_FILTER_OPTIONS = [
  { label: "All reservations", value: "" },
  { label: RESERVATION_STATUS_LABELS.PENDING, value: "PENDING" },
  { label: RESERVATION_STATUS_LABELS.CONFIRMED, value: "CONFIRMED" },
  { label: RESERVATION_STATUS_LABELS.CHECKED_IN, value: "CHECKED_IN" },
  { label: RESERVATION_STATUS_LABELS.CHECKED_OUT, value: "CHECKED_OUT" },
  { label: RESERVATION_STATUS_LABELS.CANCELLED, value: "CANCELLED" },
] as const;

const PAGE_SIZE = 8;

export function CustomerReservationsView() {
  const { user } = useAuth();

  const [statusFilter, setStatusFilter] = useState<ReservationStatus | "">("");
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const [data, setData] = useState<PageResponse<ReservationDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<ReservationDto | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    reservationService
      .listMine({
        page,
        size: PAGE_SIZE,
        status: statusFilter || undefined,
      })
      .then((response) => {
        if (ignore) return;
        setData(response);
        setError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setData(null);
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError(
            "Unable to load your reservations from the StayEase API Gateway."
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
  }, [page, statusFilter, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleConfirmCancel = async (reason?: string) => {
    if (!cancelTarget) return;

    setActionError(null);
    setFeedback(null);
    setCancellingId(cancelTarget.id);

    try {
      const updated = await reservationService.updateStatus(cancelTarget.id, {
        status: "CANCELLED",
        reason,
      });
      setCancelTarget(null);
      setFeedback(
        `Reservation ${updated.reservationCode} has been cancelled.`
      );
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      setCancelTarget(null);
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError(
          `Unable to cancel ${cancelTarget.reservationCode}. Please contact the front desk for assistance.`
        );
      }
    } finally {
      setCancellingId(null);
    }
  };

  const reservations = data?.content ?? [];
  const firstName = user?.fullName.trim().split(/\s+/)[0] || "Guest";

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Portal Header */}
      <div className="flex flex-col gap-5 border-b border-border/80 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium tracking-[0.22em] text-secondary uppercase">
            Guest portal
          </p>
          <h1 className="mt-2 font-display text-3xl font-normal tracking-tight text-primary sm:text-4xl">
            Welcome back, <span className="italic">{firstName}.</span>
          </h1>
          <p className="mt-2 text-sm text-muted">
            View your upcoming stays, reservation history, or cancel eligible
            bookings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={APP_ROUTES.customerProfile}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[4px] border border-border bg-surface px-4 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <span>My Profile</span>
          </Link>
          <Link
            href={APP_ROUTES.rooms}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[4px] bg-primary px-5 text-xs font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <span>Explore Rooms</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Feedback */}
      <div className="mt-6 space-y-4">
        {feedback ? (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-lg border border-status-green-border bg-status-green-bg px-4 py-3 text-status-green-fg"
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{feedback}</span>
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="cursor-pointer text-xs font-medium underline underline-offset-2"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {actionError ? (
          <ErrorMessage
            title="Cancellation failed"
            message={actionError}
            onRetry={() => setActionError(null)}
            retryLabel="Dismiss"
          />
        ) : null}
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-[220px]">
          <Select
            aria-label="Filter reservations by status"
            value={statusFilter}
            options={STATUS_FILTER_OPTIONS}
            onChange={(e) => {
              setStatusFilter(e.target.value as ReservationStatus | "");
              setPage(0);
              setLoading(true);
            }}
          />
        </div>
        {!loading && !error && data ? (
          <p className="text-xs text-muted tabular-nums">
            {data.totalElements}{" "}
            {data.totalElements === 1 ? "reservation" : "reservations"}
          </p>
        ) : null}
      </div>

      {/* Reservations List */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="p-6">
                <SkeletonBlock className="h-20 w-full" />
              </Card>
            ))}
          </div>
        ) : error ? (
          <ErrorMessage
            title="Unable to load your reservations"
            message={error}
            onRetry={handleRetry}
          />
        ) : reservations.length === 0 ? (
          <EmptyState
            icon={<CalendarCheck className="h-6 w-6" aria-hidden="true" />}
            title={
              statusFilter
                ? "No reservations with this status"
                : "You have no reservations yet"
            }
            description={
              statusFilter
                ? "Try selecting another status filter to view more of your booking history."
                : "Explore our boutique rooms and reserve your next stay whenever you are ready."
            }
            action={
              statusFilter ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setStatusFilter("");
                    setPage(0);
                    setLoading(true);
                  }}
                >
                  Show all reservations
                </Button>
              ) : (
                <Link
                  href={APP_ROUTES.rooms}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[4px] bg-primary px-5 text-xs font-medium text-white transition-colors hover:bg-primary-hover"
                >
                  <span>Browse Available Rooms</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {reservations.map((reservation) => {
              const canCancel = ALLOWED_RESERVATION_TRANSITIONS[
                reservation.status
              ]?.includes("CANCELLED");

              return (
                <Card
                  key={reservation.id}
                  className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-semibold tracking-wider text-muted uppercase">
                        {reservation.reservationCode}
                      </span>
                      <ReservationStatusBadge status={reservation.status} />
                    </div>

                    <h2 className="font-display text-2xl font-normal text-primary">
                      {reservation.roomName}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
                        Room {reservation.roomNumber}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDate(reservation.checkInDate, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        &mdash;{" "}
                        {formatDate(reservation.checkOutDate, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <span>
                        {reservation.nights}{" "}
                        {reservation.nights === 1 ? "night" : "nights"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-row items-center justify-between gap-4 border-t border-border/70 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-[11px] text-muted">Total stay</p>
                      <p className="font-display text-2xl font-normal text-primary tabular-nums">
                        {formatCurrency(
                          reservation.totalAmount,
                          reservation.currency
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`${APP_ROUTES.rooms}/${encodeURIComponent(
                          reservation.roomId
                        )}`}
                        className="inline-flex h-8 items-center justify-center rounded-md border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
                      >
                        View room
                      </Link>
                      {canCancel ? (
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={cancellingId === reservation.id}
                          onClick={() => setCancelTarget(reservation)}
                        >
                          Cancel
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </Card>
              );
            })}

            {data && data.totalPages > 1 ? (
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                totalElements={data.totalElements}
                pageSize={data.size}
                onPageChange={(nextPage) => {
                  setPage(nextPage);
                  setLoading(true);
                }}
              />
            ) : null}
          </div>
        )}
      </div>

      <CancelReservationDialog
        open={Boolean(cancelTarget)}
        reservation={cancelTarget}
        isLoading={Boolean(cancelTarget && cancellingId === cancelTarget.id)}
        onClose={() => setCancelTarget(null)}
        onConfirm={(reason) => void handleConfirmCancel(reason)}
      />
    </section>
  );
}
