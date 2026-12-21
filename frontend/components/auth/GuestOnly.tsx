"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import { getDefaultRouteForRole, getSafeRedirectPath } from "@/lib/auth";

export interface GuestOnlyProps {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Redirects already-authenticated users away from guest-only pages (/login, /register)
 * to a safe `next` destination or their currently implemented role default route.
 */
export function GuestOnly({ children, fallback }: GuestOnlyProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (isLoading || !isAuthenticated || !user) return;

    const safeNext = getSafeRedirectPath(searchParams.get("next"));
    const destination = safeNext ?? getDefaultRouteForRole(user.role);
    router.replace(destination);
  }, [isLoading, isAuthenticated, user, searchParams, router]);

  if (isLoading) {
    return (
      fallback ?? (
        <div className="flex min-h-[50vh] items-center justify-center px-6">
          <LoadingState message="Checking your session..." size="md" />
        </div>
      )
    );
  }

  if (isAuthenticated) {
    return (
      fallback ?? (
        <div className="flex min-h-[50vh] items-center justify-center px-6">
          <LoadingState message="Redirecting..." size="md" />
        </div>
      )
    );
  }

  return <>{children}</>;
}
