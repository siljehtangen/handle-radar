"use server";

import { cookies } from "next/headers";
import { SHOW_OUTDATED_COOKIE } from "@/lib/preferences";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Saves the "show older prices" choice. Setting the cookie re-renders the page. */
export async function setShowOutdated(show: boolean): Promise<void> {
  const cookieStore = await cookies();
  if (show) {
    cookieStore.set(SHOW_OUTDATED_COOKIE, "1", {
      path: "/",
      maxAge: ONE_YEAR_SECONDS,
      sameSite: "lax",
      httpOnly: true,
    });
  } else {
    cookieStore.delete(SHOW_OUTDATED_COOKIE);
  }
}
