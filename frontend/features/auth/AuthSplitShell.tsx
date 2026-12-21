import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/layout/BrandMark";
import { APP_ROUTES } from "@/lib/constants";
import { PUBLIC_IMAGES } from "@/features/public/editorial";

export interface AuthSplitShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  heroTitle?: string;
  heroSubtitle?: string;
  children: ReactNode;
}

export function AuthSplitShell({
  eyebrow,
  title,
  subtitle,
  heroTitle = "Great hospitality starts with you.",
  heroSubtitle = "Every guest. Every room. Every thoughtful detail.",
  children,
}: AuthSplitShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left editorial photography panel */}
      <div className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-primary-deep p-10 text-white lg:flex xl:p-14">
        <Image
          src={PUBLIC_IMAGES.authBedroom}
          alt="Serene StayEase boutique hotel bedroom"
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-primary-deep/90 via-primary-deep/45 to-primary-deep/35"
        />

        <div className="relative z-10">
          <BrandMark variant="light" compactSidebar />
        </div>

        <div className="relative z-10 max-w-md">
          <p className="text-[11px] font-medium tracking-[0.22em] text-white/75 uppercase">
            Welcome to a better way
          </p>
          <h2 className="mt-4 font-sans text-4xl leading-[1.15] font-medium tracking-tight text-white xl:text-[42px]">
            {heroTitle}
          </h2>
          <p className="mt-4 text-sm text-white/80">{heroSubtitle}</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex min-h-screen flex-col bg-surface px-6 py-8 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Link
            href={APP_ROUTES.home}
            className="inline-flex items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to StayEase</span>
          </Link>
          <div className="lg:hidden">
            <BrandMark size="sm" />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">
            {eyebrow}
          </p>
          <h1 className="mt-3 font-sans text-3xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>

          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
