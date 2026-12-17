import "server-only";

import type { KassalappErrorKind } from "./types";

export type { KassalappErrorKind };

const BASE_URL = "https://kassal.app/api/v1";
const REQUEST_TIMEOUT_MS = 10_000;

export class KassalappError extends Error {
  readonly kind: KassalappErrorKind;

  constructor(kind: KassalappErrorKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "KassalappError";
    this.kind = kind;
  }
}

function statusToKind(status: number): KassalappErrorKind {
  if (status === 401 || status === 403) return "unauthorized";
  if (status === 404) return "not-found";
  if (status === 429) return "rate-limited";
  return "unavailable";
}

function getApiKey(): string {
  const key = process.env.KASSALAPP_API_KEY;
  if (!key) {
    throw new KassalappError(
      "misconfigured",
      "KASSALAPP_API_KEY is not set. Copy .env.example to .env.local and add your key.",
    );
  }
  return key;
}

type QueryValue = string | number | boolean | undefined;

interface RequestOptions {
  method?: "GET" | "POST";
  query?: Record<string, QueryValue>;
  body?: unknown;
}

/**
 * Performs an authenticated request against the Kassalapp API.
 * Never call this from client code: it reads the secret API key.
 */
async function kassalappRequest<T>(path: string, { method = "GET", query = {}, body }: RequestOptions): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`);
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(name, String(value));
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${getApiKey()}`,
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (cause) {
    if (cause instanceof KassalappError) throw cause;
    throw new KassalappError("unavailable", `Request to ${url.pathname} failed`, { cause });
  }

  if (!response.ok) {
    throw new KassalappError(
      statusToKind(response.status),
      `Kassalapp responded ${response.status} for ${method} ${url.pathname}`,
    );
  }

  return (await response.json()) as T;
}

export function kassalappGet<T>(path: string, query: Record<string, QueryValue> = {}): Promise<T> {
  return kassalappRequest<T>(path, { query });
}

export function kassalappPost<T>(path: string, body: unknown): Promise<T> {
  return kassalappRequest<T>(path, { method: "POST", body });
}
