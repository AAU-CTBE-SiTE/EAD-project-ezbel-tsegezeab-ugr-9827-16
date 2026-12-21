import { CalendarCheck } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorMessage,
  ReservationStatusBadge,
  SkeletonBlock,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ReservationDto } from "@/types";

export interface RecentReservationsCardProps {
  reservations: ReservationDto[];
  totalElements: number;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function RecentReservationsCard({
  reservations,
  totalElements,
  loading,
  error,
  onRetry,
}: RecentReservationsCardProps) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="font-sans text-base font-semibold">
            Recent reservations
          </CardTitle>
          <CardDescription className="mt-1 text-xs">
            Latest bookings recorded by the Reservation Service.
          </CardDescription>
        </div>
        {!loading && !error ? (
          <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted tabular-nums">
            {totalElements} total
          </span>
        ) : null}
      </CardHeader>

      <CardContent className="p-0 sm:p-0">
        {loading ? (
          <div
            aria-busy="true"
            aria-label="Loading recent reservations"
            className="space-y-3 p-5 sm:p-6"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonBlock key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="p-5 sm:p-6">
            <ErrorMessage
              title="Unable to load recent reservations"
              message={error}
              onRetry={onRetry}
            />
          </div>
        ) : reservations.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState
              icon={<CalendarCheck className="h-5 w-5" aria-hidden="true" />}
              title="No reservations yet"
              description="Recent bookings will appear here once reservations are submitted through the Reservation Service."
              className="border-0 bg-transparent py-6"
            />
          </div>
        ) : (
          <TableContainer className="rounded-none border-0 shadow-none">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Guest / Reservation</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reservations.map((reservation) => (
                  <TableRow key={reservation.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">
                        {reservation.guestName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {reservation.reservationCode} &middot;{" "}
                        {reservation.guestEmail}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-foreground">
                        {reservation.roomNumber}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {reservation.roomName}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <p className="text-xs text-foreground">
                        {formatDate(reservation.checkInDate, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        to{" "}
                        {formatDate(reservation.checkOutDate, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </TableCell>
                    <TableCell>
                      <ReservationStatusBadge status={reservation.status} />
                    </TableCell>
                    <TableCell className="text-right font-medium text-foreground tabular-nums whitespace-nowrap">
                      {formatCurrency(
                        reservation.totalAmount,
                        reservation.currency
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>
    </Card>
  );
}
