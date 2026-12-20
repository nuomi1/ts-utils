import type {
  Client,
  PageObjectResponse,
  QueryDataSourceResponse,
  UpdatePageParameters,
} from "@notionhq/client";
import { expect, test } from "vite-plus/test";

import { readDatabase, writeDatabase } from "../../src/notion/database.ts";
import type { NotionDatabaseConfig, NotionDatabaseRow } from "../../src/notion/database.ts";
import {
  getCheckbox,
  getNumber,
  getTitle,
  setCheckbox,
  setNumber,
  setTitle,
} from "../../src/notion/property.ts";

type Row = {
  active: boolean;
  name: string[];
  price: number | null;
};

type Query = (args: {
  data_source_id: string;
  start_cursor?: string | null;
}) => Promise<QueryDataSourceResponse>;

function databaseClient(
  query: Query,
  update: (args: UpdatePageParameters) => Promise<unknown>,
): Client {
  return {
    dataSources: { query },
    pages: { update },
  } as unknown as Client;
}

function pageWith(id: string, properties: Record<string, unknown>): PageObjectResponse {
  return {
    id,
    object: "page",
    properties,
    url: `https://www.notion.so/${id}`,
  } as unknown as PageObjectResponse;
}

function queryResponse(
  results: unknown[],
  nextCursor: string | null = null,
): QueryDataSourceResponse {
  return {
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
    object: "list",
    results,
  } as unknown as QueryDataSourceResponse;
}

test("readDatabase collects full pages across cursors", async () => {
  const calls: Array<{ data_source_id: string; start_cursor?: string | null }> = [];
  const firstPage = pageWith("page-1", {
    Active: { checkbox: true, id: "active", type: "checkbox" },
    Name: {
      id: "name",
      title: [{ id: "title-1", text: { content: "Alpha" }, type: "text" }],
      type: "title",
    },
    Price: { id: "price", number: 12.5, type: "number" },
  });
  const secondPage = pageWith("page-2", {
    Active: { checkbox: false, id: "active", type: "checkbox" },
    Name: {
      id: "name",
      title: [{ id: "title-2", text: { content: "Beta" }, type: "text" }],
      type: "title",
    },
    Price: { id: "price", number: null, type: "number" },
  });
  const partialPage = { id: "partial", object: "page" };
  const query = async (args: {
    data_source_id: string;
    start_cursor?: string | null;
  }): Promise<QueryDataSourceResponse> => {
    calls.push(args);

    if (args.start_cursor === null || args.start_cursor === undefined) {
      return queryResponse([firstPage, partialPage], "cursor-2");
    }

    return queryResponse([secondPage]);
  };
  const update = async (): Promise<unknown> => undefined;
  const client = databaseClient(query, update);
  const config: NotionDatabaseConfig<Row>[] = [
    { column: "Active", field: "active", read: getCheckbox },
    { column: "Name", field: "name", read: getTitle },
    { column: "Price", field: "price", read: getNumber },
  ];

  const rows = await readDatabase<Row>(client, "data-source-id", config);

  expect(rows).toEqual([
    { active: true, id: "page-1", name: ["Alpha"], price: 12.5 },
    { active: false, id: "page-2", name: ["Beta"], price: null },
  ]);
  expect(calls).toEqual([
    { data_source_id: "data-source-id", start_cursor: undefined },
    { data_source_id: "data-source-id", start_cursor: "cursor-2" },
  ]);
});

test("readDatabase leaves fields without a reader unset", async () => {
  const page = pageWith("page-1", {
    Active: { checkbox: true, id: "active", type: "checkbox" },
    Name: {
      id: "name",
      title: [{ id: "title-1", text: { content: "Alpha" }, type: "text" }],
      type: "title",
    },
    Price: { id: "price", number: 12.5, type: "number" },
  });
  const query = async (): Promise<QueryDataSourceResponse> => queryResponse([page]);
  const update = async (): Promise<unknown> => undefined;
  const client = databaseClient(query, update);
  const config: NotionDatabaseConfig<Row>[] = [
    { column: "Active", field: "active", read: getCheckbox },
    { column: "Name", field: "name", read: getTitle },
    { column: "Price", field: "price" },
  ];

  const rows = await readDatabase<Row>(client, "data-source-id", config);

  expect(rows).toEqual([{ active: true, id: "page-1", name: ["Alpha"] }]);
  expect("price" in rows[0]!).toBe(false);
});

test("readDatabase returns only the page id when no readers are configured", async () => {
  const page = pageWith("page-1", {});
  const query = async (): Promise<QueryDataSourceResponse> => queryResponse([page]);
  const update = async (): Promise<unknown> => undefined;
  const client = databaseClient(query, update);

  const rows = await readDatabase<Row>(client, "data-source-id", []);

  expect(rows).toEqual([{ id: "page-1" }]);
});

test("writeDatabase updates pages before awaiting the sleep callback", async () => {
  const events: string[] = [];
  const sleepResolvers: Array<() => void> = [];
  const query = async (): Promise<QueryDataSourceResponse> => queryResponse([]);
  const update = async (args: UpdatePageParameters): Promise<unknown> => {
    events.push(`update:${args.page_id}`);

    return undefined;
  };
  const sleep = (): Promise<void> => {
    events.push("sleep");

    return new Promise((resolve) => {
      sleepResolvers.push(resolve);
    });
  };
  const client = databaseClient(query, update);
  const rows: NotionDatabaseRow<Row>[] = [
    { active: true, id: "page-1", name: ["Alpha"], price: 12.5 },
    { active: true, id: "page-2", name: ["Beta"], price: 20 },
  ];
  const config: NotionDatabaseConfig<Row>[] = [
    { column: "Price", field: "price", write: setNumber },
  ];

  const pending = writeDatabase(client, rows, config, undefined, sleep);

  await Promise.resolve();

  expect(events).toEqual(["update:page-1", "update:page-2", "sleep", "sleep"]);
  expect(sleepResolvers).toHaveLength(2);

  for (const resolve of sleepResolvers) {
    resolve();
  }

  const summary = await pending;

  expect(summary).toEqual({ skipped: 0, updated: 2 });
});

test("writeDatabase builds properties from configured writers", async () => {
  const updates: UpdatePageParameters[] = [];
  const query = async (): Promise<QueryDataSourceResponse> => queryResponse([]);
  const update = async (args: UpdatePageParameters): Promise<unknown> => {
    updates.push(args);

    return undefined;
  };
  const client = databaseClient(query, update);
  const rows: NotionDatabaseRow<Row>[] = [
    { active: true, id: "page-1", name: ["Alpha"], price: 12.5 },
  ];
  const config: NotionDatabaseConfig<Row>[] = [
    { column: "Active", field: "active", write: setCheckbox },
    { column: "Name", field: "name", write: setTitle },
    { column: "Price", field: "price", read: getNumber },
  ];

  const summary = await writeDatabase(client, rows, config);

  expect(summary).toEqual({ skipped: 0, updated: 1 });
  expect(updates).toEqual([
    {
      page_id: "page-1",
      properties: {
        Active: { checkbox: true, type: "checkbox" },
        Name: {
          title: [{ text: { content: "Alpha" }, type: "text" }],
          type: "title",
        },
      },
    },
  ]);
});

test("writeDatabase skips rows matched by the skip callback", async () => {
  const updates: UpdatePageParameters[] = [];
  const query = async (): Promise<QueryDataSourceResponse> => queryResponse([]);
  const update = async (args: UpdatePageParameters): Promise<unknown> => {
    updates.push(args);

    return undefined;
  };
  const client = databaseClient(query, update);
  const rows: NotionDatabaseRow<Row>[] = [
    { active: false, id: "page-1", name: ["Alpha"], price: 12.5 },
    { active: true, id: "page-2", name: ["Beta"], price: 20 },
  ];
  const config: NotionDatabaseConfig<Row>[] = [
    { column: "Price", field: "price", write: setNumber },
  ];
  const skippedRows: NotionDatabaseRow<Row>[] = [];

  const summary = await writeDatabase(client, rows, config, (row) => {
    skippedRows.push(row);

    return row.id === "page-2";
  });

  expect(summary).toEqual({ skipped: 1, updated: 1 });
  expect(skippedRows).toEqual(rows);
  expect(updates).toEqual([
    {
      page_id: "page-1",
      properties: { Price: { number: 12.5, type: "number" } },
    },
  ]);
});
