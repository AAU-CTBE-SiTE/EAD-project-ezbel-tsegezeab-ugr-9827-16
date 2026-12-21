import type { Metadata } from "next";
import { CustomerReservationsView } from "@/features/customer";

export const metadata: Metadata = {
  title: "My Reservations",
  description:
    "Review your upcoming StayEase stays, booking history, and manage eligible cancellations.",
};

export default function MyReservationsPage() {
  return <CustomerReservationsView />;
}
