import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { APP_ROUTES } from "@/lib/constants";

export interface CtaBannerProps {
  eyebrow?: string;
  headingPrefix?: string;
  headingItalic?: string;
  subtitle?: string;
}

export function CtaBanner({
  eyebrow = "A NEW MEMORY STARTS HERE",
  headingPrefix = "Your Next Memorable Stay",
  headingItalic = "Awaits.",
  subtitle = "Join StayEase and make your next hotel experience effortless.",
}: CtaBannerProps) {
  return (
    <section className="bg-primary-deep px-4 py-20 text-center text-white sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <p className="text-[11px] font-medium tracking-[0.22em] text-white/70 uppercase">
          {eyebrow}
        </p>
        <h2 className="mt-5 font-display text-3xl leading-tight font-normal tracking-tight sm:text-5xl">
          {headingPrefix}{" "}
          <span className="italic">{headingItalic}</span>
        </h2>
        <p className="mt-5 text-sm leading-relaxed text-white/75 sm:text-base">
          {subtitle}
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <Link
            href={APP_ROUTES.register}
            className="inline-flex h-12 w-full items-center justify-center gap-4 rounded-[4px] bg-white px-7 text-sm font-medium text-primary transition-colors hover:bg-surface-muted sm:w-auto"
          >
            <span>Create an Account</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href={APP_ROUTES.login}
            className="inline-flex h-12 w-full items-center justify-center gap-4 rounded-[4px] border border-white/35 bg-transparent px-7 text-sm font-medium text-white transition-colors hover:border-white/70 hover:bg-white/10 sm:w-auto"
          >
            <span>Sign In</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <p className="mt-7 text-xs text-white/60">
          A warm welcome is just a few clicks away.
        </p>
      </div>
    </section>
  );
}
