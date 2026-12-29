import { isPlayllu } from "@/lib/brand";

/** The passes of one city. Hraj Fotbal has one city and one address. */
export function passHref(city: string): string {
  return isPlayllu() ? `/pass?city=${city}` : "/pass";
}
