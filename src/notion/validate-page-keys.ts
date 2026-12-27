import { isDeepStrictEqual } from "node:util";

import type { NotionDatabaseRow } from "./database.ts";

/** A Notion page context holding all, updating, and skipped pages keyed by page key. */
export type NotionContext<T> = {
  pages: Map<string, NotionDatabaseRow<T>>;
  updatingPages: Map<string, NotionDatabaseRow<T>>;
  skippedPages: Map<string, NotionDatabaseRow<T>>;
};

/** Validate that page keys equal the union of updating and skipped keys, which must not overlap. */
export function validatePageKeys<T>(context: NotionContext<T>): void {
  const pageKeySet = new Set(context.pages.keys());
  const updatingKeySet = new Set(context.updatingPages.keys());
  const skippedKeySet = new Set(context.skippedPages.keys());

  const duplicateKeySet = updatingKeySet.intersection(skippedKeySet);

  if (duplicateKeySet.size > 0) {
    const keys = [...duplicateKeySet].toSorted((a, b) => a.localeCompare(b)).join(",");
    throw new Error(`Updating and skipped keys overlap: ${keys}`);
  }

  const mergedKeySet = new Set([...updatingKeySet, ...skippedKeySet]);

  if (!isDeepStrictEqual(pageKeySet, mergedKeySet)) {
    const missingKeySet = pageKeySet.difference(mergedKeySet);
    const keys = [...missingKeySet].toSorted((a, b) => a.localeCompare(b)).join(",");
    throw new Error(`Page keys do not match updating plus skipped keys: ${keys}`);
  }
}
