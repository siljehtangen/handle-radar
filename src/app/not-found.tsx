import Link from "next/link";
import { SearchIcon } from "@/components/ui/icons";
import { StateMessage } from "@/components/ui/StateMessage";

export default function NotFound() {
  return (
    <StateMessage
      icon={<SearchIcon className="size-6" />}
      title="Fant ikke siden eller varen"
      action={
        <Link
          href="/"
          className="rounded-xl bg-brand px-5 py-2.5 font-medium text-on-brand transition hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
        >
          Gå til søk
        </Link>
      }
    >
      <p>Varen finnes kanskje ikke lenger i prisdatabasen. Prøv å søke etter den på nytt.</p>
    </StateMessage>
  );
}
