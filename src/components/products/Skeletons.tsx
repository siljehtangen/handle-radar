import { cn } from "@/lib/cn";

function Block({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-surface-muted", className)} />;
}

export function ResultsSkeleton() {
  return (
    <div aria-hidden="true">
      <Block className="mb-5 h-5 w-48" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-border bg-surface">
            <Block className="aspect-[4/3] rounded-none" />
            <div className="space-y-2 p-4">
              <Block className="h-3 w-1/3" />
              <Block className="h-4 w-4/5" />
              <Block className="mt-4 h-20 w-full rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" aria-hidden="true">
      <div className="space-y-4">
        <Block className="aspect-square w-full rounded-3xl" />
        <Block className="h-4 w-1/3" />
        <Block className="h-8 w-4/5" />
      </div>
      <div className="space-y-4">
        <Block className="h-56 w-full rounded-3xl" />
        {Array.from({ length: 5 }, (_, i) => (
          <Block key={i} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
