import type { Metadata } from "next";
import { RequireRole } from "@/components/auth";
import { StaffManagement } from "@/features/staff";

export const metadata: Metadata = {
  title: "Staff Management",
  description:
    "Manage StayEase administrator and receptionist accounts, roles, and access statuses.",
};

export default function DashboardStaffPage() {
  return (
    <RequireRole allowedRoles={["ADMIN"]}>
      <StaffManagement />
    </RequireRole>
  );
}
