/** Build a Map keyed by `getKey` with entries sorted by key in lexicographical order. */
export function toSortedMap<T>(items: T[], getKey: (item: T) => string): Map<string, T> {
  const entries = items
    .map((item): [string, T] => [getKey(item), item])
    .toSorted((a, b) => a[0].localeCompare(b[0]));
  const map = new Map(entries);

  return map;
}
