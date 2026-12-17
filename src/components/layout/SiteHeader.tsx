import Link from "next/link";
import { ListNavLink } from "@/components/shopping-list/ListNavLink";

function RadarMark() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-brand" />
      <circle cx="16" cy="16" r="9" className="stroke-on-brand" strokeOpacity="0.45" strokeWidth="1.5" fill="none" />
      <circle cx="16" cy="16" r="4.5" className="stroke-on-brand" strokeOpacity="0.7" strokeWidth="1.5" fill="none" />
      <path d="M16 16 23 9" className="stroke-on-brand" strokeWidth="2" strokeLinecap="round" />
      <circle cx="21.5" cy="19.5" r="1.8" className="fill-on-brand" />
    </svg>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-border/70 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70 sticky top-0 z-20">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
        >
          <RadarMark />
          <span className="text-lg">Handleradar</span>
        </Link>
        <div className="flex items-center gap-5">
          <p className="hidden text-sm text-muted lg:block">Finn billigste butikk – på sekunder</p>
          <ListNavLink />
        </div>
      </div>
    </header>
  );
}
