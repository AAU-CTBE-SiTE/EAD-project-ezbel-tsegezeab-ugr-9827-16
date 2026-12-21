import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/ui";
import { CtaBanner, RoomsExplorer } from "@/features/public";

export const metadata: Metadata = {
  title: "Our Rooms",
  description:
    "Browse available StayEase boutique rooms and suites. Filter by category, guest capacity, nightly price, and stay dates.",
};

export default function RoomsPage() {
  return (
    <>
      <section className="border-b border-border/70 bg-sage/50 px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-[11px] font-medium tracking-[0.22em] text-primary/75 uppercase">
            Room to relax, space to be you
          </p>
          <h1 className="mt-3 font-display text-4xl leading-tight font-normal tracking-tight text-primary sm:text-5xl">
            Our <span className="italic">Rooms.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-[15px]">
            Explore live room availability directly from our reservation
            service. Filter by category, price range, guests, or stay dates to
            find the space that fits your trip.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Suspense
          fallback={
            <LoadingState message="Preparing room search..." size="lg" />
          }
        >
          <RoomsExplorer />
        </Suspense>
      </section>

      <CtaBanner />
    </>
  );
}
