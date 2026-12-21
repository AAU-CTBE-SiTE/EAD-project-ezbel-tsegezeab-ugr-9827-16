"use client";

import { useEffect, useState } from "react";
import {
  BedDouble,
  Calendar,
  Info,
  Mail,
  User,
  Users,
} from "lucide-react";
import {
  Button,
  ErrorMessage,
  LoadingState,
  Modal,
  ReservationStatusBadge,
} from "@/components/ui";
import { ROOM_CATEGORY_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ApiError, reservationService } from "@/services";
import {
  ALLOWED_RESERVATION_TRANSITIONS,
  type ReservationDto,
  type ReservationStatus,
} from "@/types";

export interface ReservationDetailModalProps {
  open: boolean;
  reservation: ReservationDto | null;
  isUpdating: boolean;
  onClose: () => void;
  onRequestTransition: (
    reservation: ReservationDto,
    nextStatus: ReservationStatus
  ) => void;
}

const ACTION_META: Record<
  Exclude<ReservationStatus, "PENDING">,
  { label: string; variant: "primary" | "danger" }
> = {
  CONFIRMED: { label: "Confirm reservation", variant: "primary" },
  CHECKED_IN: { label: "Check in guest", variant: "primary" },
  CHECKED_OUT: { label: "Check out guest", variant: "primary" },
  CANCELLED: { label: "Cancel reservation", variant: "danger" },
};

export function ReservationDetailModal({
  open,
  reservation,
  isUpdating,
  onClose,
  onRequestTransition,
}: ReservationDetailModalProps) {
  const [freshReservation, setFreshReservation] =
    useState<ReservationDto | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !reservation) {
      return;
    }

    let ignore = false;
    const id = reservation.id;

    Promise.resolve().then(() => {
      if (ignore) return;
      setFreshReservation(reservation);
      setRefreshing(true);
      setRefreshError(null);
    });

    reservationService
      .getById(id)
      .then((response) => {
        if (ignore) return;
        setFreshReservation(response);
        setRefreshError(null);
      })
      .catch((err) => {
        if (ignore) return;
        if (err instanceof ApiError) {
          setRefreshError(err.message);
        } else {
          setRefreshError(
            "Unable to refresh latest reservation details from the API Gateway."
          );
        }
      })
      .finally(() => {
        if (ignore) return;
        setRefreshing(false);
      });

    return () => {
      ignore = true;
    };
  }, [open, reservation]);

  const current =
    open && reservation
      ? freshReservation?.id === reservation.id
        ? freshReservation
        : reservation
      : null;

  if (!current) return null;

  const allowedTransitions =
    ALLOWED_RESERVATION_TRANSITIONS[current.status] ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={current.reservationCode}
      description={`Reservation details for ${current.guestName}`}
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            {allowedTransitions.map((nextStatus) => {
              if (nextStatus === "PENDING") return null;
              const meta = ACTION_META[nextStatus];
              return (
                <Button
                  key={nextStatus}
                  size="sm"
                  variant={meta.variant}
                  disabled={isUpdating}
                  onClick={() => onRequestTransition(current, nextStatus)}
                >
                  {meta.label}
                </Button>
              );
            })}
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {refreshing ? (
          <LoadingState
            message="Refreshing reservation details..."
            size="sm"
            className="py-2"
          />
        ) : null}

        {refreshError ? (
          <ErrorMessage
            title="Showing last loaded record"
            message={refreshError}
          />
        ) : null}

        {/* Summary banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-sage/75 px-4 py-3">
          <div className="flex items-center gap-3">
            <ReservationStatusBadge status={current.status} />
            <span className="text-xs font-medium text-primary">
              {current.nights} {current.nights === 1 ? "night" : "nights"}
            </span>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-primary/75">Total stay</p>
            <p className="font-sans text-xl font-semibold text-primary tabular-nums">
              {formatCurrency(current.totalAmount, current.currency)}
            </p>
          </div>
        </div>

        {/* Guest & Room cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2.5 rounded-lg border border-border bg-background/60 p-4">
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Guest
            </p>
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <User className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{current.guestName}</span>
            </p>
            <p className="flex items-center gap-2 text-xs text-muted">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{current.guestEmail}</span>
            </p>
            <p className="flex items-center gap-2 text-xs text-muted">
              <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {current.numberOfGuests}{" "}
                {current.numberOfGuests === 1 ? "guest" : "guests"}
              </span>
            </p>
          </div>

          <div className="space-y-2.5 rounded-lg border border-border bg-background/60 p-4">
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Room
            </p>
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <BedDouble className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Room {current.roomNumber}</span>
            </p>
            <p className="text-xs text-foreground">{current.roomName}</p>
            <p className="text-xs text-muted">
              {ROOM_CATEGORY_LABELS[current.roomCategory]} &middot;{" "}
              {formatCurrency(current.pricePerNight, current.currency)} / night
            </p>
          </div>
        </div>

        {/* Dates */}
        <div className="grid gap-4 rounded-lg border border-border bg-background/60 p-4 sm:grid-cols-2">
          <div className="flex items-start gap-2.5">
            <Calendar
              className="mt-0.5 h-4 w-4 text-primary"
              aria-hidden="true"
            />
            <div>
              <p className="text-[11px] font-medium text-muted">Check-in</p>
              <p className="text-sm font-semibold text-foreground">
                {formatDate(current.checkInDate, {
                  weekday: "short",
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Calendar
              className="mt-0.5 h-4 w-4 text-primary"
              aria-hidden="true"
            />
            <div>
              <p className="text-[11px] font-medium text-muted">Check-out</p>
              <p className="text-sm font-semibold text-foreground">
                {formatDate(current.checkOutDate, {
                  weekday: "short",
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>
        </div>

        {/* Special Requests */}
        {current.specialRequests ? (
          <div className="rounded-lg border border-border bg-surface p-4">
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Special requests
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground">
              {current.specialRequests}
            </p>
          </div>
        ) : null}

        {/* Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-[11px] text-muted">
          <span>
            Created:{" "}
            {formatDate(current.createdAt, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {current.updatedAt ? (
            <span>
              Updated:{" "}
              {formatDate(current.updatedAt, {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          ) : null}
        </div>

        {/* Pending edit contract notice */}
        <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-3 text-xs text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="leading-relaxed">
            Editing reservation dates, room assignment, guest count, or special
            requests requires a backend update endpoint (
            <code className="rounded bg-surface px-1 py-0.5 text-[11px]">
              PUT /api/v1/reservations/&#123;id&#125;
            </code>
            ), which is not yet defined in the current API contract. Lifecycle
            status transitions are enabled above.
          </p>
        </div>
      </div>
    </Modal>
  );
}
