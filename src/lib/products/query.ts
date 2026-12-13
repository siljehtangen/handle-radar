const MAX_QUERY_LENGTH = 80;

/** Turns a raw `?q=` value into a clean search string ("" when absent). */
export function normalizeQuery(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return (value ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
}

const EAN_PATTERN = /^\d{4,14}$/;

export function isValidEan(value: string): boolean {
  return EAN_PATTERN.test(value);
}
