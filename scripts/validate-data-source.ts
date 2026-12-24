#!/usr/bin/env node
import { isDeepStrictEqual } from "node:util";

import { Client, isFullPage, iteratePaginatedAPI } from "@notionhq/client";
import type {
  AnnotationResponse,
  PageObjectResponse,
  RichTextItemResponse,
} from "@notionhq/client";
import { runMain } from "citty";
import { z } from "zod";

import { defineCommand } from "../src/citty/define-command.ts";
import { stringify } from "../src/json/canonical-json.ts";

const DEFAULT_ANNOTATIONS: AnnotationResponse = {
  bold: false,
  code: false,
  color: "default",
  italic: false,
  strikethrough: false,
  underline: false,
};

function validateRichTextProperty(propertyName: string, richText: RichTextItemResponse[]): void {
  if (richText.length === 0) {
    return;
  }

  if (richText.length > 1) {
    throw new Error(
      `rich_text should have at most one element, got "${richText.length}" for property "${propertyName}"`,
    );
  }

  const element = richText[0]!;

  if (element.href !== null) {
    throw new Error(
      `rich_text element href should be null, got "${element.href}" for property "${propertyName}"`,
    );
  }

  if (!isDeepStrictEqual(element.annotations, DEFAULT_ANNOTATIONS)) {
    throw new Error(
      `rich_text element annotations should be ${stringify(DEFAULT_ANNOTATIONS)}, got ${stringify(element.annotations)} for property "${propertyName}"`,
    );
  }

  if (element.type !== "text") {
    throw new Error(
      `rich_text element type should be "text", got "${element.type}" for property "${propertyName}"`,
    );
  }

  if (element.text.link !== null) {
    throw new Error(
      `rich_text element text.link should be null, got "${stringify(element.text.link)}" for property "${propertyName}"`,
    );
  }
}

function validatePageProperties(properties: PageObjectResponse["properties"]): void {
  for (const [propertyName, property] of Object.entries(properties)) {
    if (property.type === "title") {
      validateRichTextProperty(propertyName, property.title);
    }

    if (property.type === "rich_text") {
      validateRichTextProperty(propertyName, property.rich_text);
    }

    if (property.type === "rollup") {
      throw new Error(`rollup property "${propertyName}" is not supported`);
    }
  }
}

async function validateDataSource(client: Client, dataSourceId: string): Promise<void> {
  for await (const page of iteratePaginatedAPI(client.dataSources.query, {
    data_source_id: dataSourceId,
  })) {
    if (!isFullPage(page)) {
      throw new Error(`page "${page.id}" is not a full page`);
    }

    validatePageProperties(page.properties);
  }
}

const main = defineCommand({
  args: z.object({
    dataSourceId: z.string().meta({ description: "Notion data source ID" }),
    secretToken: z.string().meta({ description: "Notion secret token" }),
  }),
  meta: {
    description: "Validate title/rich_text property constraints of a Notion data source",
    name: "validate-data-source",
  },
  async run({ args }) {
    const client = new Client({ auth: args.secretToken });

    await validateDataSource(client, args.dataSourceId);
  },
});

await runMain(main);
