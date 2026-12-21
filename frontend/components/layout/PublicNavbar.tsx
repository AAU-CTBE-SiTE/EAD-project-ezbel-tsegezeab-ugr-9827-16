"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getRolePortalLink } from "@/lib/auth";
import {
  APP_ROUTES,
  PUBLIC_NAV_ITEMS,
  USER_ROLE_LABELS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";

const HEADER_OFFSET_PX = 140;

function computeActiveSection(): string {
  const scrollBottom = window.innerHeight + window.scrollY;
  const docHeight = document.documentElement.scrollHeight;

  if (docHeight - scrollBottom <= 48) {
    return "contact";
  }

  let activeId = "home";
  let closestTop = -Infinity;

  for (const item of PUBLIC_NAV_ITEMS) {
    const el = document.getElementById(item.sectionId);
    if (!el) continue;

    const top = el.getBoundingClientRect().top;
    if (top <= HEADER_OFFSET_PX && top > closestTop) {
      closestTop = top;
      activeId = item.sectionId;
    }
  }

  return activeId;
}

export function PublicNavbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const portalLink = user ? getRolePortalLink(user.role) : null;

  useEffect(() => {
    if (!isHome) return;

    let frameId = 0;

    const updateActive = () => {
      frameId = 0;
      setActiveSection(computeActiveSection());
    };

    const scheduleUpdate = () => {
      if (frameId === 0) {
        frameId = window.requestAnimationFrame(updateActive);
      }
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (frameId !== 0) {
        window.cancelAnimationFrame(frameId);
      }
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [isHome]);

  const isNavItemActive = (
    sectionId: string,
    routePrefix: string
  ): boolean => {
    if (isHome) {
      return activeSection === sectionId;
    }
    if (routePrefix === "/") {
      return false;
    }
    return pathname.startsWith(routePrefix);
  };

  const handleSectionClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    if (!isHome) {
      setMobileOpen(false);
      return;
    }

    const target = document.getElementById(sectionId);
    if (!target) {
      setMobileOpen(false);
      return;
    }

    event.preventDefault();
    setMobileOpen(false);
    setActiveSection(sectionId);

    if (sectionId === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    window.history.replaceState(null, "", `#${sectionId}`);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
      setMobileOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-surface/95 backdrop-blur-xs">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandMark showTagline />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 lg:flex xl:gap-8"
        >
          {PUBLIC_NAV_ITEMS.map((item) => {
            const isActive = isNavItemActive(item.sectionId, item.routePrefix);

            return (
              <Link
                key={item.sectionId}
                href={item.href}
                onClick={(e) => handleSectionClick(e, item.sectionId)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative py-1 text-[13px] font-medium whitespace-nowrap transition-colors",
                  isActive
                    ? "text-foreground"
                    : "text-muted hover:text-foreground"
                )}
              >
                {item.label}
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 left-1/2 h-[2px] w-4 -translate-x-1/2 rounded-full bg-primary transition-all"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="hidden min-w-[172px] items-center justify-end gap-4 lg:flex">
          {isLoading ? (
            <div
              aria-hidden="true"
              className="h-10 w-[160px] rounded-[4px] bg-surface-muted/60"
            />
          ) : isAuthenticated && user ? (
            <>
              <div className="flex flex-col items-end leading-tight">
                <span className="max-w-[140px] truncate text-[13px] font-medium text-foreground">
                  {user.fullName}
                </span>
                <span className="text-[10px] font-medium tracking-wider text-muted uppercase">
                  {USER_ROLE_LABELS[user.role]}
                </span>
              </div>
              {portalLink ? (
                <Link
                  href={portalLink.href}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[4px] bg-primary px-3.5 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-primary-hover"
                >
                  <span>{portalLink.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={isLoggingOut}
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-border px-3 text-xs font-medium whitespace-nowrap text-foreground transition-colors hover:bg-surface-muted disabled:opacity-55"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href={APP_ROUTES.login}
                className="text-[13px] font-medium whitespace-nowrap text-foreground transition-colors hover:text-primary"
              >
                Login
              </Link>
              <Link
                href={APP_ROUTES.register}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[4px] bg-primary px-5 text-[13px] font-medium whitespace-nowrap text-white transition-colors hover:bg-primary-hover"
              >
                <span>Register</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-primary-nav"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-border text-foreground transition-colors hover:bg-surface-muted lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-primary-nav"
          className="border-t border-border bg-surface px-4 py-4 lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = isNavItemActive(item.sectionId, item.routePrefix);

              return (
                <Link
                  key={item.sectionId}
                  href={item.href}
                  onClick={(e) => handleSectionClick(e, item.sectionId)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sage text-primary"
                      : "text-foreground hover:bg-surface-muted"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
            {isLoading ? (
              <div
                aria-hidden="true"
                className="h-10 w-full rounded-md bg-surface-muted/60"
              />
            ) : isAuthenticated && user ? (
              <>
                <div className="px-1 pb-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {user.fullName}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {USER_ROLE_LABELS[user.role]} &middot; {user.email}
                  </p>
                </div>
                {portalLink ? (
                  <Link
                    href={portalLink.href}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-[4px] bg-primary text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                  >
                    <span>{portalLink.label}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={isLoggingOut}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-border text-sm font-medium text-foreground transition-colors hover:bg-surface-muted disabled:opacity-55"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href={APP_ROUTES.login}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-md border border-border text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
                >
                  Login
                </Link>
                <Link
                  href={APP_ROUTES.register}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[4px] bg-primary text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                >
                  <span>Register</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
