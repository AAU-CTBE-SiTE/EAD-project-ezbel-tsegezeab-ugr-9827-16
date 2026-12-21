import Link from "next/link";
import { Leaf } from "lucide-react";
import { APP_ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  compactSidebar?: boolean;
  href?: string;
  className?: string;
}

export function BrandMark({
  variant = "dark",
  size = "md",
  showTagline = false,
  compactSidebar = false,
  href = APP_ROUTES.home,
  className,
}: BrandMarkProps) {
  const isLight = variant === "light";

  const iconBoxSize =
    size === "lg" ? "h-11 w-11 rounded-xl" : size === "sm" ? "h-8 w-8 rounded-lg" : "h-10 w-10 rounded-[10px]";

  const iconSize = size === "lg" ? "h-5 w-5" : size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";

  const titleSize =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-lg" : "text-[22px]";

  const content = (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center border",
          iconBoxSize,
          isLight
            ? "border-white/30 bg-white/10 text-white"
            : "border-primary/45 bg-transparent text-primary"
        )}
      >
        <Leaf className={iconSize} strokeWidth={1.6} />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "tracking-tight",
            compactSidebar
              ? "font-sans font-semibold"
              : "font-display font-medium",
            titleSize,
            isLight ? "text-white" : "text-primary"
          )}
        >
          StayEase{compactSidebar ? <span className="text-white/75">.</span> : null}
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1 text-[9px] font-medium tracking-[0.2em] uppercase",
              isLight ? "text-white/75" : "text-foreground/75"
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
    <Link
      href={href}
      className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      {content}
    </Link>
  );
}
