import "server-only";

import { cookies } from "next/headers";

export const SHOW_OUTDATED_COOKIE = "vis-eldre-priser";

/**
 * Whether the user has chosen to see prices that haven't been updated in a
 * long time (e.g. Kiwi and Coop, whose prices stopped updating in 2023).
 * Off by default.
 */
export async function getShowOutdated(): Promise<boolean> {
  return (await cookies()).get(SHOW_OUTDATED_COOKIE)?.value === "1";
}
