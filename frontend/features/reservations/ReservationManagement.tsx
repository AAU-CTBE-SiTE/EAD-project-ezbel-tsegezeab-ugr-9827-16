"use client";

import { useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  Input,
  Pagination,
  Select,
  SkeletonBlock,
} from "@/components/ui";
import { useDebounce } from "@/hooks";
import { RESERVATION_STATUS_LABELS } from "@/lib/constants";
import { ApiError, reservationService } from "@/services";
import type {
  PageResponse,
  ReservationDto,
  ReservationStatus,
} from "@/types";
import { CancelReservationDialog } from "./CancelReservationDialog";
import { NewReservationModal } from "./NewReservationModal";
import { ReservationDetailModal } from "./ReservationDetailModal";
import { ReservationsTable } from "./ReservationsTable";

const STATUS_FILTER_OPTIONS = [
  { label: "All statuses", value: "" },
  { label: RESERVATION_STATUS_LABELS.PENDING, value: "PENDING" },
  { label: RESERVATION_STATUS_LABELS.CONFIRMED, value: "CONFIRMED" },
  { label: RESERVATION_STATUS_LABELS.CHECKED_IN, value: "CHECKED_IN" },
  { label: RESERVATION_STATUS_LABELS.CHECKED_OUT, value: "CHECKED_OUT" },
  { label: RESERVATION_STATUS_LABELS.CANCELLED, value: "CANCELLED" },
] as const;

const PAGE_SIZE = 10;

interface PendingTransition {
  reservation: ReservationDto;
  nextStatus: Exclude<ReservationStatus, "PENDING" | "CANCELLED">;
}

const TRANSITION_COPY: Record<
  PendingTransition["nextStatus"],
  { title: string; description: string; confirmLabel: string; pastTense: string }
> = {
  CONFIRMED: {
    title: "Confirm reservation?",
    description:
      "Confirming secures this room for the guest's dates. The backend verifies there are no overlapping confirmed reservations.",
    confirmLabel: "Confirm reservation",
    pastTense: "confirmed",
  },
  CHECKED_IN: {
    title: "Check in guest?",
    description:
      "This will transition the reservation to CHECKED_IN to record the guest's arrival.",
    confirmLabel: "Check in",
    pastTense: "checked in",
  },
  CHECKED_OUT: {
    title: "Check out guest?",
    description:
      "This will transition the reservation to CHECKED_OUT to complete the guest's stay.",
    confirmLabel: "Check out",
    pastTense: "checked out",
  },
};

export function ReservationManagement() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ReservationStatus | "">("");
  const [checkInFrom, setCheckInFrom] = useState("");
  const [checkInTo, setCheckInTo] = useState("");
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const debouncedSearch = useDebounce(search, 350);

  const [data, setData] = useState<PageResponse<ReservationDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [detailReservation, setDetailReservation] =
    useState<ReservationDto | null>(null);
  const [pendingTransition, setPendingTransition] =
    useState<PendingTransition | null>(null);
  const [cancelTarget, setCancelTarget] = useState<ReservationDto | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const invalidDateFilter =
    Boolean(checkInFrom) && Boolean(checkInTo) && checkInTo < checkInFrom;

  useEffect(() => {
    if (invalidDateFilter) {
      return;
    }

    let ignore = false;

    reservationService
      .list({
        page,
        size: PAGE_SIZE,
        sort: "createdAt,desc",
        search: debouncedSearch.trim() || undefined,
        status: status || undefined,
        checkInFrom: checkInFrom || undefined,
        checkInTo: checkInTo || undefined,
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
            "Unable to load reservations from the StayEase API Gateway."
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
  }, [
    page,
    debouncedSearch,
    status,
    checkInFrom,
    checkInTo,
    invalidDateFilter,
    reloadKey,
  ]);

  const triggerReload = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setStatus("");
    setCheckInFrom("");
    setCheckInTo("");
    setPage(0);
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleRequestTransition = (
    reservation: ReservationDto,
    nextStatus: ReservationStatus
  ) => {
    setActionError(null);
    setFeedback(null);

    if (nextStatus === "CANCELLED") {
      setCancelTarget(reservation);
      return;
    }
    if (
      nextStatus === "CONFIRMED" ||
      nextStatus === "CHECKED_IN" ||
      nextStatus === "CHECKED_OUT"
    ) {
      setPendingTransition({ reservation, nextStatus });
    }
  };

  const executeStatusUpdate = async (
    reservation: ReservationDto,
    nextStatus: ReservationStatus,
    reason?: string
  ) => {
    setActionError(null);
    setFeedback(null);
    setUpdatingId(reservation.id);

    try {
      const updated = await reservationService.updateStatus(reservation.id, {
        status: nextStatus,
        reason,
      });

      setData((prev) =>
        prev
          ? {
              ...prev,
              content: prev.content.map((item) =>
                item.id === updated.id ? updated : item
              ),
            }
          : prev
      );
      setDetailReservation((prev) =>
        prev?.id === updated.id ? updated : prev
      );

      setFeedback(
        `Reservation ${updated.reservationCode} updated to ${RESERVATION_STATUS_LABELS[updated.status]}.`
      );
      setPendingTransition(null);
      setCancelTarget(null);
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      setPendingTransition(null);
      setCancelTarget(null);
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError(
          `Unable to update status for ${reservation.reservationCode}. Please try again.`
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreated = (created: ReservationDto) => {
    setCreateOpen(false);
    setActionError(null);
    setFeedback(
      `Reservation ${created.reservationCode} created for ${created.guestName} (${RESERVATION_STATUS_LABELS[created.status]}).`
    );
    setPage(0);
    triggerReload();
  };

  const reservations = data?.content ?? [];
  const hasFilters = Boolean(
    search.trim() || status || checkInFrom || checkInTo
  );

  return (
    <div className="space-y-6">
      {/* Page Header (matching reservation.png) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Reservations
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Every arrival, every departure. All in one place.
          </p>
        </div>

        <Button
          onClick={() => {
            setActionError(null);
            setFeedback(null);
            setCreateOpen(true);
          }}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          className="self-start sm:self-auto"
        >
          New reservation
        </Button>
      </div>

      {/* Feedback Banners */}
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
            className="cursor-pointer text-xs font-medium underline underline-offset-2 hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {actionError ? (
        <ErrorMessage
          title="Reservation action failed"
          message={actionError}
          onRetry={() => setActionError(null)}
          retryLabel="Dismiss"
        />
      ) : null}

      {/* Combined Toolbar + Table Card (matching reservation.png) */}
      <Card className="overflow-hidden">
        <div className="border-b border-border/80 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Input
                placeholder="Search reservations..."
                aria-label="Search reservations"
                value={search}
                leftIcon={<Search className="h-4 w-4" />}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
              />
            </div>

            <div className="lg:col-span-3">
              <Select
                aria-label="Filter by status"
                value={status}
                options={STATUS_FILTER_OPTIONS}
                onChange={(e) => {
                  setStatus(e.target.value as ReservationStatus | "");
                  setPage(0);
                }}
              />
            </div>

            <div className="lg:col-span-2">
              <Input
                type="date"
                aria-label="Check-in from"
                title="Check-in from"
                value={checkInFrom}
                onChange={(e) => {
                  setCheckInFrom(e.target.value);
                  setPage(0);
                }}
              />
            </div>

            <div className="lg:col-span-2">
              <Input
                type="date"
                aria-label="Check-in to"
                title="Check-in to"
                min={checkInFrom || undefined}
                value={checkInTo}
                onChange={(e) => {
                  setCheckInTo(e.target.value);
                  setPage(0);
                }}
              />
            </div>

            <div className="flex items-center lg:col-span-1 lg:justify-end">
              {hasFilters ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  aria-label="Reset reservation filters"
                  leftIcon={
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  }
                >
                  Reset
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {invalidDateFilter ? (
          <div className="p-5 sm:p-6">
            <ErrorMessage
              title="Invalid date range"
              message="The 'Check-in to' date must be on or after the 'Check-in from' date."
            />
          </div>
        ) : loading ? (
          <div
            aria-busy="true"
            aria-label="Loading reservations"
            className="space-y-3 p-5 sm:p-6"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <SkeletonBlock key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="p-5 sm:p-6">
            <ErrorMessage
              title="Unable to load reservations"
              message={error}
              onRetry={triggerReload}
            />
          </div>
        ) : reservations.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState
              icon={<CalendarCheck className="h-6 w-6" aria-hidden="true" />}
              title={
                hasFilters
                  ? "No reservations match your filters"
                  : "No reservations recorded yet"
              }
              description={
                hasFilters
                  ? "Try clearing your search, status filter, or date range."
                  : "Create a new reservation to book an available room for a guest."
              }
              action={
                hasFilters ? (
                  <Button variant="outline" onClick={handleResetFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button
                    onClick={() => setCreateOpen(true)}
                    leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  >
                    New reservation
                  </Button>
                )
              }
              className="border-0 bg-transparent"
            />
          </div>
        ) : (
          <>
            <ReservationsTable
              reservations={reservations}
              updatingId={updatingId}
              onView={setDetailReservation}
              onRequestTransition={handleRequestTransition}
            />

            <div className="flex flex-col items-center justify-between gap-3 border-t border-border/80 bg-surface-muted/30 px-5 py-3.5 text-xs text-muted sm:flex-row">
              <p>
                Showing{" "}
                <strong className="font-semibold text-foreground tabular-nums">
                  {reservations.length}
                </strong>{" "}
                of{" "}
                <strong className="font-semibold text-foreground tabular-nums">
                  {data?.totalElements ?? reservations.length}
                </strong>{" "}
                {(data?.totalElements ?? reservations.length) === 1
                  ? "reservation"
                  : "reservations"}
              </p>
              <p>Reservation Service</p>
            </div>
          </>
        )}
      </Card>

      {data && data.totalPages > 1 ? (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          totalElements={data.totalElements}
          pageSize={data.size}
          onPageChange={setPage}
        />
      ) : null}

      {/* Create Reservation Modal */}
      {createOpen ? (
        <NewReservationModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          onCreated={handleCreated}
        />
      ) : null}

      {/* Reservation Detail Modal */}
      <ReservationDetailModal
        open={Boolean(detailReservation)}
        reservation={detailReservation}
        isUpdating={Boolean(
          detailReservation && updatingId === detailReservation.id
        )}
        onClose={() => setDetailReservation(null)}
        onRequestTransition={handleRequestTransition}
        onUpdated={(updated) => {
          setFeedback(`Reservation ${updated.reservationCode} updated.`);
          setDetailReservation(updated);
          triggerReload();
        }}
      />

      {/* Lifecycle Transition Confirmation Dialog */}
      {pendingTransition ? (
        <ConfirmDialog
          open={Boolean(pendingTransition)}
          title={TRANSITION_COPY[pendingTransition.nextStatus].title}
          description={`${pendingTransition.reservation.reservationCode} (${pendingTransition.reservation.guestName}, Room ${pendingTransition.reservation.roomNumber}) — ${TRANSITION_COPY[pendingTransition.nextStatus].description}`}
          confirmLabel={
            TRANSITION_COPY[pendingTransition.nextStatus].confirmLabel
          }
          isLoading={updatingId === pendingTransition.reservation.id}
          onClose={() => setPendingTransition(null)}
          onConfirm={() =>
            void executeStatusUpdate(
              pendingTransition.reservation,
              pendingTransition.nextStatus
            )
          }
        />
      ) : null}

      {/* Cancel Reservation Dialog (with optional reason) */}
      <CancelReservationDialog
        open={Boolean(cancelTarget)}
        reservation={cancelTarget}
        isLoading={Boolean(cancelTarget && updatingId === cancelTarget.id)}
        onClose={() => setCancelTarget(null)}
        onConfirm={(reason) => {
          if (cancelTarget) {
            void executeStatusUpdate(cancelTarget, "CANCELLED", reason);
          }
        }}
      />
    </div>
  );
}
