"use client";

import { Eye } from "lucide-react";
import {
  ReservationStatusBadge,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  ALLOWED_RESERVATION_TRANSITIONS,
  type ReservationDto,
  type ReservationStatus,
} from "@/types";

export interface ReservationsTableProps {
  reservations: ReservationDto[];
  updatingId: string | null;
  onView: (reservation: ReservationDto) => void;
  onRequestTransition: (
    reservation: ReservationDto,
    nextStatus: ReservationStatus
  ) => void;
}

const TRANSITION_BUTTON_META: Record<
  Exclude<ReservationStatus, "PENDING">,
  { label: string; className: string }
> = {
  CONFIRMED: {
    label: "Confirm",
    className:
      "border-status-green-border bg-status-green-bg text-status-green-fg hover:brightness-95",
  },
  CHECKED_IN: {
    label: "Check in",
    className:
      "border-status-green-border bg-status-green-bg text-status-green-fg hover:brightness-95",
  },
  CHECKED_OUT: {
    label: "Check out",
    className:
      "border-status-green-border bg-status-green-bg text-status-green-fg hover:brightness-95",
  },
  CANCELLED: {
    label: "Cancel",
    className:
      "border-status-red-border bg-status-red-bg text-status-red-fg hover:brightness-95",
  },
};

export function ReservationsTable({
  reservations,
  updatingId,
  onView,
  onRequestTransition,
}: ReservationsTableProps) {
  return (
    <TableContainer className="rounded-none border-x-0 border-b-0 shadow-none">
      <Table className="min-w-[760px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Guest / Reservation</TableHead>
            <TableHead>Room</TableHead>
            <TableHead>Dates</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reservations.map((reservation) => {
            const allowedTransitions =
              ALLOWED_RESERVATION_TRANSITIONS[reservation.status] ?? [];
            const isUpdating = updatingId === reservation.id;

            return (
              <TableRow key={reservation.id}>
                <TableCell>
                  <button
                    type="button"
                    onClick={() => onView(reservation)}
                    className="cursor-pointer text-left transition-colors hover:text-primary"
                  >
                    <p className="font-medium text-foreground">
                      {reservation.guestName}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {reservation.reservationCode} &middot;{" "}
                      {reservation.guestEmail}
                    </p>
                  </button>
                </TableCell>

                <TableCell className="whitespace-nowrap">
                  <p className="font-medium text-foreground tabular-nums">
                    {reservation.roomNumber}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {reservation.roomName}
                  </p>
                </TableCell>

                <TableCell className="whitespace-nowrap tabular-nums">
                  <p className="text-xs text-foreground">
                    {formatDate(reservation.checkInDate, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatDate(reservation.checkOutDate, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    ({reservation.nights}{" "}
                    {reservation.nights === 1 ? "night" : "nights"})
                  </p>
                </TableCell>

                <TableCell>
                  <ReservationStatusBadge status={reservation.status} />
                </TableCell>

                <TableCell className="text-right font-semibold whitespace-nowrap text-foreground tabular-nums">
                  {formatCurrency(
                    reservation.totalAmount,
                    reservation.currency
                  )}
                </TableCell>

                <TableCell className="text-right">
                  <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                    {allowedTransitions.map((nextStatus) => {
                      if (nextStatus === "PENDING") return null;
                      const meta = TRANSITION_BUTTON_META[nextStatus];

                      return (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            onRequestTransition(reservation, nextStatus)
                          }
                          className={`inline-flex h-7 cursor-pointer items-center justify-center rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap transition-all disabled:cursor-not-allowed disabled:opacity-55 ${meta.className}`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => onView(reservation)}
                      aria-label={`View details for ${reservation.reservationCode}`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-border bg-surface text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
