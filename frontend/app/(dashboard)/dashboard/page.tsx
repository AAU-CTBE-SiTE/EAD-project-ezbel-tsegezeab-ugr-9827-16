import type { Metadata } from "next";
import { DashboardOverview } from "@/features/dashboard";

export const metadata: Metadata = {
  title: "Dashboard Overview",
  description:
    "Live operational overview of StayEase rooms, occupancy, check-ins, check-outs, and recent reservations.",
};

export default function DashboardPage() {
  return <DashboardOverview />;
}
