"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import { hasRequiredRole } from "@/lib/auth";
import { APP_ROUTES } from "@/lib/constants";
import type { UserRole } from "@/types";
import { RequireAuth } from "./RequireAuth";

export interface RequireRoleProps {
  allowedRoles: readonly UserRole[];
  children: ReactNode;
  fallback?: ReactNode;
}

function RoleCheck({ allowedRoles, children, fallback }: RequireRoleProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const authorized = hasRequiredRole(user, allowedRoles);

  useEffect(() => {
    if (isLoading || authorized) return;
    router.replace(APP_ROUTES.unauthorized);
  }, [isLoading, authorized, router]);

  if (isLoading || !authorized) {
    return (
      fallback ?? (
        <div className="flex min-h-[60vh] items-center justify-center px-6">
          <LoadingState message="Checking access permissions..." size="md" />
        </div>
      )
    );
  }

  return <>{children}</>;
}

/**
 * Client-side UX guard requiring authentication AND one of `allowedRoles`.
 * Backend Spring Security remains the actual authorization boundary.
 */
export function RequireRole({
  allowedRoles,
  children,
  fallback,
}: RequireRoleProps) {
  return (
    <RequireAuth fallback={fallback}>
      <RoleCheck allowedRoles={allowedRoles} fallback={fallback}>
        {children}
      </RoleCheck>
    </RequireAuth>
  );
}
