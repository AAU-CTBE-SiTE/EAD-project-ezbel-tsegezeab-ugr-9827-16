import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProfileSettingsForm } from "@/features/settings";
import { APP_ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "My Profile",
  description:
    "Update your StayEase guest profile information and password.",
};

export default function CustomerProfilePage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <Link
        href={APP_ROUTES.customerReservations}
        className="inline-flex items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to My Reservations</span>
      </Link>

      <div className="mt-5 mb-8">
        <p className="text-[11px] font-medium tracking-[0.22em] text-secondary uppercase">
          Guest account
        </p>
        <h1 className="mt-2 font-display text-3xl font-normal tracking-tight text-primary sm:text-4xl">
          My <span className="italic">Profile.</span>
        </h1>
        <p className="mt-2 text-sm text-muted">
          Manage your personal contact information and account password.
        </p>
      </div>

      <ProfileSettingsForm />
    </section>
  );
}
