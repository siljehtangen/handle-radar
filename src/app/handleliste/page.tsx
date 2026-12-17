import type { Metadata } from "next";
import { ShoppingListView } from "@/components/shopping-list/ShoppingListView";

export const metadata: Metadata = {
  title: "Handleliste",
  description: "Se hvilken butikk som er billigst for hele handlelisten din.",
};

export default function ShoppingListPage() {
  // The list lives in the browser, so the page renders it on the client.
  return <ShoppingListView />;
}
