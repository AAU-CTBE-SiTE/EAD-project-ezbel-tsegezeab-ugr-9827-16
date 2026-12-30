"use client";

import { Check, Pencil, Trash2 } from "lucide-react";
import {
  Button,
  Modal,
  RoomImage,
  RoomStatusBadge,
  Select,
} from "@/components/ui";
import { getRoomFallbackImage } from "@/features/public/editorial";
import { ROOM_CATEGORY_LABELS, ROOM_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import type { RoomDto, RoomStatus } from "@/types";

export interface RoomDetailModalProps {
  open: boolean;
  room: RoomDto | null;
  canManage: boolean;
  isUpdatingStatus: boolean;
  onClose: () => void;
  onEdit: (room: RoomDto) => void;
  onChangeStatus: (room: RoomDto, nextStatus: RoomStatus) => void;
  onDelete: (room: RoomDto) => void;
}

const STATUS_OPTIONS = [
  { label: ROOM_STATUS_LABELS.AVAILABLE, value: "AVAILABLE" },
  { label: ROOM_STATUS_LABELS.OCCUPIED, value: "OCCUPIED" },
  { label: ROOM_STATUS_LABELS.MAINTENANCE, value: "MAINTENANCE" },
  { label: ROOM_STATUS_LABELS.INACTIVE, value: "INACTIVE" },
] as const;

export function RoomDetailModal({
  open,
  room,
  canManage,
  isUpdatingStatus,
  onClose,
  onEdit,
  onChangeStatus,
  onDelete,
}: RoomDetailModalProps) {
  if (!room) return null;

  const fallbackImage = getRoomFallbackImage(room.category);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Room ${room.roomNumber}`}
      description={room.name}
      size="md"
      footer={
        canManage ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(room)}
              className="text-status-red-fg hover:bg-status-red-bg hover:text-status-red-fg"
              leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Delete room
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onClose}>
                Close
              </Button>
              <Button
                size="sm"
                onClick={() => onEdit(room)}
                leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Edit room
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      <div className="space-y-5">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-border bg-surface-muted">
          <RoomImage
            src={room.imageUrls[0]}
            fallbackSrc={fallbackImage}
            alt={room.name || `Room ${room.roomNumber}`}
            fill
            sizes="(max-width: 640px) 100vw, 520px"
            className="object-cover"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-sage/75 px-4 py-2.5">
          <RoomStatusBadge status={room.status} className="bg-surface/90" />
          <p className="text-sm font-semibold text-primary tabular-nums">
            {formatCurrency(room.pricePerNight, room.currency)}
            <span className="ml-1 text-xs font-normal text-primary/75">
              / night
            </span>
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-foreground">
            {ROOM_CATEGORY_LABELS[room.category]} &middot;{" "}
            {formatCurrency(room.pricePerNight, room.currency)} per night
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {room.description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-lg border border-border bg-background/60 p-4 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-medium text-muted">Floor</p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              {room.floor}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-muted">Capacity</p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              {room.capacity} {room.capacity === 1 ? "guest" : "guests"}
            </p>
          </div>
          {room.sizeSqm ? (
            <div>
              <p className="text-[11px] font-medium text-muted">Area</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                {room.sizeSqm} m&sup2;
              </p>
            </div>
          ) : null}
        </div>

        {room.amenities.length > 0 ? (
          <div>
            <p className="text-xs font-semibold text-foreground">Amenities</p>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {room.amenities.map((amenity) => (
                <li
                  key={amenity}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs text-foreground"
                >
                  <Check
                    className="h-3 w-3 text-primary"
                    aria-hidden="true"
                  />
                  <span>{amenity}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {canManage ? (
          <div className="border-t border-border/80 pt-4">
            <Select
              label="Update room status"
              value={room.status}
              disabled={isUpdatingStatus}
              options={STATUS_OPTIONS}
              hint="Changes are saved immediately via the Hotel Service."
              onChange={(e) =>
                onChangeStatus(room, e.target.value as RoomStatus)
              }
            />
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
