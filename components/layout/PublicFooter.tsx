import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { APP_ROUTES, PUBLIC_NAV_ITEMS } from "@/lib/constants";
import { BrandMark } from "./BrandMark";

export function PublicFooter() {
  return (
    <footer className="bg-primary text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <BrandMark variant="light" showTagline />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/75">
              Thoughtfully curated boutique hospitality blending timeless calm
              with effortless modern stays.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.16em] text-white/60 uppercase">
              Explore
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {PUBLIC_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-white/80 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={APP_ROUTES.login}
                  className="text-white/80 transition-colors hover:text-white"
                >
                  Guest Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.16em] text-white/60 uppercase">
              Contact
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-white/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
                <span>Property address configured via hotel settings</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
                <span>Front desk phone available in contact details</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
                <span>reservations@stayease.example</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/60 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} StayEase. All rights reserved.</p>
          <p>Boutique Hotel Management System</p>
        </div>
      </div>
    </footer>
  );
}
