import { isDeepStrictEqual } from "node:util";

import type { Client } from "@notionhq/client";
import type { z } from "zod";

import { sleep } from "@/src/async/sleep.ts";
import { toSortedMap } from "@/src/collection/to-sorted-map.ts";
import { stringify } from "@/src/json/canonical-json.ts";
import { readDatabase, writeDatabase } from "@/src/notion/database.ts";
import type { NotionDatabaseConfig, NotionDatabaseRow } from "@/src/notion/database.ts";

/** A Notion page context holding all, updating, and skipped pages keyed by page key. */
export type NotionContext<T> = {
  pages: Map<string, NotionDatabaseRow<T>>;
  updatingPages: Map<string, NotionDatabaseRow<T>>;
  skippedPages: Map<string, NotionDatabaseRow<T>>;
};

function validatePageKeys<T>(context: NotionContext<T>): void {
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

/** Fetch Notion database pages, parse them with a schema, and index them by `getKey`. */
export async function getPageDatas<T>(options: {
  client: Client;
  dataSourceId: string;
  configs: NotionDatabaseConfig<T>[];
  schema: z.ZodType<T>;
  getKey: (pageData: T) => string;
}): Promise<Map<string, T>> {
  const { client, dataSourceId, configs, schema, getKey } = options;

  const rows = await readDatabase(client, dataSourceId, configs);
  const pageDatas = rows.map((row) => schema.parse(row));
  const pages = toSortedMap(pageDatas, (pageData) => getKey(pageData));

  if (pageDatas.length !== pages.size) {
    throw new Error("Duplicate page key");
  }

  return pages;
}

/** Validate context page keys and write the updating pages back to Notion. */
export async function setPageDatas<T>(
  client: Client,
  context: NotionContext<T>,
  configs: NotionDatabaseConfig<T>[],
): Promise<void> {
  validatePageKeys(context);

  await writeDatabase(client, [...context.updatingPages.values()], configs, async (response) => {
    console.log(stringify(response));
    await sleep();
  });
}
