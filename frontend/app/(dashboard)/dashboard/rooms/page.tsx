import type { Metadata } from "next";
import { RoomManagement } from "@/features/rooms";

export const metadata: Metadata = {
  title: "Room Management",
  description:
    "Browse, add, edit, and manage room availability statuses across the StayEase property.",
};

export default function DashboardRoomsPage() {
  return <RoomManagement />;
}
