import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm, CtaBanner } from "@/features/public";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with the StayEase reception team for reservation questions, arrival planning, and stay assistance.",
};

const CONTACT_DETAILS = [
  {
    icon: MapPin,
    label: "Property address",
    value: "Synchronized from Hotel Settings once the API Gateway is connected.",
  },
  {
    icon: Phone,
    label: "Front desk phone",
    value: "Configured via property profile in the StayEase backend.",
  },
  {
    icon: Mail,
    label: "Reservations email",
    value: "Configured via property profile in the StayEase backend.",
  },
  {
    icon: Clock,
    label: "Reception hours",
    value: "24/7 guest reception and check-in assistance.",
  },
] as const;

export default function ContactPage() {
  return (
    <>
      <section className="border-b border-border/70 bg-sage/50 px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-[11px] font-medium tracking-[0.22em] text-primary/75 uppercase">
            Let&apos;s get in touch
          </p>
          <h1 className="mt-3 font-display text-4xl leading-tight font-normal tracking-tight text-primary sm:text-5xl">
            Contact <span className="italic">StayEase.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-[15px]">
            Good stays begin with a conversation. Reach out with questions about
            rooms, availability, or upcoming visits.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div>
              <h2 className="font-display text-2xl font-normal text-primary">
                Hospitality desk
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Live hotel contact information is managed in StayEase property
                settings and served from the Hotel Service microservice.
              </p>
            </div>

            <div className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-card">
              {CONTACT_DETAILS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage text-primary">
                      <Icon className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">
                        {item.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
