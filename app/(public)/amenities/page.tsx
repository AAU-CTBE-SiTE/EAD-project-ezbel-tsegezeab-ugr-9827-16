import type { Metadata } from "next";
import Image from "next/image";
import { AmenitiesGridSection, CtaBanner, PUBLIC_IMAGES } from "@/features/public";

export const metadata: Metadata = {
  title: "Amenities",
  description:
    "Discover the thoughtful amenities available at StayEase — from high-speed Wi-Fi and outdoor courtyard pool to 24/7 reception and in-room dining.",
};

const SIGNATURE_SPACES = [
  {
    eyebrow: "COURTYARD & POOL",
    title: "Calm outdoor sanctuary",
    description:
      "Warm limestone terraces, shaded cream loungers, and clear water surrounded by olive trees and palms.",
    image: PUBLIC_IMAGES.heroCourtyard,
  },
  {
    eyebrow: "ARRIVAL LOUNGE",
    title: "Warmth from the first step",
    description:
      "A sunlit limestone lobby with fluted walnut reception and quiet green velvet seating for effortless check-ins.",
    image: PUBLIC_IMAGES.welcomeLobby,
  },
] as const;

export default function AmenitiesPage() {
  return (
    <>
      <AmenitiesGridSection
        showDetails
        eyebrow="AMENITIES & SERVICES"
        headingPrefix="Everything You Need for a"
        headingItalic="Perfect Stay."
        subtitle="Thoughtful comforts designed to make every hour at StayEase calm, connected, and restorative."
      />

      <section className="border-t border-border/70 bg-surface px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 md:grid-cols-2">
            {SIGNATURE_SPACES.map((space) => (
              <article
                key={space.title}
                className="overflow-hidden rounded-xl border border-border bg-background shadow-card"
              >
                <div className="relative aspect-[16/10] w-full bg-surface-muted">
                  <Image
                    src={space.image}
                    alt={space.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-6 sm:p-7">
                  <p className="text-[10px] font-semibold tracking-[0.2em] text-secondary uppercase">
                    {space.eyebrow}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-normal text-primary">
                    {space.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">
                    {space.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
