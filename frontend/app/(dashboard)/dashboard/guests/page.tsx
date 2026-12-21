import type { Metadata } from "next";
import { GuestManagement } from "@/features/guests";

export const metadata: Metadata = {
  title: "Guests",
  description:
    "Browse registered StayEase guests, update contact details, and inspect reservation history.",
};

export default function DashboardGuestsPage() {
  return <GuestManagement />;
}
