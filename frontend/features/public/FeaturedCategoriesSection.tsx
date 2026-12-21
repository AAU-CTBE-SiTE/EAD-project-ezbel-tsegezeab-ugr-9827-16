"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { APP_ROUTES } from "@/lib/constants";
import { FEATURED_ROOM_CATEGORIES } from "./editorial";

export function FeaturedCategoriesSection() {
  return (
    <section
      id="rooms"
      aria-labelledby="featured-rooms-heading"
      className="scroll-mt-20 bg-background px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-muted uppercase">
              Room to relax, space to be you
            </p>
            <h2
              id="featured-rooms-heading"
              className="mt-3 font-display text-4xl leading-tight font-normal tracking-tight text-primary sm:text-5xl"
            >
              Find Your <span className="italic">Perfect Stay.</span>
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-muted md:text-right">
            Beautiful spaces. Restful nights.
            <br />A room that feels just right.
          </p>
        </div>

        <div className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {FEATURED_ROOM_CATEGORIES.map((item) => {
            const categoryHref = `${APP_ROUTES.rooms}?category=${item.category}`;

            return (
              <article
                key={item.category}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card transition-shadow hover:shadow-elevated"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-4 left-4 rounded-sm bg-white/95 px-3 py-1 text-[10px] font-semibold tracking-[0.14em] text-primary uppercase shadow-xs">
                    Stay a little longer
                  </span>
                  <Link
                    href={categoryHref}
                    aria-label={`Explore ${item.title} availability`}
                    className="absolute right-4 bottom-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary shadow-sm transition-transform hover:scale-105"
                  >
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <p className="text-[10px] font-semibold tracking-[0.16em] text-muted uppercase">
                    {item.eyebrow}
                  </p>
                  <h3 className="mt-2 font-display text-[26px] leading-snug font-normal text-primary">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
                    {item.description}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {item.highlights.map((highlight) => (
                      <span
                        key={highlight}
                        className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] text-muted"
                      >
                        {highlight}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto pt-6">
                    <div className="border-t border-border/80 pt-5">
                      <Link
                        href={categoryHref}
                        className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-[4px] bg-primary px-4 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-primary-hover"
                      >
                        <span>Check Availability</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        href={categoryHref}
                        className="mt-3.5 inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap text-primary transition-opacity hover:opacity-75"
                      >
                        <span>Explore category</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-center text-xs text-muted">
          Live nightly rates and room availability are loaded directly from our
          reservation system on the{" "}
          <Link
            href={APP_ROUTES.rooms}
            className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
          >
            Our Rooms
          </Link>{" "}
          page.
        </p>
      </div>
    </section>
  );
}
