import {
  Bell,
  Car,
  Clock,
  Utensils,
  Waves,
  Wifi,
} from "lucide-react";
import { HOTEL_AMENITIES } from "./editorial";

const AMENITY_ICONS = {
  wifi: Wifi,
  utensils: Utensils,
  waves: Waves,
  bell: Bell,
  car: Car,
  clock: Clock,
} as const;

/**
 * Mutually exclusive border classes matching the 3x2 hairline grid in aminities.png
 * across 1-col (mobile), 2-col (sm/md tablet), and 3-col (lg desktop) breakpoints
 * without Tailwind responsive cascade collisions.
 */
const GRID_BORDER_CLASSES = [
  "border-b border-border/80 sm:border-r lg:border-b lg:border-r",
  "border-b border-border/80 lg:border-b lg:border-r",
  "border-b border-border/80 sm:border-r lg:border-r-0 lg:border-b",
  "border-b border-border/80 lg:border-b-0 lg:border-r",
  "border-b border-border/80 sm:border-b-0 sm:border-r lg:border-r",
  "border-b-0",
] as const;

export interface AmenitiesGridSectionProps {
  showDetails?: boolean;
  eyebrow?: string;
  headingPrefix?: string;
  headingItalic?: string;
  subtitle?: string;
}

export function AmenitiesGridSection({
  showDetails = false,
  eyebrow = "THE LITTLE THINGS, TAKEN CARE OF",
  headingPrefix = "Everything You Need for a",
  headingItalic = "Perfect Stay.",
  subtitle = "Relax into your stay. We've thought of the rest.",
}: AmenitiesGridSectionProps) {
  return (
    <section
      id="amenities"
      aria-labelledby="amenities-heading"
      className="scroll-mt-20 bg-background px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-medium tracking-[0.22em] text-muted uppercase">
            {eyebrow}
          </p>
          <h2
            id="amenities-heading"
            className="mt-4 font-display text-4xl leading-[1.15] font-normal tracking-tight text-primary sm:text-5xl"
          >
            {headingPrefix}{" "}
            <span className="italic">{headingItalic}</span>
          </h2>
          <p className="mt-4 text-sm text-muted sm:text-[15px]">{subtitle}</p>
        </div>

        <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {HOTEL_AMENITIES.map((amenity, index) => {
            const Icon = AMENITY_ICONS[amenity.icon];
            const borderClass = GRID_BORDER_CLASSES[index] ?? "";

            return (
              <div
                key={amenity.id}
                className={`flex flex-col items-center px-8 py-11 text-center ${borderClass}`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sage text-primary">
                  <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                </div>
                <h3 className="mt-6 font-display text-2xl font-normal text-primary">
                  {amenity.title}
                </h3>
                <p className="mt-2.5 text-[13px] text-muted">
                  {amenity.description}
                </p>
                {showDetails ? (
                  <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted">
                    {amenity.detail}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
