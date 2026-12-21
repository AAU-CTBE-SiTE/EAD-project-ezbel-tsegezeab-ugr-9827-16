import type { Metadata } from "next";
import { AiAssistantView } from "@/features/ai";

export const metadata: Metadata = {
  title: "AI Assistant",
  description:
    "Ask questions about StayEase rooms, occupancy, guests, and reservations via Spring AI.",
};

export default function DashboardAiAssistantPage() {
  return <AiAssistantView />;
}
