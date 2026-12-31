import { isPlayllu } from "@/lib/brand";

/** Hraj Fotbal's single fallback, when a venue has no photograph of its own (R6). */
export const DEFAULT_PITCH = "/pitch-default.jpg";

/** Pictures from Playllu's design, for the venues it shows, until a founder uploads one. */
const PLAYLLU_VENUES: ReadonlyArray<readonly [name: RegExp, photo: string]> = [
  [/gutovka/i, "/playllu/venue-gutovka.webp"],
  [/boti[čc]sk/i, "/playllu/venue-dome.webp"],
];

/** The picture for a venue without an uploaded one. */
export function defaultVenuePhoto(venue: string): string {
  if (!isPlayllu()) return DEFAULT_PITCH;
  return PLAYLLU_VENUES.find(([name]) => name.test(venue))?.[1] ?? "/playllu/pitch-aerial.webp";
}

/** Where the pitch is in an upright picture, for a wide crop. The middle of the dome's is its roof. */
export function venuePhotoPosition(photo: string): string {
  return photo.endsWith("/venue-dome.webp") ? "50% 62%" : "50% 40%";
}
