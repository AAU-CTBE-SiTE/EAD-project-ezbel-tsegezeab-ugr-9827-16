"use client";

import { useEffect, useState } from "react";
import {
  BedDouble,
  CheckCircle2,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
  Tags,
} from "lucide-react";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  Input,
  Pagination,
  Select,
  SkeletonBlock,
} from "@/components/ui";
import { useAuth, useDebounce } from "@/hooks";
import { ROOM_CATEGORY_LABELS, ROOM_STATUS_LABELS } from "@/lib/constants";
import { ApiError, reportService, roomService } from "@/services";
import type {
  DashboardSummaryDto,
  PageResponse,
  RoomCategory,
  RoomDto,
  RoomStatus,
} from "@/types";
import { RoomDetailModal } from "./RoomDetailModal";
import { RoomFormModal } from "./RoomFormModal";
import { RoomTypesModal } from "./RoomTypesModal";
import { RoomsGrid } from "./RoomsGrid";
import { RoomsTable } from "./RoomsTable";

const CATEGORY_FILTER_OPTIONS = [
  { label: "All categories", value: "" },
  { label: ROOM_CATEGORY_LABELS.SINGLE, value: "SINGLE" },
  { label: ROOM_CATEGORY_LABELS.DOUBLE, value: "DOUBLE" },
  { label: ROOM_CATEGORY_LABELS.DELUXE, value: "DELUXE" },
  { label: ROOM_CATEGORY_LABELS.SUITE, value: "SUITE" },
] as const;

const STATUS_FILTER_OPTIONS = [
  { label: "All statuses", value: "" },
  { label: ROOM_STATUS_LABELS.AVAILABLE, value: "AVAILABLE" },
  { label: ROOM_STATUS_LABELS.OCCUPIED, value: "OCCUPIED" },
  { label: ROOM_STATUS_LABELS.MAINTENANCE, value: "MAINTENANCE" },
  { label: ROOM_STATUS_LABELS.INACTIVE, value: "INACTIVE" },
] as const;

const PAGE_SIZE = 9;

export function RoomManagement() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN";

  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<RoomCategory | "">("");
  const [status, setStatus] = useState<RoomStatus | "">("");
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const debouncedSearch = useDebounce(search, 350);

  const [data, setData] = useState<PageResponse<RoomDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null);

  // Feedback banners
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Modals & confirmation states
  const [formOpen, setFormOpen] = useState(false);
  const [typesOpen, setTypesOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomDto | null>(null);
  const [detailRoom, setDetailRoom] = useState<RoomDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RoomDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);

  // Load room page from GET /api/v1/rooms
  useEffect(() => {
    let ignore = false;

    roomService
      .list({
        page,
        size: PAGE_SIZE,
        search: debouncedSearch.trim() || undefined,
        category: category || undefined,
        status: status || undefined,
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
            "Unable to load rooms from the StayEase API Gateway."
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
  }, [page, debouncedSearch, category, status, reloadKey]);

  // Load optional live summary counters from GET /api/v1/reports/dashboard
  useEffect(() => {
    let ignore = false;

    reportService
      .getDashboardSummary()
      .then((response) => {
        if (ignore) return;
        setSummary(response);
      })
      .catch(() => {
        if (ignore) return;
        setSummary(null);
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const triggerReload = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setCategory("");
    setStatus("");
    setPage(0);
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleOpenCreate = () => {
    setActionError(null);
    setFeedback(null);
    setEditingRoom(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (room: RoomDto) => {
    setActionError(null);
    setFeedback(null);
    setDetailRoom(null);
    setEditingRoom(room);
    setFormOpen(true);
  };

  const handleRoomSaved = (savedRoom: RoomDto, mode: "create" | "edit") => {
    setFormOpen(false);
    setEditingRoom(null);
    setActionError(null);
    setFeedback(
      mode === "create"
        ? `Room ${savedRoom.roomNumber} has been added.`
        : `Room ${savedRoom.roomNumber} has been updated.`
    );
    triggerReload();
  };

  const handleChangeStatus = async (room: RoomDto, nextStatus: RoomStatus) => {
    if (room.status === nextStatus) return;

    setActionError(null);
    setFeedback(null);
    setStatusUpdatingId(room.id);

    try {
      const updated = await roomService.updateStatus(room.id, {
        status: nextStatus,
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
      setDetailRoom((prev) => (prev?.id === updated.id ? updated : prev));
      setFeedback(
        `Room ${updated.roomNumber} status updated to ${ROOM_STATUS_LABELS[updated.status]}.`
      );
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError(
          `Unable to update status for Room ${room.roomNumber}. Please try again.`
        );
      }
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setActionError(null);
    setFeedback(null);
    setIsDeleting(true);

    try {
      await roomService.remove(deleteTarget.id);
      const removedNumber = deleteTarget.roomNumber;
      setDeleteTarget(null);
      setDetailRoom(null);
      setFeedback(`Room ${removedNumber} has been deleted.`);
      triggerReload();
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError(
          `Unable to delete Room ${deleteTarget.roomNumber}. It may have active reservations.`
        );
      }
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const rooms = data?.content ?? [];
  const hasFilters = Boolean(search.trim() || category || status);

  return (
    <div className="space-y-6">
      {/* Page Header (matching rooms.png) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Rooms, ready for every stay.
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {canManage
              ? "A thoughtful space for every guest. Manage your rooms with ease."
              : "Browse live room inventory, availability, pricing, and specifications."}
          </p>

          {summary ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5 text-foreground">
                <BedDouble className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                <strong className="font-semibold tabular-nums">
                  {summary.totalRooms}
                </strong>{" "}
                <span className="text-muted">Total rooms</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-status-green-fg"
                  aria-hidden="true"
                />
                <strong className="font-semibold text-foreground tabular-nums">
                  {summary.availableRooms}
                </strong>{" "}
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-status-blue-fg"
                  aria-hidden="true"
                />
                <strong className="font-semibold text-foreground tabular-nums">
                  {summary.occupiedRooms}
                </strong>{" "}
                Occupied
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-status-amber-fg"
                  aria-hidden="true"
                />
                <strong className="font-semibold text-foreground tabular-nums">
                  {summary.maintenanceRooms}
                </strong>{" "}
                Maintenance
              </span>
            </div>
          ) : !loading && data ? (
            <p className="mt-4 text-xs text-muted">
              Showing{" "}
              <strong className="font-semibold text-foreground tabular-nums">
                {data.totalElements}
              </strong>{" "}
              {data.totalElements === 1 ? "room" : "rooms"} matching current
              filters
            </p>
          ) : null}
        </div>

        {canManage ? (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Button
              variant="secondary"
              onClick={() => setTypesOpen(true)}
              leftIcon={<Tags className="h-4 w-4" aria-hidden="true" />}
            >
              Room types
            </Button>
            <Button
              onClick={handleOpenCreate}
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              Add room
            </Button>
          </div>
        ) : null}
      </div>

      {/* Feedback / Action Errors */}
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
          title="Room action failed"
          message={actionError}
          onRetry={() => setActionError(null)}
          retryLabel="Dismiss"
        />
      ) : null}

      {/* Filter Toolbar & View Toggle */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-3 lg:max-w-3xl">
          <Input
            placeholder="Search rooms..."
            aria-label="Search rooms"
            value={search}
            leftIcon={<Search className="h-4 w-4" />}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
          <Select
            aria-label="Filter by category"
            value={category}
            options={CATEGORY_FILTER_OPTIONS}
            onChange={(e) => {
              setCategory(e.target.value as RoomCategory | "");
              setPage(0);
            }}
          />
          <Select
            aria-label="Filter by status"
            value={status}
            options={STATUS_FILTER_OPTIONS}
            onChange={(e) => {
              setStatus(e.target.value as RoomStatus | "");
              setPage(0);
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 lg:justify-end">
          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Reset
            </Button>
          ) : null}

          <div
            role="group"
            aria-label="Room view mode"
            className="inline-flex items-center rounded-md border border-border bg-background p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              aria-label="Grid view"
              className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[5px] transition-colors ${
                viewMode === "grid"
                  ? "bg-sage text-primary shadow-xs"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-pressed={viewMode === "table"}
              aria-label="Table view"
              className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[5px] transition-colors ${
                viewMode === "table"
                  ? "bg-sage text-primary shadow-xs"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Room Listing */}
      {loading ? (
        viewMode === "grid" ? (
          <div
            aria-busy="true"
            aria-label="Loading rooms"
            className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-xl border border-border bg-surface shadow-card"
              >
                <SkeletonBlock className="aspect-[16/10] w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <SkeletonBlock className="h-3 w-24" />
                  <SkeletonBlock className="h-6 w-36" />
                  <SkeletonBlock className="h-4 w-full" />
                  <SkeletonBlock className="h-8 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            aria-busy="true"
            aria-label="Loading rooms table"
            className="space-y-3 rounded-xl border border-border bg-surface p-5 shadow-card"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <SkeletonBlock key={index} className="h-12 w-full" />
            ))}
          </div>
        )
      ) : error ? (
        <ErrorMessage
          title="Unable to load rooms"
          message={error}
          onRetry={triggerReload}
        />
      ) : rooms.length === 0 ? (
        <EmptyState
          icon={<BedDouble className="h-6 w-6" aria-hidden="true" />}
          title={hasFilters ? "No rooms match your filters" : "No rooms added yet"}
          description={
            hasFilters
              ? "Try clearing your search or selecting a different category or status."
              : canManage
                ? "Add your first room to start managing inventory and availability."
                : "No rooms are currently registered in the Hotel Service."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={handleResetFilters}>
                Clear filters
              </Button>
            ) : canManage ? (
              <Button
                onClick={handleOpenCreate}
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Add room
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {viewMode === "grid" ? (
            <RoomsGrid rooms={rooms} onViewRoom={setDetailRoom} />
          ) : (
            <RoomsTable
              rooms={rooms}
              canManage={canManage}
              statusUpdatingId={statusUpdatingId}
              onViewRoom={setDetailRoom}
              onEditRoom={handleOpenEdit}
              onChangeStatus={(targetRoom, nextStatus) =>
                void handleChangeStatus(targetRoom, nextStatus)
              }
              onDeleteRoom={setDeleteTarget}
            />
          )}

          {data && data.totalPages > 1 ? (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              pageSize={data.size}
              onPageChange={setPage}
            />
          ) : null}
        </>
      )}

      {/* Room Detail Modal */}
      <RoomDetailModal
        open={Boolean(detailRoom)}
        room={detailRoom}
        canManage={canManage}
        isUpdatingStatus={Boolean(
          detailRoom && statusUpdatingId === detailRoom.id
        )}
        onClose={() => setDetailRoom(null)}
        onEdit={handleOpenEdit}
        onChangeStatus={(targetRoom, nextStatus) =>
          void handleChangeStatus(targetRoom, nextStatus)
        }
        onDelete={(targetRoom) => {
          setDetailRoom(null);
          setDeleteTarget(targetRoom);
        }}
      />

      {/* Add / Edit Room Modal (ADMIN only) */}
      {formOpen && canManage ? (
        <RoomFormModal
          key={editingRoom?.id ?? "create-room"}
          open={formOpen}
          room={editingRoom}
          onClose={() => {
            setFormOpen(false);
            setEditingRoom(null);
          }}
          onSaved={handleRoomSaved}
        />
      ) : null}

      {/* Room Types Modal (ADMIN only) */}
      {typesOpen && canManage ? (
        <RoomTypesModal
          open={typesOpen}
          onClose={() => setTypesOpen(false)}
          onChanged={triggerReload}
        />
      ) : null}

      {/* Delete Confirmation Dialog (ADMIN only) */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete Room ${deleteTarget?.roomNumber ?? ""}?`}
        description="This will remove the room from the Hotel Service catalog. Rooms with active reservations should be rejected by the backend."
        confirmLabel="Delete room"
        variant="danger"
        isLoading={isDeleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
