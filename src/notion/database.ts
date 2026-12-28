import { isFullPage, iteratePaginatedAPI } from "@notionhq/client";
import type {
  Client,
  PageObjectResponse,
  UpdatePageParameters,
  UpdatePageResponse,
} from "@notionhq/client";
import pMap from "p-map";

import type { NotionPagePropertyRequest } from "@/src/notion/property.ts";

/** Map one schema field to a Notion column with optional read and write converters. */
type NotionDatabaseFieldConfig<T, K extends keyof T> = {
  column: string;
  field: K;
  read?: (page: PageObjectResponse, column: string) => T[K];
  write?: (value: T[K]) => NotionPagePropertyRequest;
};

/** Configuration entries mapping schema fields to Notion columns. */
export type NotionDatabaseConfig<T> = {
  [K in keyof T]: NotionDatabaseFieldConfig<T, K>;
}[keyof T];

/** A database row read from Notion, carrying the page id plus mapped schema fields. */
export type NotionDatabaseRow<T> = T & { id: string };

function assertReadFields<T>(
  row: { id: string },
  configs: NotionDatabaseConfig<T>[],
): asserts row is NotionDatabaseRow<T> {
  for (const config of configs) {
    if (config.read !== undefined && !(config.field in row)) {
      throw new Error(`Field "${String(config.field)}" was not read into row "${row.id}"`);
    }
  }
}

/** Read all full pages from a Notion data source and map them into schema rows. */
export async function readDatabase<T>(
  client: Client,
  dataSourceId: string,
  configs: NotionDatabaseConfig<T>[],
): Promise<NotionDatabaseRow<T>[]> {
  const pages = iteratePaginatedAPI(client.dataSources.query, { data_source_id: dataSourceId });
  const rows: NotionDatabaseRow<T>[] = [];

  for await (const page of pages) {
    if (!isFullPage(page)) {
      continue;
    }

    const row = { id: page.id };

    for (const config of configs) {
      if (config.read === undefined) {
        continue;
      }

      const value = config.read(page, config.column);
      Object.assign(row, { [config.field]: value });
    }

    assertReadFields(row, configs);
    rows.push(row);
  }

  return rows;
}

function writeProperty<T, K extends keyof T>(
  row: NotionDatabaseRow<T>,
  config: NotionDatabaseFieldConfig<T, K>,
): NotionPagePropertyRequest | undefined {
  if (config.write === undefined) {
    return undefined;
  }

  const value = row[config.field];
  const property = config.write(value);

  return property;
}

/** Write schema rows back to Notion pages. */
export async function writeDatabase<T>(
  client: Client,
  rows: NotionDatabaseRow<T>[],
  configs: NotionDatabaseConfig<T>[],
  completion?: (response: UpdatePageResponse) => Promise<void>,
): Promise<void> {
  const pages: UpdatePageParameters[] = [];

  for (const row of rows) {
    const properties: NonNullable<UpdatePageParameters["properties"]> = {};

    for (const config of configs) {
      const property = writeProperty(row, config);

      if (property === undefined) {
        continue;
      }

      properties[config.column] = property;
    }

    pages.push({ page_id: row.id, properties });
  }

  await pMap(
    pages,
    async (page) => {
      const response = await client.pages.update(page);
      await completion?.(response);
    },
    { concurrency: 1 },
  );
}
