import Link from "next/link";
import { APP_ROUTES } from "@/lib/constants";
import { BrandMark } from "@/components/layout/BrandMark";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16 text-center">
      <BrandMark size="lg" />
      <p className="mt-8 text-xs font-medium tracking-[0.2em] text-muted uppercase">
        Error 404
      </p>
      <h1 className="mt-3 font-display text-4xl font-semibold text-primary">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted">
        The page you are looking for may have been moved or does not exist.
        Return to the StayEase lobby to continue exploring.
      </p>
      <Link
        href={APP_ROUTES.home}
        className="mt-8 inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
      >
        Return Home
      </Link>
    </main>
  );
}
