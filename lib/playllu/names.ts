/**
 * The same sentences with the new name in them.
 *
 * One table serves both sites until the switch, so the name is replaced as the
 * table is read rather than in forty sentences in four languages. EXACTLY
 * "Hraj Fotbal", capitals and all: "Hraj fotbal" in Czech is the instruction to
 * play football, and it stays. Email addresses stay too, because playllu.com
 * receives no mail yet. And "organiser" is spelled the way Playllu's design
 * spells it, so one page does not carry both.
 */
export function playlluNames<T>(value: T): T {
  if (typeof value === "string") return value.replaceAll("Hraj Fotbal", "Playllu").replaceAll("rganizer", "rganiser") as T;
  if (Array.isArray(value)) return value.map(playlluNames) as T;
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, key === "brand" ? PLAYLLU_BRAND : playlluNames(item)]),
    ) as T;
  }
  return value;
}

/** The wordmark in its two colours, written together: PL + AYLLU. */
const PLAYLLU_BRAND = { wordmarkLead: "PL", wordmarkAccent: "AYLLU", monogramLead: "P", monogramAccent: "" };
