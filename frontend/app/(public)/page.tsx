import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Heart,
  Leaf,
  Sparkles,
} from "lucide-react";
import {
  AmenitiesGridSection,
  CtaBanner,
  FeaturedCategoriesSection,
  HERO_TRUST_ITEMS,
  HOSPITALITY_PILLARS,
  PUBLIC_IMAGES,
} from "@/features/public";
import { APP_ROUTES } from "@/lib/constants";

const TRUST_ICONS = {
  leaf: Leaf,
  heart: Heart,
  sparkles: Sparkles,
} as const;

export default function LandingPage() {
  return (
    <>
      {/* 1. Full-bleed Hero (matches landing.png) */}
      <section
        id="home"
        className="relative flex min-h-[78vh] w-full scroll-mt-20 flex-col justify-between overflow-hidden bg-primary-deep text-white sm:min-h-[82vh]"
      >
        <Image
          src={PUBLIC_IMAGES.heroCourtyard}
          alt="StayEase courtyard pool surrounded by limestone arches and olive trees"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0e1f18]/80 via-[#0e1f18]/45 to-[#0e1f18]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0e1f18]/75 via-transparent to-[#0e1f18]/20"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="flex items-center gap-3 text-[11px] font-medium tracking-[0.24em] text-white/85 uppercase">
              <span className="inline-block h-px w-7 bg-white/60" aria-hidden="true" />
              <span>Your stay, beautifully reimagined</span>
            </p>
            <h1 className="mt-6 font-display text-5xl leading-[1.08] font-normal tracking-tight text-white sm:text-6xl lg:text-[68px]">
              Experience Comfort.
              <br />
              <span className="italic">Discover Hospitality.</span>
            </h1>
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
              Your perfect stay begins here. Discover exceptional comfort,
              thoughtful hospitality, and unforgettable experiences at StayEase.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <a
                href="#rooms"
                className="inline-flex h-12 items-center justify-center gap-4 rounded-[4px] bg-white px-7 text-sm font-medium text-primary transition-colors hover:bg-surface-muted"
              >
                <span>Explore Our Rooms</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link
                href={APP_ROUTES.rooms}
                className="inline-flex h-12 items-center justify-center gap-4 rounded-[4px] border border-white/55 bg-white/5 px-7 text-sm font-medium text-white backdrop-blur-[2px] transition-colors hover:border-white hover:bg-white/15"
              >
                <span>Book Your Stay</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 pb-8 sm:px-6 lg:px-8">
          <p className="hidden text-[10px] font-medium tracking-[0.2em] text-white/75 uppercase sm:block">
            Boutique comfort. Genuine hospitality.
          </p>
          <a
            href="#welcome"
            aria-label="Scroll to introduction"
            className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/50 text-white transition-colors hover:border-white hover:bg-white/15 sm:mx-0"
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
          <p className="hidden text-[10px] font-medium tracking-[0.2em] text-white/75 uppercase sm:block">
            A little escape, a lasting memory.
          </p>
        </div>
      </section>

      {/* 2. Three-item Trust Strip (matches bottom of landing.png) */}
      <div className="border-b border-border/70 bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-6 px-4 py-6 sm:flex-row sm:gap-12 sm:px-6 lg:gap-16">
          {HERO_TRUST_ITEMS.map((item) => {
            const Icon = TRUST_ICONS[item.icon];
            return (
              <div
                key={item.id}
                className="flex items-center gap-2.5 text-[13px] text-primary"
              >
                <Icon className="h-4 w-4 text-primary/80" strokeWidth={1.6} aria-hidden="true" />
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Welcome Editorial Split (matches landingpart.png) */}
      <section
        id="welcome"
        aria-labelledby="welcome-heading"
        className="overflow-x-clip bg-background px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-12 lg:gap-16">
          <div className="relative lg:col-span-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -bottom-4 hidden h-[92%] w-[92%] rounded-md border border-border-strong/80 lg:block"
            />
            <div className="relative aspect-[4/4] w-full overflow-hidden rounded-md bg-surface-muted shadow-card">
              <Image
                src={PUBLIC_IMAGES.welcomeLobby}
                alt="Warm sunlit StayEase lobby with olive tree and walnut reception"
                fill
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover"
              />
            </div>

            <div className="relative mt-4 flex items-center gap-3.5 rounded-sm bg-primary-deep px-6 py-5 text-white shadow-elevated lg:absolute lg:-right-6 lg:bottom-8 lg:mt-0 lg:max-w-xs">
              <Leaf className="h-5 w-5 shrink-0 text-white/85" strokeWidth={1.5} aria-hidden="true" />
              <p className="font-display text-lg leading-snug font-normal">
                Come as a guest.
                <br />
                <span className="italic">Leave feeling at home.</span>
              </p>
            </div>
            <p className="mt-3 text-[10px] font-medium tracking-[0.2em] text-muted uppercase">
              The art of feeling at home
            </p>
          </div>

          <div className="lg:col-span-6 lg:pl-6">
            <p className="text-[11px] font-medium tracking-[0.22em] text-muted uppercase">
              More than a place to stay
            </p>
            <h2
              id="welcome-heading"
              className="mt-4 font-display text-4xl leading-[1.12] font-normal tracking-tight text-primary sm:text-5xl"
            >
              Welcome to
              <br />
              <span className="italic">StayEase.</span>
            </h2>
            <p className="mt-6 text-[15px] leading-relaxed text-foreground/90">
              Some places make you feel at home from the moment you arrive.
              StayEase is one of them.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              From beautifully designed rooms to the warmth of our welcome,
              every detail is thoughtfully chosen to help you slow down, settle
              in, and savour your stay. Whether you&apos;re here for a little
              adventure or a well-deserved pause, we&apos;ll make it memorable.
            </p>

            <ul className="mt-7 space-y-2.5 text-sm text-foreground/85">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-primary" strokeWidth={1.8} aria-hidden="true" />
                <span>Thoughtful little details</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-primary" strokeWidth={1.8} aria-hidden="true" />
                <span>A genuinely warm welcome</span>
              </li>
            </ul>

            <Link
              href={APP_ROUTES.about}
              className="mt-9 inline-flex items-center gap-6 border-b border-primary pb-1.5 text-sm font-medium text-primary transition-opacity hover:opacity-75"
            >
              <span>Get to know us</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Featured Room Categories (matches ourroom.png) */}
      <FeaturedCategoriesSection />

      {/* 5. Amenities 3x2 Hairline Grid (matches aminities.png) */}
      <AmenitiesGridSection />

      {/* 6. Hospitality Standards Band */}
      <section className="border-y border-border/70 bg-surface px-4 py-16 sm:px-6 lg:px-8">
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

      {/* 7. Philosophy Sage Band with Arched Photo (matches aboutus.png) */}
      <section
        id="about"
        aria-labelledby="philosophy-heading"
        className="scroll-mt-20 bg-sage px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-medium tracking-[0.22em] text-primary/70 uppercase">
              Our philosophy
            </p>
            <h2
              id="philosophy-heading"
              className="mt-4 font-display text-4xl leading-[1.12] font-normal tracking-tight text-primary sm:text-5xl"
            >
              Good stays begin
              <br />
              with <span className="italic">good people.</span>
            </h2>
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-primary/80 sm:text-[15px]">
              We believe the best hospitality feels effortless. A familiar
              smile. A thoughtful recommendation. That little extra that makes
              your day.
            </p>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-primary/80 sm:text-[15px]">
              At StayEase, we&apos;re here to create more than a comfortable
              stay. We&apos;re here to create a feeling you&apos;ll want to come
              back to.
            </p>
            <p className="mt-8 font-display text-lg text-primary italic">
              With warmth, the StayEase team
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative mx-auto aspect-[4/3] max-w-lg overflow-hidden rounded-t-[200px] rounded-b-lg bg-sage-muted shadow-card">
              <Image
                src={PUBLIC_IMAGES.philosophyPool}
                alt="Peaceful StayEase courtyard pool at golden hour"
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-primary-deep/65 to-transparent"
              />
              <p className="absolute inset-x-0 bottom-4 text-center text-[10px] font-medium tracking-[0.22em] text-white/90 uppercase">
                Your own little corner of calm.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Deep Forest Green CTA Banner (matches aboutus.png + footer.png) */}
      <CtaBanner />
    </>
  );
}
