"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error("StayEase route error:", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      <h1 className="font-display text-3xl font-semibold text-primary">
        Something went wrong
      </h1>
      <p className="mt-3 text-sm text-muted">
        We encountered an unexpected error while loading this page. Please try
        again.
      </p>
      <div className="mt-6 w-full">
        <ErrorMessage
          title="Application Error"
          message={error.message || "Unexpected error occurred."}
        />
      </div>
      <div className="mt-6">
        <Button onClick={reset}>Try Again</Button>
      </div>
    </main>
  );
}
