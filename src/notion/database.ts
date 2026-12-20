import { isFullPage, iteratePaginatedAPI } from "@notionhq/client";
import type { Client, PageObjectResponse, UpdatePageParameters } from "@notionhq/client";

import type { NotionPagePropertyRequest } from "./property.ts";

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

/** Counts returned after writing database rows. */
export type NotionDatabaseWriteSummary = {
  skipped: number;
  updated: number;
};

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

    const row = { id: page.id } as NotionDatabaseRow<T>;

    for (const config of configs) {
      if (config.read === undefined) {
        continue;
      }

      const value = config.read(page, config.column);
      Object.assign(row, { [config.field]: value });
    }

    rows.push(row);
  }

  return rows;
}

/** Write schema rows back to Notion pages, skipping entries matched by `skip`. */
export async function writeDatabase<T>(
  client: Client,
  rows: NotionDatabaseRow<T>[],
  configs: NotionDatabaseConfig<T>[],
  skip?: (row: NotionDatabaseRow<T>) => boolean,
  sleep?: () => Promise<void>,
): Promise<NotionDatabaseWriteSummary> {
  const pages: UpdatePageParameters[] = [];
  let skipped = 0;

  for (const row of rows) {
    if (skip?.(row) === true) {
      skipped += 1;
      continue;
    }

    const properties: Record<string, NotionPagePropertyRequest> = {};

    for (const config of configs) {
      if (config.write === undefined) {
        continue;
      }

      const value = row[config.field];
      const write = config.write as (input: unknown) => NotionPagePropertyRequest;
      properties[config.column] = write(value);
    }

    pages.push({ page_id: row.id, properties });
  }

  const tasks = pages.map(async (page) => {
    await client.pages.update(page);
    await sleep?.();
  });

  await Promise.all(tasks);

  return { skipped, updated: pages.length };
}
