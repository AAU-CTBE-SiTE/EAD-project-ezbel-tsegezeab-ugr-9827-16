"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  BedDouble,
  Calendar,
  Mail,
  Pencil,
  User,
  Users,
} from "lucide-react";
import {
  Button,
  ErrorMessage,
  Input,
  LoadingState,
  Modal,
  ReservationStatusBadge,
  Select,
  Textarea,
} from "@/components/ui";
import { ROOM_CATEGORY_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  getNextDayIso,
  getTodayIso,
  isNotPastDate,
  isValidDateRange,
} from "@/lib/validation";
import { ApiError, reservationService, roomService } from "@/services";
import {
  ALLOWED_RESERVATION_TRANSITIONS,
  type ReservationDto,
  type ReservationStatus,
  type RoomDto,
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
  onUpdated?: (updated: ReservationDto) => void;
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
  onUpdated,
}: ReservationDetailModalProps) {
  const [freshReservation, setFreshReservation] =
    useState<ReservationDto | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [rooms, setRooms] = useState<RoomDto[]>([]);
  const [editRoomId, setEditRoomId] = useState("");
  const [editCheckIn, setEditCheckIn] = useState("");
  const [editCheckOut, setEditCheckOut] = useState("");
  const [editGuests, setEditGuests] = useState("1");
  const [editRequests, setEditRequests] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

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
      setEditing(false);
      setSaveError(null);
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

  const canEdit =
    current.status === "PENDING" || current.status === "CONFIRMED";

  const startEditing = () => {
    setEditRoomId(String(current.roomId));
    setEditCheckIn(current.checkInDate);
    setEditCheckOut(current.checkOutDate);
    setEditGuests(String(current.numberOfGuests));
    setEditRequests(current.specialRequests ?? "");
    setSaveError(null);
    setEditing(true);

    roomService
      .list({ page: 0, size: 50 })
      .then((res) => setRooms(res.content))
      .catch(() => setRooms([]));
  };

  const handleSaveEdit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveError(null);

    if (!editCheckIn) {
      setSaveError("Check-in date is required.");
      return;
    }
    if (editCheckIn !== current.checkInDate && !isNotPastDate(editCheckIn)) {
      setSaveError("New check-in date cannot be in the past.");
      return;
    }
    if (!isValidDateRange(editCheckIn, editCheckOut)) {
      setSaveError("Check-out date must be after check-in date.");
      return;
    }
    const parsedGuests = Number(editGuests);
    if (!Number.isInteger(parsedGuests) || parsedGuests < 1) {
      setSaveError("Number of guests must be at least 1.");
      return;
    }

    setSaving(true);
    try {
      const updated = await reservationService.update(current.id, {
        roomId: editRoomId,
        checkInDate: editCheckIn,
        checkOutDate: editCheckOut,
        numberOfGuests: parsedGuests,
        specialRequests: editRequests.trim() || undefined,
      });
      setFreshReservation(updated);
      setEditing(false);
      onUpdated?.(updated);
    } catch (err) {
      setSaveError(
        err instanceof ApiError
          ? err.message
          : "Unable to update reservation right now."
      );
    } finally {
      setSaving(false);
    }
  };

  const allowedTransitions =
    ALLOWED_RESERVATION_TRANSITIONS[current.status] ?? [];

  const roomOptions =
    rooms.length > 0
      ? rooms.map((r) => ({
          label: `Room ${r.roomNumber} · ${ROOM_CATEGORY_LABELS[r.category]} (${formatCurrency(
            r.pricePerNight,
            r.currency
          )}/night)`,
          value: String(r.id),
        }))
      : [
          {
            label: `Room ${current.roomNumber} · ${current.roomName}`,
            value: String(current.roomId),
          },
        ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={current.reservationCode}
      description={
        editing
          ? `Edit reservation for ${current.guestName}`
          : `Reservation details for ${current.guestName}`
      }
      size="lg"
      footer={
        editing ? (
          <div className="flex w-full items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={saving}
              onClick={() => setEditing(false)}
            >
              Cancel edit
            </Button>
            <Button
              type="submit"
              form="edit-reservation-form"
              size="sm"
              isLoading={saving}
            >
              Save changes
            </Button>
          </div>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onClose}>
                Close
              </Button>
              {canEdit ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={startEditing}
                  leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Edit details
                </Button>
              ) : null}
            </div>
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
        )
      }
    >
      {editing ? (
        <form
          id="edit-reservation-form"
          onSubmit={(e) => void handleSaveEdit(e)}
          noValidate
          className="space-y-4"
        >
          {saveError ? (
            <ErrorMessage title="Unable to save changes" message={saveError} />
          ) : null}

          <Select
            label="Room"
            required
            value={editRoomId}
            options={roomOptions}
            onChange={(e) => setEditRoomId(e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Check-in"
              type="date"
              required
              min={
                current.checkInDate < getTodayIso()
                  ? undefined
                  : getTodayIso()
              }
              value={editCheckIn}
              onChange={(e) => {
                const nextIn = e.target.value;
                setEditCheckIn(nextIn);
                if (editCheckOut && nextIn && editCheckOut <= nextIn) {
                  setEditCheckOut("");
                }
              }}
            />
            <Input
              label="Check-out"
              type="date"
              required
              min={editCheckIn ? getNextDayIso(editCheckIn) : getNextDayIso(getTodayIso())}
              value={editCheckOut}
              onChange={(e) => setEditCheckOut(e.target.value)}
            />
            <Input
              label="Guests"
              type="number"
              required
              min={1}
              value={editGuests}
              onChange={(e) => setEditGuests(e.target.value)}
            />
          </div>

          <Textarea
            label="Special requests"
            rows={3}
            value={editRequests}
            onChange={(e) => setEditRequests(e.target.value)}
          />
        </form>
      ) : (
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
      </div>
      )}
    </Modal>
  );
}
