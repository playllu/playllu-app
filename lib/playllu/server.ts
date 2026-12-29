import { getLocale } from "@/lib/i18n/server";
import { refundCutoffHours } from "@/lib/policy/refundCutoff";
import { playlluStrings, type PlaylluStrings } from "@/lib/playllu/strings";
import { playlluWords, type PlaylluWords } from "@/lib/playllu/words";

export async function getPlaylluStrings(): Promise<PlaylluStrings> {
  const [locale, hours] = await Promise.all([getLocale(), refundCutoffHours()]);
  return playlluStrings(locale, hours);
}

/** The words of the 29 December design — see `lib/playllu/words.ts`. */
export async function getPlaylluWords(): Promise<PlaylluWords> {
  return playlluWords(await getLocale());
}
