"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect } from "react";

// Per browser tab: where the user landed, and whether they've moved since.
let landingPath: string | null = null;
let hasNavigated = false;

function Tracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (landingPath === null) landingPath = pathname;
    else if (pathname !== landingPath) hasNavigated = true;
  }, [pathname]);

  return null;
}

/**
 * Records client-side navigations so a "back" button knows whether going back
 * returns to the user's search or would leave the site. Renders nothing; the
 * Suspense boundary keeps it from blocking prerendering.
 */
export function NavigationTracker() {
  return (
    <Suspense fallback={null}>
      <Tracker />
    </Suspense>
  );
}

export function hasInAppHistory(): boolean {
  return hasNavigated;
}
