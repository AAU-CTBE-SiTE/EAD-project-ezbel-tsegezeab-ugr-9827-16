import { Suspense } from "react";
import type { Metadata } from "next";
import { GuestOnly } from "@/components/auth";
import { LoadingState } from "@/components/ui";
import { AuthSplitShell, LoginForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to your StayEase account to manage reservations, explore rooms, or access hotel operations.",
};

export default function LoginPage() {
  return (
    <AuthSplitShell
      eyebrow="Your hotel, in harmony"
      title="Welcome back."
      subtitle="Sign in to your StayEase account."
    >
      <Suspense fallback={<LoadingState message="Loading sign in..." size="md" />}>
        <GuestOnly>
          <LoginForm />
        </GuestOnly>
      </Suspense>
    </AuthSplitShell>
  );
}
