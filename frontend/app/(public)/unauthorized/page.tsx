import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { APP_ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Access Denied",
  description:
    "You do not have permission to view this page in StayEase.",
};

export default function UnauthorizedPage() {
  return (
    <section className="mx-auto flex min-h-[68vh] max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-status-red-border bg-status-red-bg text-status-red-fg">
        <ShieldAlert className="h-6 w-6" strokeWidth={1.7} aria-hidden="true" />
      </div>
      <p className="mt-6 text-[11px] font-medium tracking-[0.22em] text-muted uppercase">
        Error 403 &middot; Unauthorized
      </p>
      <h1 className="mt-3 font-display text-4xl font-normal tracking-tight text-primary sm:text-5xl">
        Access <span className="italic">Restricted.</span>
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
        You do not have permission to access this area with your current
        account role. If you believe this is a mistake, contact your StayEase
        administrator or return to the public site.
      </p>
      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
        <Link
          href={APP_ROUTES.home}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return Home</span>
        </Link>
        <Link
          href={APP_ROUTES.rooms}
          className="inline-flex h-11 items-center justify-center rounded-[4px] border border-border bg-surface px-6 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
        >
          Explore Rooms
        </Link>
      </div>
    </section>
  );
}
