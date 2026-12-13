"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { hasInAppHistory } from "@/components/navigation/InAppHistory";
import { ArrowLeftIcon } from "./icons";

/**
 * Returns to the previous page (keeping the user's search and scroll position)
 * when they came from inside the app; otherwise it's a plain link to the front page.
 */
export function BackButton() {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!hasInAppHistory()) return;
    event.preventDefault();
    router.back();
  }

  return (
    <Link
      href="/"
      onClick={handleClick}
      className="inline-flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-medium text-muted transition hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
    >
      <ArrowLeftIcon className="size-4" />
      Tilbake til søk
    </Link>
  );
}
