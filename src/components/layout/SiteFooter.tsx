import { OUTDATED_AFTER_DAYS } from "@/lib/products/compare";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Prisdata fra{" "}
          <a
            href="https://kassal.app"
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-brand"
            target="_blank"
            rel="noreferrer"
          >
            Kassalapp
          </a>
          . Nettpriser kan avvike fra prisen i butikk.
        </p>
        <p>Priser eldre enn {OUTDATED_AFTER_DAYS} dager regnes som utdaterte.</p>
      </div>
    </footer>
  );
}
