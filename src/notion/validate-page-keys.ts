import { isDeepStrictEqual } from "node:util";

/** Validate that page keys equal the union of updating and skipped keys, which must not overlap. */
export function validatePageKeys(
  pageKeys: Iterable<string>,
  updatingKeys: Iterable<string>,
  skippedKeys: Iterable<string>,
): void {
  const pageKeySet = new Set(pageKeys);
  const updatingKeySet = new Set(updatingKeys);
  const skippedKeySet = new Set(skippedKeys);

  const duplicateKeys = [...updatingKeySet].filter((key) => skippedKeySet.has(key));

  if (duplicateKeys.length > 0) {
    const keys = duplicateKeys.toSorted().join(",");
    throw new Error(`Updating and skipped keys overlap: ${keys}`);
  }

  const mergedKeySet = new Set([...updatingKeySet, ...skippedKeySet]);

  if (!isDeepStrictEqual(pageKeySet, mergedKeySet)) {
    const keys = [...pageKeySet.difference(mergedKeySet)].toSorted().join(",");
    throw new Error(`Page keys do not match updating plus skipped keys: ${keys}`);
  }
}
