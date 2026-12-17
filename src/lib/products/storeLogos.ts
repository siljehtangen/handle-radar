/**
 * Logos for stores whose data comes without one (the bulk price endpoint only
 * returns store codes). Unknown stores fall back to their initials.
 */
const STORE_LOGOS: Record<string, string> = {
  BUNNPRIS: "https://kassal.app/logos/Bunnpris.svg",
  COOP_NO: "https://kassal.app/logos/Coop.svg",
  ENGROSSNETT_NO: "https://kassal.app/logos/Engrosnett.svg",
  EUROPRIS_NO: "https://kassal.app/logos/Europris.svg",
  JOKER_NO: "https://kassal.app/logos/Joker.svg",
  KIWI: "https://kassal.app/logos/Kiwi.svg",
  MENY_NO: "https://kassal.app/logos/Meny.svg",
  ODA_NO: "https://kassal.app/logos/Oda.svg",
  SPAR_NO: "https://kassal.app/logos/Spar.svg",
};

export function storeLogo(code: string): string | null {
  return STORE_LOGOS[code] ?? null;
}
