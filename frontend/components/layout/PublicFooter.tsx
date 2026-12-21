import Link from "next/link";
import { ArrowUpRight, Mail, Phone, MapPin } from "lucide-react";
import { APP_ROUTES } from "@/lib/constants";
import { BrandMark } from "./BrandMark";

export function PublicFooter() {
  return (
    <footer
      id="contact"
      className="scroll-mt-20 border-t border-border/70 bg-background text-foreground"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <BrandMark showTagline />
            <p className="mt-5 max-w-[230px] text-[13px] leading-relaxed text-muted">
              A little escape. A lasting memory.
              <br />
              Thoughtful hospitality, naturally.
            </p>
            <div className="mt-6 flex items-center gap-4 text-primary/80">
              <Link
                href={APP_ROUTES.contact}
                aria-label="Contact StayEase by email"
                className="transition-colors hover:text-primary"
              >
                <Mail className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
              </Link>
              <Link
                href={APP_ROUTES.contact}
                aria-label="Contact StayEase front desk"
                className="transition-colors hover:text-primary"
              >
                <Phone className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
              </Link>
              <Link
                href={APP_ROUTES.contact}
                aria-label="StayEase location details"
                className="transition-colors hover:text-primary"
              >
                <MapPin className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div>
            <h2 className="text-[13px] font-semibold text-primary">
              Explore StayEase
            </h2>
            <ul className="mt-5 space-y-3 text-[13px] text-muted">
              <li>
                <Link
                  href="/#rooms"
                  className="transition-colors hover:text-primary"
                >
                  Our Rooms
                </Link>
              </li>
              <li>
                <Link
                  href="/#about"
                  className="transition-colors hover:text-primary"
                >
                  Our Story
                </Link>
              </li>
              <li>
                <Link
                  href="/#amenities"
                  className="transition-colors hover:text-primary"
                >
                  Hotel Amenities
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-[13px] font-semibold text-primary">
              Your stay
            </h2>
            <ul className="mt-5 space-y-3 text-[13px] text-muted">
              <li>
                <Link
                  href={APP_ROUTES.login}
                  className="transition-colors hover:text-primary"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  href={APP_ROUTES.register}
                  className="transition-colors hover:text-primary"
                >
                  Create an Account
                </Link>
              </li>
              <li>
                <Link
                  href={APP_ROUTES.rooms}
                  className="transition-colors hover:text-primary"
                >
                  Book Your Stay
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-[13px] font-semibold text-primary">
              Let&apos;s get in touch
            </h2>
            <p className="mt-5 text-[13px] text-muted">
              Good stays begin with a conversation.
            </p>
            <Link
              href={APP_ROUTES.contact}
              className="mt-5 inline-flex items-center gap-6 border-b border-primary pb-1.5 text-[13px] font-medium text-primary transition-opacity hover:opacity-80"
            >
              <span>Contact our team</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-border/80 pt-6 text-xs text-muted sm:flex-row">
          <p>&copy; {new Date().getFullYear()} StayEase. All rights reserved.</p>
          <p>Made for moments that matter.</p>
        </div>
      </div>
    </footer>
  );
}
