import type { ReactNode } from "react";
import { RequireRole } from "@/components/auth";
import { DashboardShell } from "@/features/dashboard";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RequireRole allowedRoles={["ADMIN", "RECEPTIONIST"]}>
      <DashboardShell>{children}</DashboardShell>
    </RequireRole>
  );
}
