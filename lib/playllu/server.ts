import { getLocale } from "@/lib/i18n/server";
import { refundCutoffHours } from "@/lib/policy/refundCutoff";
import { playlluStrings, type PlaylluStrings } from "@/lib/playllu/strings";

export async function getPlaylluStrings(): Promise<PlaylluStrings> {
  const [locale, hours] = await Promise.all([getLocale(), refundCutoffHours()]);
  return playlluStrings(locale, hours);
}
