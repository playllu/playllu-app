/** `2027-01-05T18:00`, the time on a clock in that zone: what a `datetime-local` field holds. */
export function wallClock(at: Date, timeZone: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(at)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/**
 * The instant at which a clock in that zone shows this time.
 *
 * Guess that the zone is UTC, see what its clock shows then, and move by the
 * difference. Twice, because the first move can cross a summer-time change.
 */
export function instantAt(local: string, timeZone: string): Date {
  const wanted = Date.parse(`${local}Z`);
  let at = wanted;
  for (let pass = 0; pass < 2; pass += 1) {
    if (Number.isNaN(at)) return new Date(Number.NaN);
    at += wanted - Date.parse(`${wallClock(new Date(at), timeZone)}Z`);
  }
  return new Date(at);
}
