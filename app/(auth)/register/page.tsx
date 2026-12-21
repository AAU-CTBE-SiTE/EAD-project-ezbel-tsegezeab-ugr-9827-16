import type { Metadata } from "next";
import { AuthSplitShell, RegisterForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Register as a StayEase guest to browse live availability, reserve rooms, and manage your upcoming stays.",
};

export default function RegisterPage() {
  return (
    <AuthSplitShell
      eyebrow="Begin your stay"
      title="Create your account."
      subtitle="Join StayEase to reserve rooms and manage your personal stays."
      heroTitle="A calm stay begins before you arrive."
      heroSubtitle="Create an account for effortless bookings and personal stay management."
    >
      <RegisterForm />
    </AuthSplitShell>
  );
}
