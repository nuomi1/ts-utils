import type {
  Client,
  PageObjectResponse,
  QueryDataSourceResponse,
  UpdatePageParameters,
  UpdatePageResponse,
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

function assertClient(client: unknown): asserts client is Client {
  if (typeof client !== "object" || client === null) {
    throw new Error("Client stub must be an object");
  }

  if (!("dataSources" in client) || !("pages" in client)) {
    throw new Error("Client stub must expose dataSources and pages");
  }
}

function assertPageObjectResponse(page: unknown): asserts page is PageObjectResponse {
  if (typeof page !== "object" || page === null || !("object" in page) || page.object !== "page") {
    throw new Error("Expected a page object response");
  }
}

function assertQueryDataSourceResponse(
  response: unknown,
): asserts response is QueryDataSourceResponse {
  if (
    typeof response !== "object" ||
    response === null ||
    !("object" in response) ||
    response.object !== "list"
  ) {
    throw new Error("Expected a query data source response");
  }
}

function databaseClient(
  query: Query,
  update: (args: UpdatePageParameters) => Promise<unknown>,
): Client {
  const client = {
    dataSources: { query },
    pages: { update },
  };

  assertClient(client);

  return client;
}

async function emptyQuery(): Promise<QueryDataSourceResponse> {
  return queryResponse([]);
}

async function noopUpdate(): Promise<unknown> {
  return undefined;
}

function pageWith(id: string, properties: Record<string, unknown>): PageObjectResponse {
  const page = {
    id,
    object: "page",
    properties,
    url: `https://www.notion.so/${id}`,
  };

  assertPageObjectResponse(page);

  return page;
}

function queryResponse(
  results: unknown[],
  nextCursor: string | null = null,
): QueryDataSourceResponse {
  const response = {
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
    object: "list",
    results,
  };

  assertQueryDataSourceResponse(response);

  return response;
}

test("readDatabase collects full pages across cursors", async () => {
  const calls: { data_source_id: string; start_cursor?: string | null }[] = [];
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
  const client = databaseClient(query, noopUpdate);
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
  const client = databaseClient(query, noopUpdate);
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
  const client = databaseClient(query, noopUpdate);

  const rows = await readDatabase<Row>(client, "data-source-id", []);

  expect(rows).toEqual([{ id: "page-1" }]);
});

test("writeDatabase builds properties from configured writers", async () => {
  const updates: UpdatePageParameters[] = [];
  const update = async (args: UpdatePageParameters): Promise<unknown> => {
    updates.push(args);

    return undefined;
  };
  const client = databaseClient(emptyQuery, update);
  const rows: NotionDatabaseRow<Row>[] = [
    { active: true, id: "page-1", name: ["Alpha"], price: 12.5 },
  ];
  const config: NotionDatabaseConfig<Row>[] = [
    { column: "Active", field: "active", write: setCheckbox },
    { column: "Name", field: "name", write: setTitle },
    { column: "Price", field: "price", read: getNumber },
  ];

  await writeDatabase(client, rows, config);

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

test("writeDatabase updates pages sequentially and awaits completion with responses", async () => {
  const events: string[] = [];
  const completionResolvers: (() => void)[] = [];
  const update = async (args: UpdatePageParameters): Promise<unknown> => {
    events.push(`update:${args.page_id}`);

    return pageWith(`updated-${args.page_id}`, {});
  };
  const completion = (response: UpdatePageResponse): Promise<void> => {
    events.push(`completion:${response.id}`);

    return new Promise((resolve) => {
      completionResolvers.push(resolve);
    });
  };
  const client = databaseClient(emptyQuery, update);
  const rows: NotionDatabaseRow<Row>[] = [
    { active: true, id: "page-1", name: ["Alpha"], price: 12.5 },
    { active: true, id: "page-2", name: ["Beta"], price: 20 },
  ];
  const config: NotionDatabaseConfig<Row>[] = [
    { column: "Price", field: "price", write: setNumber },
  ];

  const pending = writeDatabase(client, rows, config, completion);

  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(events).toEqual(["update:page-1", "completion:updated-page-1"]);
  expect(completionResolvers).toHaveLength(1);

  completionResolvers[0]!();

  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(events).toEqual([
    "update:page-1",
    "completion:updated-page-1",
    "update:page-2",
    "completion:updated-page-2",
  ]);
  expect(completionResolvers).toHaveLength(2);

  completionResolvers[1]!();

  await pending;
});
