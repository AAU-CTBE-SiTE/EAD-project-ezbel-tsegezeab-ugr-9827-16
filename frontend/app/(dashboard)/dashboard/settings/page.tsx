import type { Metadata } from "next";
import { RequireRole } from "@/components/auth";
import { SettingsView } from "@/features/settings";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Configure StayEase property settings, personal profile, password, and workspace preferences.",
};

export default function DashboardSettingsPage() {
  return (
    <RequireRole allowedRoles={["ADMIN"]}>
      <SettingsView />
    </RequireRole>
  );
}
