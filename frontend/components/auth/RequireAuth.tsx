"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import { getSafeRedirectPath } from "@/lib/auth";
import { APP_ROUTES } from "@/lib/constants";

export interface RequireAuthProps {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Client-side UX route guard. Redirects unauthenticated visitors to /login
 * with a safely validated `next` destination.
 * Actual security enforcement lives in the Spring Boot backend.
 */
export function RequireAuth({ children, fallback }: RequireAuthProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading || isAuthenticated) return;

    const rawDestination =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : pathname;
    const safeNext = getSafeRedirectPath(rawDestination);
    const target = safeNext
      ? `${APP_ROUTES.login}?next=${encodeURIComponent(safeNext)}`
      : APP_ROUTES.login;

    router.replace(target);
  }, [isLoading, isAuthenticated, pathname, router]);

  if (isLoading) {
    return (
      fallback ?? (
        <div className="flex min-h-[60vh] items-center justify-center px-6">
          <LoadingState message="Checking your session..." size="lg" />
        </div>
      )
    );
  }

  if (!isAuthenticated) {
    return (
      fallback ?? (
        <div className="flex min-h-[60vh] items-center justify-center px-6">
          <LoadingState message="Redirecting to sign in..." size="md" />
        </div>
      )
    );
  }

  return <>{children}</>;
}
