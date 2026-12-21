import type { Metadata } from "next";
import { ReservationManagement } from "@/features/reservations";

export const metadata: Metadata = {
  title: "Reservations",
  description:
    "Manage guest reservations, availability checks, confirmations, check-ins, check-outs, and cancellations.",
};

export default function DashboardReservationsPage() {
  return <ReservationManagement />;
}
