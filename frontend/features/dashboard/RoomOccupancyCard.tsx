import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  RoomStatusBadge,
} from "@/components/ui";
import type { DashboardSummaryDto } from "@/types";
import { BedDouble } from "lucide-react";

export interface RoomOccupancyCardProps {
  summary: DashboardSummaryDto;
}

function toPercent(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 100);
}

export function RoomOccupancyCard({ summary }: RoomOccupancyCardProps) {
  const {
    totalRooms,
    availableRooms,
    occupiedRooms,
    maintenanceRooms,
    occupancyRate,
  } = summary;

  const segments = [
    {
      status: "AVAILABLE" as const,
      count: availableRooms,
      percent: toPercent(availableRooms, totalRooms),
      barClass: "bg-status-green-fg",
    },
    {
      status: "OCCUPIED" as const,
      count: occupiedRooms,
      percent: toPercent(occupiedRooms, totalRooms),
      barClass: "bg-primary",
    },
    {
      status: "MAINTENANCE" as const,
      count: maintenanceRooms,
      percent: toPercent(maintenanceRooms, totalRooms),
      barClass: "bg-status-amber-fg",
    },
  ];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="font-sans text-base font-semibold">
            Room occupancy &amp; status
          </CardTitle>
          <CardDescription className="mt-1 text-xs">
            Live breakdown across all registered hotel rooms.
          </CardDescription>
        </div>
        <div className="text-right">
          <p className="font-sans text-2xl font-semibold text-primary tabular-nums">
            {totalRooms > 0 ? `${Math.round(occupancyRate)}%` : "0%"}
          </p>
          <p className="text-[11px] text-muted">Occupancy</p>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-center">
        {totalRooms <= 0 ? (
          <EmptyState
            icon={<BedDouble className="h-5 w-5" aria-hidden="true" />}
            title="No rooms registered"
            description="Room status statistics will appear here once rooms are added in the Hotel Service."
            className="border-0 bg-transparent py-6"
          />
        ) : (
          <div className="space-y-6">
            {/* Segmented overview bar */}
            <div
              role="img"
              aria-label={`Room status distribution: ${availableRooms} available, ${occupiedRooms} occupied, ${maintenanceRooms} under maintenance out of ${totalRooms} rooms`}
              className="flex h-3 w-full overflow-hidden rounded-full bg-surface-muted"
            >
              {segments.map((segment) =>
                segment.count > 0 ? (
                  <div
                    key={segment.status}
                    style={{ width: `${(segment.count / totalRooms) * 100}%` }}
                    className={segment.barClass}
                  />
                ) : null
              )}
            </div>

            {/* Detailed status rows */}
            <div className="space-y-4">
              {segments.map((segment) => (
                <div key={segment.status} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <RoomStatusBadge status={segment.status} />
                    <span className="font-medium text-foreground tabular-nums">
                      {segment.count}{" "}
                      <span className="font-normal text-muted">
                        / {totalRooms} ({segment.percent}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      style={{ width: `${segment.percent}%` }}
                      className={`h-full rounded-full transition-all ${segment.barClass}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
