import type { Client } from "@notionhq/client";
import type { z } from "zod";

import { sleep } from "../async/sleep.ts";
import { toSortedMap } from "../collection/to-sorted-map.ts";
import { stringify } from "../json/canonical-json.ts";
import { readDatabase, writeDatabase } from "./database.ts";
import type { NotionDatabaseConfig } from "./database.ts";
import { validatePageKeys } from "./validate-page-keys.ts";
import type { NotionContext } from "./validate-page-keys.ts";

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
