"use client";

import { Eye, Pencil, Trash2 } from "lucide-react";
import {
  Button,
  RoomStatusBadge,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { ROOM_CATEGORY_LABELS, ROOM_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import type { RoomDto, RoomStatus } from "@/types";

export interface RoomsTableProps {
  rooms: RoomDto[];
  canManage: boolean;
  statusUpdatingId: string | null;
  onViewRoom: (room: RoomDto) => void;
  onEditRoom: (room: RoomDto) => void;
  onChangeStatus: (room: RoomDto, status: RoomStatus) => void;
  onDeleteRoom: (room: RoomDto) => void;
}

const STATUS_OPTIONS: readonly RoomStatus[] = [
  "AVAILABLE",
  "OCCUPIED",
  "MAINTENANCE",
  "INACTIVE",
];

export function RoomsTable({
  rooms,
  canManage,
  statusUpdatingId,
  onViewRoom,
  onEditRoom,
  onChangeStatus,
  onDeleteRoom,
}: RoomsTableProps) {
  return (
    <TableContainer>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Room</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Floor</TableHead>
            <TableHead>Capacity</TableHead>
            <TableHead>Rate</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rooms.map((room) => (
            <TableRow key={room.id}>
              <TableCell>
                <p className="font-semibold text-foreground">
                  Room {room.roomNumber}
                </p>
                <p className="mt-0.5 text-xs text-muted">{room.name}</p>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {ROOM_CATEGORY_LABELS[room.category]}
              </TableCell>
              <TableCell className="whitespace-nowrap tabular-nums">
                Floor {room.floor}
              </TableCell>
              <TableCell className="whitespace-nowrap tabular-nums">
                {room.capacity} {room.capacity === 1 ? "guest" : "guests"}
                {room.sizeSqm ? (
                  <span className="ml-1.5 text-xs text-muted">
                    &middot; {room.sizeSqm} m&sup2;
                  </span>
                ) : null}
              </TableCell>
              <TableCell className="font-medium whitespace-nowrap tabular-nums">
                {formatCurrency(room.pricePerNight, room.currency)}
                <span className="ml-1 text-xs font-normal text-muted">
                  / night
                </span>
              </TableCell>
              <TableCell>
                {canManage ? (
                  <select
                    aria-label={`Status for Room ${room.roomNumber}`}
                    value={room.status}
                    disabled={statusUpdatingId === room.id}
                    onChange={(e) =>
                      onChangeStatus(room, e.target.value as RoomStatus)
                    }
                    className="h-8 cursor-pointer rounded-md border border-border bg-surface px-2 text-xs font-medium text-foreground transition-colors hover:border-border-strong focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:opacity-55"
                  >
                    {STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {ROOM_STATUS_LABELS[statusOption]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <RoomStatusBadge status={room.status} />
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="inline-flex items-center justify-end gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewRoom(room)}
                    aria-label={`View details for Room ${room.roomNumber}`}
                    leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    View
                  </Button>
                  {canManage ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEditRoom(room)}
                        aria-label={`Edit Room ${room.roomNumber}`}
                        leftIcon={
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        }
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDeleteRoom(room)}
                        aria-label={`Delete Room ${room.roomNumber}`}
                        className="text-status-red-fg hover:bg-status-red-bg hover:text-status-red-fg"
                        leftIcon={
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        }
                      >
                        Delete
                      </Button>
                    </>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
