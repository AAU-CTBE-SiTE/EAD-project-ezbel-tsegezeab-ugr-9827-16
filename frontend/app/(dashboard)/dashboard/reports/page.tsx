import type { Metadata } from "next";
import { RequireRole } from "@/components/auth";
import { ReportsView } from "@/features/reports";

export const metadata: Metadata = {
  title: "Reports & Analytics",
  description:
    "View live occupancy rates, revenue trends, category performance, and reservation statistics for StayEase.",
};

export default function DashboardReportsPage() {
  return (
    <RequireRole allowedRoles={["ADMIN"]}>
      <ReportsView />
    </RequireRole>
  );
}
