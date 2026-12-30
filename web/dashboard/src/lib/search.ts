const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** True when every word of the query appears in the text, ignoring case and accents. */
export function matches(text: string, query: string) {
  const haystack = normalize(text);
  return normalize(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}
