import {
  Bot,
  Building2,
  CalendarCheck,
  ShieldCheck,
} from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ReservationStatusBadge,
  RoomStatusBadge,
} from "@/components/ui";
import { env } from "@/lib/env";

const FOUNDATION_MODULES = [
  {
    title: "Hotel & Room Service",
    description:
      "Typed DTO contracts and gateway service layer ready for room inventory, categories, pricing, and status management.",
    icon: Building2,
  },
  {
    title: "Reservation Workflow",
    description:
      "Lifecycle transition definitions (PENDING → CONFIRMED → CHECKED_IN → CHECKED_OUT) aligned with backend business rules.",
    icon: CalendarCheck,
  },
  {
    title: "Security & RBAC",
    description:
      "Centralized API Gateway client configured for stateless JWT authentication across ADMIN, RECEPTIONIST, and CUSTOMER roles.",
    icon: ShieldCheck,
  },
  {
    title: "Spring AI Assistant",
    description:
      "Dedicated AI service contract prepared for grounded hotel queries powered by Spring AI and Ollama.",
    icon: Bot,
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicNavbar />

      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.2em] text-secondary uppercase">
              {env.appTagline}
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
              StayEase Hotel Management System
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted sm:text-lg">
              Foundation architecture established with Next.js App Router,
              strict TypeScript, Tailwind CSS design tokens, reusable UI
              components, and Spring Cloud API Gateway service contracts.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FOUNDATION_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Card key={mod.title}>
                  <CardHeader className="border-b-0 pb-2">
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary-light text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-base">{mod.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <CardDescription className="text-xs leading-relaxed">
                      {mod.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="mt-10">
            <CardHeader>
              <CardTitle>Design System &amp; Status Indicators</CardTitle>
              <CardDescription>
                Reusable StayEase palette and domain status badges ready for
                upcoming feature phases.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <RoomStatusBadge status="AVAILABLE" />
              <RoomStatusBadge status="OCCUPIED" />
              <RoomStatusBadge status="MAINTENANCE" />
              <span className="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />
              <ReservationStatusBadge status="PENDING" />
              <ReservationStatusBadge status="CONFIRMED" />
              <ReservationStatusBadge status="CHECKED_IN" />
              <ReservationStatusBadge status="CHECKED_OUT" />
              <ReservationStatusBadge status="CANCELLED" />
            </CardContent>
          </Card>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
