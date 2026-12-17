import type { KassalappErrorKind } from "@/lib/kassalapp/types";
import { AlertIcon } from "@/components/ui/icons";
import { RetryButton } from "@/components/ui/RetryButton";
import { StateMessage } from "@/components/ui/StateMessage";

const MESSAGES: Record<KassalappErrorKind, { title: string; body: string }> = {
  "rate-limited": {
    title: "Litt for mange søk akkurat nå",
    body: "Prisdatabasen begrenser antall oppslag per minutt. Vent noen sekunder og prøv igjen.",
  },
  unavailable: {
    title: "Fikk ikke kontakt med prisdatabasen",
    body: "Det kan være et midlertidig problem. Prøv igjen om litt.",
  },
  unauthorized: {
    title: "Prisdata er ikke tilgjengelig",
    body: "Tjenesten er ikke riktig satt opp akkurat nå.",
  },
  misconfigured: {
    title: "Prisdata er ikke tilgjengelig",
    body: "Tjenesten er ikke riktig satt opp akkurat nå.",
  },
  "not-found": {
    title: "Fant ikke varen",
    body: "Varen finnes ikke i prisdatabasen.",
  },
};

const DEVELOPER_HINT: Partial<Record<KassalappErrorKind, string>> = {
  unauthorized: "Kassalapp avviste API-nøkkelen. Sjekk KASSALAPP_API_KEY i .env.local.",
  misconfigured: "KASSALAPP_API_KEY mangler. Kopier .env.example til .env.local og legg inn nøkkelen.",
};

/**
 * Friendly message for a failed Kassalapp request. Pass `onRetry` from client
 * code that fetches by itself; by default "try again" refreshes the page.
 */
export function ApiErrorMessage({ error, onRetry }: { error: KassalappErrorKind; onRetry?: () => void }) {
  const { title, body } = MESSAGES[error];
  const hint = process.env.NODE_ENV === "development" ? DEVELOPER_HINT[error] : undefined;

  return (
    <StateMessage
      tone="warning"
      icon={<AlertIcon className="size-6" />}
      title={title}
      action={error === "not-found" ? undefined : <RetryButton onRetry={onRetry} />}
    >
      <p>{body}</p>
      {hint && <p className="mt-3 rounded-lg bg-surface-muted px-3 py-2 font-mono text-xs">{hint}</p>}
    </StateMessage>
  );
}
