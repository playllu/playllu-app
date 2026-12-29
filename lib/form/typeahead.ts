/** "Česko" is found by "ces", and case never matters. */
function plain(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
}

/**
 * Where a list jumps when somebody types, or -1 for nowhere. The rules are a
 * native `<select>`'s: letters typed quickly spell the start of a name, and one
 * letter pressed again and again walks through the names that start with it.
 */
export function typeahead(labels: readonly string[], typed: string, from: number): number {
  const text = plain(typed);
  if (text === "") return -1;
  const same = [...text].every((letter) => letter === text[0]);
  const query = same ? text[0] : text;
  // A new letter, or the same one again, looks past the current row.
  const start = same ? from + 1 : Math.max(from, 0);
  for (let step = 0; step < labels.length; step += 1) {
    const index = (start + step) % labels.length;
    if (plain(labels[index]).startsWith(query)) return index;
  }
  return -1;
}
