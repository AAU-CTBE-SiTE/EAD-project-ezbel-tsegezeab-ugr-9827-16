"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DashboardSidebar, DashboardTopbar } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { APP_ROUTES } from "@/lib/constants";

export function DashboardShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (!user) {
    return null;
  }

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      router.replace(APP_ROUTES.login);
    } finally {
      setIsLoggingOut(false);
      setMobileOpen(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <DashboardSidebar
        role={user.role}
        userName={user.fullName}
        userEmail={user.email}
        mobileOpen={mobileOpen}
        isLoggingOut={isLoggingOut}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={() => void handleLogout()}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopbar
          user={user}
          isLoggingOut={isLoggingOut}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onLogout={() => void handleLogout()}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-border/70 px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-[11px] text-muted sm:flex-row">
            <p>
              &copy; {new Date().getFullYear()} StayEase. Thoughtful
              hospitality, simplified.
            </p>
            <p>Operations Workspace</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
