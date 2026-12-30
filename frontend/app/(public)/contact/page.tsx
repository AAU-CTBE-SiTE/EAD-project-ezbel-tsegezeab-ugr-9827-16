import type { Metadata } from "next";
import { CtaBanner, HospitalityDeskInfo } from "@/features/public";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with the StayEase reception team for reservation questions, arrival planning, and stay assistance.",
};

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

      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-normal text-primary">
              Hospitality desk
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Live hotel contact information is managed in StayEase property
              settings and served from the Hotel Service microservice.
            </p>
          </div>

          <HospitalityDeskInfo />
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
