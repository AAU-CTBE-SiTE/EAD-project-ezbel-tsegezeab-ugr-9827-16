import type { ReactNode } from "react";
import { RequireRole } from "@/components/auth";
import { PublicFooter, PublicNavbar } from "@/components/layout";

/**
 * Customer Portal shell. Strictly restricted to authenticated CUSTOMER accounts
 * so unauthenticated visitors redirect to /login and staff (ADMIN/RECEPTIONIST)
 * redirect to /unauthorized.
 */
export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicNavbar />
      <main className="flex-1">
        <RequireRole allowedRoles={["CUSTOMER"]}>{children}</RequireRole>
      </main>
      <PublicFooter />
    </div>
  );
}
