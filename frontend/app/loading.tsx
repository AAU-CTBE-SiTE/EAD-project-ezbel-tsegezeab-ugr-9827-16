import { LoadingState } from "@/components/ui/LoadingState";

export default function GlobalLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-6">
      <LoadingState message="Preparing StayEase..." size="lg" />
    </div>
  );
}
