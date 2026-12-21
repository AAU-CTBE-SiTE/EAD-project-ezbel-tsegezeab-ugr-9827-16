import type { Metadata } from "next";
import { RoomDetailView } from "@/features/public";

export const metadata: Metadata = {
  title: "Room Details",
  description:
    "Explore full room specifications, amenities, floor details, and live nightly rate at StayEase.",
};

interface RoomDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default async function RoomDetailsPage({
  params,
}: RoomDetailsPageProps) {
  const { id } = await params;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <RoomDetailView roomId={id} />
    </section>
  );
}
