"use client";

import Image from "next/image";
import { ArrowUpRight, Maximize2, Users, Wifi } from "lucide-react";
import { RoomStatusBadge } from "@/components/ui";
import { getRoomFallbackImage } from "@/features/public/editorial";
import { ROOM_CATEGORY_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import type { RoomDto } from "@/types";

export interface RoomsGridProps {
  rooms: RoomDto[];
  onViewRoom: (room: RoomDto) => void;
}

export function RoomsGrid({ rooms, onViewRoom }: RoomsGridProps) {
  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {rooms.map((room) => {
        const imageSrc = room.imageUrls[0] || getRoomFallbackImage(room.category);
        const hasWifi = room.amenities.some((item) =>
          item.toLowerCase().includes("wi-fi") ||
          item.toLowerCase().includes("wifi")
        );

        return (
          <article
            key={room.id}
            className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card transition-shadow hover:shadow-elevated"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
              <Image
                src={imageSrc}
                alt={room.name || `Room ${room.roomNumber}`}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute top-3 right-3">
                <RoomStatusBadge
                  status={room.status}
                  className="bg-surface/95 shadow-xs backdrop-blur-xs"
                />
              </div>
            </div>

            <div className="flex flex-1 flex-col p-5">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-muted uppercase">
                Floor {room.floor} &middot; {ROOM_CATEGORY_LABELS[room.category]}
              </p>

              <div className="mt-1.5 flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-sans text-lg font-semibold text-foreground">
                    Room {room.roomNumber}
                  </h2>
                  {room.name &&
                  room.name.toLowerCase() !==
                    `room ${room.roomNumber}`.toLowerCase() ? (
                    <p className="truncate text-xs text-muted">{room.name}</p>
                  ) : null}
                </div>
                <div className="shrink-0 text-right whitespace-nowrap">
                  <span className="font-sans text-lg font-semibold text-foreground tabular-nums">
                    {formatCurrency(room.pricePerNight, room.currency)}
                  </span>
                  <span className="ml-1 text-[11px] text-muted">/ night</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {room.capacity} {room.capacity === 1 ? "guest" : "guests"}
                  </span>
                  {room.sizeSqm ? (
                    <span className="inline-flex items-center gap-1">
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {room.sizeSqm} m&sup2;
                    </span>
                  ) : null}
                </div>
                {hasWifi ? (
                  <span title="Wi-Fi included" className="text-muted">
                    <Wifi className="h-3.5 w-3.5" aria-label="Wi-Fi included" />
                  </span>
                ) : null}
              </div>

              <div className="mt-auto pt-4">
                <button
                  type="button"
                  onClick={() => onViewRoom(room)}
                  className="flex w-full cursor-pointer items-center justify-between border-t border-border/80 pt-3.5 text-xs font-medium text-primary transition-colors hover:text-primary-hover"
                >
                  <span>View room details</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
