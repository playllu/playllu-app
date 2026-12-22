type Query = Record<string, string | string[] | undefined>;

/**
 * A path with the query it arrived with. A redirect that drops it would lose
 * `?day=`, the "booking cancelled" toast, and the `utm_` tags that say which
 * ad or post a new player came from.
 */
export function withQuery(path: string, query: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined) params.append(key, item);
    }
  }
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}
