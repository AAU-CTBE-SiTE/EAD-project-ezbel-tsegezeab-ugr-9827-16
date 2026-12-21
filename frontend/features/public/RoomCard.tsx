import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BedDouble, Maximize2, Users } from "lucide-react";
import { RoomStatusBadge } from "@/components/ui";
import { APP_ROUTES, ROOM_CATEGORY_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import type { RoomDto } from "@/types";
import { getRoomFallbackImage } from "./editorial";

export interface PublicRoomCardProps {
  room: RoomDto;
}

export function PublicRoomCard({ room }: PublicRoomCardProps) {
  const imageSrc = room.imageUrls[0] || getRoomFallbackImage(room.category);
  const detailHref = `${APP_ROUTES.rooms}/${encodeURIComponent(room.id)}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card transition-shadow hover:shadow-elevated">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
        <Image
          src={imageSrc}
          alt={room.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute top-3.5 left-3.5">
          <RoomStatusBadge status={room.status} />
        </div>
        <Link
          href={detailHref}
          aria-label={`View details for ${room.name}`}
          className="absolute right-3.5 bottom-3.5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary shadow-sm transition-transform hover:scale-105"
        >
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <p className="text-[11px] font-medium tracking-[0.16em] text-muted uppercase">
          Floor {room.floor} &middot; {ROOM_CATEGORY_LABELS[room.category]}
        </p>
        <h3 className="mt-2 font-display text-2xl font-normal text-primary">
          {room.name}
        </h3>
        <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-muted">
          {room.description}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {room.capacity} {room.capacity === 1 ? "guest" : "guests"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
            Room {room.roomNumber}
          </span>
          {room.sizeSqm ? (
            <span className="inline-flex items-center gap-1.5">
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              {room.sizeSqm} m&sup2;
            </span>
          ) : null}
        </div>

        <div className="mt-auto pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-5">
            <div className="flex items-baseline gap-1 whitespace-nowrap">
              <span className="font-display text-3xl font-normal text-primary">
                {formatCurrency(room.pricePerNight, room.currency)}
              </span>
              <span className="text-xs text-muted">/ night</span>
            </div>
            <Link
              href={detailHref}
              className="inline-flex h-10 items-center justify-center gap-2.5 rounded-[4px] bg-primary px-4 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-primary-hover"
            >
              <span>{room.status === "AVAILABLE" ? "Book Now" : "View Room"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <Link
            href={detailHref}
            className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-primary transition-opacity hover:opacity-75"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
