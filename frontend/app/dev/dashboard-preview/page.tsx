import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DashboardDevPreview } from "@/features/dashboard/DashboardDevPreview";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard Preview (Dev Only)",
  robots: { index: false, follow: false },
};

export default function DevDashboardPreviewPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <DashboardDevPreview />;
}
