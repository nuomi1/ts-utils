import type {
  Client,
  PageObjectResponse,
  QueryDataSourceResponse,
  UpdatePageParameters,
} from "@notionhq/client";
import { expect, test, vi } from "vite-plus/test";
import { z } from "zod";

import { stringify } from "../../src/json/canonical-json.ts";
import type { NotionDatabaseConfig, NotionDatabaseRow } from "../../src/notion/database.ts";
import { getPageDatas, setPageDatas } from "../../src/notion/page-data.ts";
import type { NotionContext } from "../../src/notion/page-data.ts";
import { getTitle, setNumber } from "../../src/notion/property.ts";

type Row = {
  active: boolean;
  name: string[];
  price: number | null;
};

const RowSchema = z.object({
  active: z.boolean().default(false),
  name: z.array(z.string()).default([]),
  price: z.number().nullable().default(null),
});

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

test("getPageDatas parses pages and indexes them by sorted keys", async () => {
  const alphaPage = pageWith("page-alpha", {
    Name: {
      id: "name",
      title: [{ id: "title-alpha", text: { content: "Alpha" }, type: "text" }],
      type: "title",
    },
  });
  const betaPage = pageWith("page-beta", {
    Name: {
      id: "name",
      title: [{ id: "title-beta", text: { content: "Beta" }, type: "text" }],
      type: "title",
    },
  });
  const query = async (): Promise<QueryDataSourceResponse> => queryResponse([betaPage, alphaPage]);
  const client = databaseClient(query, noopUpdate);
  const configs: NotionDatabaseConfig<Row>[] = [{ column: "Name", field: "name", read: getTitle }];

  const pages = await getPageDatas({
    client,
    configs,
    dataSourceId: "data-source-id",
    getKey: (pageData) => pageData.name[0] ?? "",
    schema: RowSchema,
  });

  expect([...pages.keys()]).toEqual(["Alpha", "Beta"]);
  expect(pages.get("Alpha")).toEqual({ active: false, name: ["Alpha"], price: null });
});

test("getPageDatas rejects duplicate page keys", async () => {
  const firstPage = pageWith("page-1", {
    Name: {
      id: "name",
      title: [{ id: "title-1", text: { content: "Alpha" }, type: "text" }],
      type: "title",
    },
  });
  const secondPage = pageWith("page-2", {
    Name: {
      id: "name",
      title: [{ id: "title-2", text: { content: "Alpha" }, type: "text" }],
      type: "title",
    },
  });
  const query = async (): Promise<QueryDataSourceResponse> =>
    queryResponse([firstPage, secondPage]);
  const client = databaseClient(query, noopUpdate);
  const configs: NotionDatabaseConfig<Row>[] = [{ column: "Name", field: "name", read: getTitle }];

  const promise = getPageDatas({
    client,
    configs,
    dataSourceId: "data-source-id",
    getKey: (pageData) => pageData.name[0] ?? "",
    schema: RowSchema,
  });

  await expect(promise).rejects.toThrow("Duplicate page key");
});

test("setPageDatas writes updating pages and logs responses", async () => {
  vi.useFakeTimers();
  const random = vi.spyOn(Math, "random").mockReturnValue(0);
  const log = vi.spyOn(console, "log").mockImplementation(() => {});

  try {
    const updates: UpdatePageParameters[] = [];
    const response = pageWith("updated-page-1", {});
    const update = async (args: UpdatePageParameters): Promise<unknown> => {
      updates.push(args);

      return response;
    };
    const client = databaseClient(emptyQuery, update);
    const updatingRow: NotionDatabaseRow<Row> = {
      active: true,
      id: "page-1",
      name: ["Alpha"],
      price: 12.5,
    };
    const skippedRow: NotionDatabaseRow<Row> = {
      active: false,
      id: "page-2",
      name: ["Beta"],
      price: null,
    };
    const context: NotionContext<Row> = {
      pages: new Map([
        ["Alpha", updatingRow],
        ["Beta", skippedRow],
      ]),
      skippedPages: new Map([["Beta", skippedRow]]),
      updatingPages: new Map([["Alpha", updatingRow]]),
    };
    const configs: NotionDatabaseConfig<Row>[] = [
      { column: "Price", field: "price", write: setNumber },
    ];

    const pending = setPageDatas(client, context, configs);

    await vi.advanceTimersByTimeAsync(1000);
    await pending;

    expect(updates).toEqual([
      {
        page_id: "page-1",
        properties: {
          Price: { number: 12.5, type: "number" },
        },
      },
    ]);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(stringify(response));
  } finally {
    log.mockRestore();
    random.mockRestore();
    vi.useRealTimers();
  }
});

test("setPageDatas rejects mismatched page keys before writing", async () => {
  const client = databaseClient(emptyQuery, noopUpdate);
  const row: NotionDatabaseRow<Row> = {
    active: true,
    id: "page-1",
    name: ["Alpha"],
    price: 12.5,
  };
  const context: NotionContext<Row> = {
    pages: new Map([
      ["Alpha", row],
      ["Beta", { ...row, id: "page-2", name: ["Beta"] }],
    ]),
    skippedPages: new Map(),
    updatingPages: new Map([["Alpha", row]]),
  };
  const configs: NotionDatabaseConfig<Row>[] = [
    { column: "Price", field: "price", write: setNumber },
  ];

  const promise = setPageDatas(client, context, configs);

  await expect(promise).rejects.toThrow("Page keys do not match updating plus skipped keys: Beta");
});

test("setPageDatas rejects overlapping updating and skipped keys before writing", async () => {
  const client = databaseClient(emptyQuery, noopUpdate);
  const row: NotionDatabaseRow<Row> = {
    active: true,
    id: "page-1",
    name: ["Alpha"],
    price: 12.5,
  };
  const context: NotionContext<Row> = {
    pages: new Map([["Alpha", row]]),
    skippedPages: new Map([["Alpha", row]]),
    updatingPages: new Map([["Alpha", row]]),
  };
  const configs: NotionDatabaseConfig<Row>[] = [
    { column: "Price", field: "price", write: setNumber },
  ];

  const promise = setPageDatas(client, context, configs);

  await expect(promise).rejects.toThrow("Updating and skipped keys overlap: Alpha");
});
