import { cn } from "@/lib/utils";
import {
  RESERVATION_STATUS_LABELS,
  ROOM_STATUS_LABELS,
} from "@/lib/constants";
import type { ReservationStatus, RoomStatus } from "@/types";

export type BadgeTone = "green" | "blue" | "amber" | "red" | "neutral";

export interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  green:
    "bg-status-green-bg text-status-green-fg border-status-green-border",
  blue: "bg-status-blue-bg text-status-blue-fg border-status-blue-border",
  amber:
    "bg-status-amber-bg text-status-amber-fg border-status-amber-border",
  red: "bg-status-red-bg text-status-red-fg border-status-red-border",
  neutral: "bg-surface-muted text-muted border-border",
};

const dotClasses: Record<BadgeTone, string> = {
  green: "bg-status-green-fg",
  blue: "bg-status-blue-fg",
  amber: "bg-status-amber-fg",
  red: "bg-status-red-fg",
  neutral: "bg-muted",
};

export function StatusBadge({
  label,
  tone = "neutral",
  dot = true,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        toneClasses[tone],
        className
      )}
    >
      {dot ? (
        <span
          className={cn("h-1.5 w-1.5 rounded-full", dotClasses[tone])}
          aria-hidden="true"
        />
      ) : null}
      {label}
    </span>
  );
}

const ROOM_STATUS_TONES: Record<RoomStatus, BadgeTone> = {
  AVAILABLE: "green",
  OCCUPIED: "blue",
  MAINTENANCE: "amber",
  INACTIVE: "neutral",
};

export function RoomStatusBadge({
  status,
  className,
}: {
  status: RoomStatus;
  className?: string;
}) {
  return (
    <StatusBadge
      label={ROOM_STATUS_LABELS[status]}
      tone={ROOM_STATUS_TONES[status]}
      className={className}
    />
  );
}

const RESERVATION_STATUS_TONES: Record<ReservationStatus, BadgeTone> = {
  PENDING: "amber",
  CONFIRMED: "blue",
  CHECKED_IN: "green",
  CHECKED_OUT: "neutral",
  CANCELLED: "red",
};

export function ReservationStatusBadge({
  status,
}: {
  status: ReservationStatus;
}) {
  return (
    <StatusBadge
      label={RESERVATION_STATUS_LABELS[status]}
      tone={RESERVATION_STATUS_TONES[status]}
    />
  );
}
