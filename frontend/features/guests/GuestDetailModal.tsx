"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CreditCard,
  Globe,
  Info,
  Mail,
  MapPin,
  Pencil,
  Phone,
} from "lucide-react";
import {
  Button,
  ErrorMessage,
  LoadingState,
  Modal,
  ReservationStatusBadge,
} from "@/components/ui";
import { APP_ROUTES } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ApiError, guestService } from "@/services";
import type { GuestDto, ReservationDto } from "@/types";

export interface GuestDetailModalProps {
  open: boolean;
  guest: GuestDto | null;
  onClose: () => void;
  onEdit: (guest: GuestDto) => void;
}

export function GuestDetailModal({
  open,
  guest,
  onClose,
  onEdit,
}: GuestDetailModalProps) {
  const [freshGuest, setFreshGuest] = useState<GuestDto | null>(null);
  const [reservations, setReservations] = useState<ReservationDto[]>([]);
  const [reservationsLoading, setReservationsLoading] = useState(false);
  const [reservationsError, setReservationsError] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!open || !guest) return;

    let ignore = false;
    const id = guest.id;

    Promise.resolve().then(() => {
      if (ignore) return;
      setFreshGuest(guest);
      setReservations([]);
      setReservationsLoading(true);
      setReservationsError(null);
    });

    guestService
      .getById(id)
      .then((response) => {
        if (ignore) return;
        setFreshGuest(response);
      })
      .catch(() => {
        // Keep last loaded guest record if detail refresh fails.
      });

    guestService
      .getReservations(id)
      .then((response) => {
        if (ignore) return;
        setReservations(response.content);
        setReservationsError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setReservations([]);
        if (err instanceof ApiError) {
          setReservationsError(err.message);
        } else {
          setReservationsError(
            "Unable to load reservation history from the API Gateway."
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
  }, [open, guest]);

  const current =
    open && guest
      ? freshGuest?.id === guest.id
        ? freshGuest
        : guest
      : null;

  if (!current) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Guest profile"
      description={`StayEase guest record for ${current.fullName}`}
      size="md"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <Link
            href={APP_ROUTES.dashboardReservations}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <span>Open Reservations</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              size="sm"
              onClick={() => onEdit(current)}
              leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Edit guest
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Identity & contact matching view guests.png */}
        <div className="space-y-3">
          <h3 className="font-sans text-lg font-semibold text-foreground">
            {current.fullName}
          </h3>

          <div className="space-y-2 text-sm text-muted">
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-primary/75" aria-hidden="true" />
              <span className="break-all">{current.email}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-primary/75" aria-hidden="true" />
              <span className="tabular-nums">{current.phone}</span>
            </p>
            {current.address ? (
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary/75" aria-hidden="true" />
                <span>{current.address}</span>
              </p>
            ) : null}
            {current.nationality ? (
              <p className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 shrink-0 text-primary/75" aria-hidden="true" />
                <span>{current.nationality}</span>
              </p>
            ) : null}
            {current.idDocumentNumber ? (
              <p className="flex items-center gap-2.5">
                <CreditCard className="h-4 w-4 shrink-0 text-primary/75" aria-hidden="true" />
                <span>ID / Passport: {current.idDocumentNumber}</span>
              </p>
            ) : null}
          </div>

          {current.notes ? (
            <div className="rounded-lg border border-border bg-background/60 p-3.5 text-xs leading-relaxed text-foreground">
              <p className="font-semibold text-muted">Notes</p>
              <p className="mt-1">{current.notes}</p>
            </div>
          ) : null}
        </div>

        {/* Reservation History */}
        <div className="space-y-3 border-t border-border/80 pt-5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-sans text-sm font-semibold text-foreground">
              Reservation history
            </h4>
            {typeof current.totalStays === "number" ? (
              <span className="text-xs text-muted tabular-nums">
                {current.totalStays}{" "}
                {current.totalStays === 1 ? "stay" : "stays"}
              </span>
            ) : null}
          </div>

          {reservationsLoading ? (
            <LoadingState
              message="Loading reservation history..."
              size="sm"
              className="py-4"
            />
          ) : reservationsError ? (
            <ErrorMessage
              title="Unable to load history"
              message={reservationsError}
            />
          ) : reservations.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-background/50 px-4 py-6 text-center text-xs text-muted">
              No reservations recorded for this guest yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {reservations.map((reservation) => (
                <div
                  key={reservation.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {reservation.reservationCode} &middot; Room{" "}
                      {reservation.roomNumber}
                    </p>
                    <p className="mt-0.5 text-xs text-muted tabular-nums">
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
                      })}{" "}
                      &middot;{" "}
                      {formatCurrency(
                        reservation.totalAmount,
                        reservation.currency
                      )}
                    </p>
                  </div>
                  <ReservationStatusBadge status={reservation.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Document missing delete contract honestly */}
        <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-3 text-xs text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="leading-relaxed">
            Guest deletion is not available because no{" "}
            <code className="rounded bg-surface px-1 py-0.5 text-[11px]">
              DELETE /api/v1/guests/&#123;id&#125;
            </code>{" "}
            endpoint is defined in the current backend API contract.
          </p>
        </div>
      </div>
    </Modal>
  );
}
