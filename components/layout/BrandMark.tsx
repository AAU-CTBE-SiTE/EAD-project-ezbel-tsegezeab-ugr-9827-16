import Link from "next/link";
import { APP_ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  href?: string;
  className?: string;
}

export function BrandMark({
  variant = "dark",
  size = "md",
  showTagline = false,
  href = APP_ROUTES.home,
  className,
}: BrandMarkProps) {
  const isLight = variant === "light";

  const iconSize =
    size === "lg" ? "h-11 w-11 text-lg" : size === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm";

  const titleSize =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-xl";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-md border font-display font-semibold tracking-wider",
          iconSize,
          isLight
            ? "border-white/25 bg-white/10 text-white"
            : "border-primary/20 bg-primary text-white"
        )}
      >
        SE
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display font-semibold tracking-tight",
            titleSize,
            isLight ? "text-white" : "text-primary"
          )}
        >
          StayEase
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1 text-[10px] font-medium tracking-[0.16em] uppercase",
              isLight ? "text-white/75" : "text-muted"
            )}
          >
            A Stay to Remember
          </span>
        ) : null}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
      {content}
    </Link>
  );
}
