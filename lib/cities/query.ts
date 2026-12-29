import { isPlayllu } from "@/lib/brand";

/**
 * Narrows a read of credits or passes to one city.
 *
 * Hraj Fotbal has one city and may be running on a database that does not have
 * the column yet, so there the read is left as it was.
 */
export function inCity<Q extends { eq: (column: "city", value: string) => Q }>(query: Q, city: string): Q {
  return isPlayllu() ? query.eq("city", city) : query;
}
