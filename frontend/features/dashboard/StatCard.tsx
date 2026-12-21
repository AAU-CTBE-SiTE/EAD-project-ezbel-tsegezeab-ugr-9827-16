import type { ReactNode } from "react";
import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon: ReactNode;
  tone?: "default" | "green" | "blue" | "amber";
}

const iconToneClasses = {
  default: "bg-sage text-primary",
  green: "bg-status-green-bg text-status-green-fg",
  blue: "bg-status-blue-bg text-status-blue-fg",
  amber: "bg-status-amber-bg text-status-amber-fg",
} as const;

export function StatCard({
  label,
  value,
  detail,
  icon,
  tone = "default",
}: StatCardProps) {
  return (
    <Card className="flex flex-col justify-between p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted">{label}</p>
        <span
          aria-hidden="true"
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            iconToneClasses[tone]
          )}
        >
          {icon}
        </span>
      </div>
      <div className="mt-4">
        <p className="font-sans text-3xl font-semibold tracking-tight text-foreground tabular-nums">
          {value}
        </p>
        {detail ? (
          <p className="mt-1.5 text-xs text-muted">{detail}</p>
        ) : null}
      </div>
    </Card>
  );
}
