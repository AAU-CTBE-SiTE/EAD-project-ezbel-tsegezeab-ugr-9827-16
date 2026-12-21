import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  BedDouble,
  Bot,
  CalendarCheck,
  Globe,
  Settings,
  UserCog,
  Users,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { APP_ROUTES } from "@/lib/constants";
import type { UserRole } from "@/types";

interface ShortcutItem {
  label: string;
  description: string;
  href?: string;
  icon: typeof BedDouble;
  roles: readonly UserRole[];
  phase?: string;
}

const SHORTCUT_ITEMS: readonly ShortcutItem[] = [
  {
    label: "Public Room Catalog",
    description: "Inspect the live guest room browsing experience.",
    href: APP_ROUTES.rooms,
    icon: BedDouble,
    roles: ["ADMIN", "RECEPTIONIST"],
  },
  {
    label: "Public Website",
    description: "Return to the StayEase guest landing page.",
    href: APP_ROUTES.home,
    icon: Globe,
    roles: ["ADMIN", "RECEPTIONIST"],
  },
  {
    label: "Room Management",
    description: "Add, edit, price, and update room statuses.",
    href: APP_ROUTES.dashboardRooms,
    icon: BedDouble,
    roles: ["ADMIN", "RECEPTIONIST"],
  },
  {
    label: "Reservation Desk",
    description: "Confirm, check in, check out, and cancel bookings.",
    href: APP_ROUTES.dashboardReservations,
    icon: CalendarCheck,
    roles: ["ADMIN", "RECEPTIONIST"],
  },
  {
    label: "Guest Directory",
    description: "Manage guest profiles and stay histories.",
    href: APP_ROUTES.dashboardGuests,
    icon: Users,
    roles: ["ADMIN", "RECEPTIONIST"],
  },
  {
    label: "Staff Management",
    description: "Create staff accounts, assign roles, and manage access.",
    href: APP_ROUTES.dashboardStaff,
    icon: UserCog,
    roles: ["ADMIN"],
  },
  {
    label: "Reports & Analytics",
    description: "Explore revenue trends and category performance.",
    href: APP_ROUTES.dashboardReports,
    icon: BarChart3,
    roles: ["ADMIN"],
  },
  {
    label: "AI Hotel Assistant",
    description: "Query live property data using Spring AI.",
    href: APP_ROUTES.dashboardAiAssistant,
    icon: Bot,
    roles: ["ADMIN", "RECEPTIONIST"],
  },
  {
    label: "Property Settings",
    description: "Configure hotel details, profile, and preferences.",
    href: APP_ROUTES.dashboardSettings,
    icon: Settings,
    roles: ["ADMIN", "RECEPTIONIST"],
  },
];

export interface OperationalShortcutsCardProps {
  role: UserRole;
}

export function OperationalShortcutsCard({
  role,
}: OperationalShortcutsCardProps) {
  const items = SHORTCUT_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <CardTitle className="font-sans text-base font-semibold">
          Operational shortcuts
        </CardTitle>
        <CardDescription className="mt-1 text-xs">
          {role === "ADMIN"
            ? "Available actions and upcoming management modules for administrators."
            : "Available front-desk links and upcoming operational modules."}
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;

          if (item.href) {
            return (
              <Link
                key={item.label}
                href={item.href}
                className="group flex items-start gap-3 rounded-lg border border-border bg-background/60 p-3.5 transition-colors hover:border-primary/40 hover:bg-surface"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-sage text-primary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-foreground group-hover:text-primary">
                      {item.label}
                    </p>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-muted transition-colors group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted">
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          }

          return (
            <div
              key={item.label}
              aria-disabled="true"
              className="flex items-start gap-3 rounded-lg border border-dashed border-border bg-surface-muted/40 p-3.5 opacity-75"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface text-muted">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-medium text-foreground">
                    {item.label}
                  </p>
                  {item.phase ? (
                    <span className="shrink-0 rounded border border-border bg-surface px-1.5 py-0.5 text-[9px] font-medium text-muted uppercase">
                      {item.phase}
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-muted">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
