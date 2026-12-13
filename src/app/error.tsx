"use client";

import { AlertIcon } from "@/components/ui/icons";
import { StateMessage } from "@/components/ui/StateMessage";

/** Last-resort boundary for unexpected errors; expected API errors are handled inline. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <StateMessage
      tone="warning"
      icon={<AlertIcon className="size-6" />}
      title="Noe gikk galt"
      action={
        <button
          type="button"
          onClick={retry}
          className="rounded-xl bg-brand px-5 py-2.5 font-medium text-on-brand transition hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
        >
          Prøv igjen
        </button>
      }
    >
      <p>En uventet feil oppstod. Prøv igjen, eller gå tilbake til forsiden.</p>
    </StateMessage>
  );
}
