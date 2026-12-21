import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { CtaBanner, HOSPITALITY_PILLARS, PUBLIC_IMAGES } from "@/features/public";
import { APP_ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about StayEase's hospitality philosophy, calm architectural spaces, and commitment to genuine care.",
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-sage px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-medium tracking-[0.22em] text-primary/70 uppercase">
              Our story &amp; philosophy
            </p>
            <h1 className="mt-4 font-display text-4xl leading-[1.12] font-normal tracking-tight text-primary sm:text-5xl">
              Good stays begin
              <br />
              with <span className="italic">good people.</span>
            </h1>
            <p className="mt-6 text-sm leading-relaxed text-primary/80 sm:text-[15px]">
              StayEase was created around a simple belief: hospitality should
              feel unhurried, personal, and genuinely restorative. Every room,
              threshold, and greeting is shaped to make arriving feel like
              exhaling.
            </p>
            <p className="mt-8 font-display text-lg text-primary italic">
              With warmth, the StayEase team
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative mx-auto aspect-[4/3] max-w-lg overflow-hidden rounded-t-[200px] rounded-b-lg bg-sage-muted shadow-card">
              <Image
                src={PUBLIC_IMAGES.philosophyPool}
                alt="StayEase courtyard pool bathed in golden light"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-background px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-surface-muted shadow-card">
              <Image
                src={PUBLIC_IMAGES.welcomeLobby}
                alt="StayEase reception lobby with walnut desk and velvet chairs"
                fill
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 lg:pl-6">
            <p className="text-[11px] font-medium tracking-[0.22em] text-muted uppercase">
              Designed for calm
            </p>
            <h2 className="mt-3 font-display text-3xl font-normal text-primary sm:text-4xl">
              Crafted spaces,{" "}
              <span className="italic">thoughtful service.</span>
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-muted sm:text-[15px]">
              From warm limestone walls and natural oak furnishings to
              responsive guest operations behind the scenes, our hotel brings
              together boutique ambiance and modern reliability.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-foreground/85">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Curated Single, Double, Deluxe, and Suite accommodations</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Clear, transparent reservation lifecycle from inquiry to checkout</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>24/7 attentive front-desk hospitality</span>
              </li>
            </ul>
            <Link
              href={APP_ROUTES.rooms}
              className="mt-8 inline-flex h-11 items-center gap-3 rounded-[4px] bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
            >
              <span>Explore Our Rooms</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-border/70 bg-surface px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-3">
          {HOSPITALITY_PILLARS.map((pillar) => (
            <div key={pillar.title} className="space-y-3">
              <p className="text-[10px] font-semibold tracking-[0.2em] text-secondary uppercase">
                {pillar.eyebrow}
              </p>
              <h3 className="font-display text-2xl font-normal text-primary">
                {pillar.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
