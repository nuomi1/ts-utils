/** Build a Map keyed by `getKey` with entries sorted by key in lexicographical order. */
export function toSortedMap<T>(items: T[], getKey: (item: T) => string): Map<string, T> {
  const entries: [string, T][] = items.map((item) => [getKey(item), item]);
  entries.sort((a, b) => a[0].localeCompare(b[0]));
  const map = new Map(entries);

  return map;
}
