import type { PageObjectResponse, UpdatePageParameters } from "@notionhq/client";
import type { z } from "zod";

/** A property value read from a Notion page response. */
export type NotionPagePropertyResponse = PageObjectResponse["properties"][string];

/** A property payload accepted by a Notion page update. */
export type NotionPagePropertyRequest = NonNullable<UpdatePageParameters["properties"]>[string];

function readProperty(page: PageObjectResponse, column: string): NotionPagePropertyResponse {
  const value = page.properties[column];

  if (value === undefined) {
    throw new Error(`Property "${column}" does not exist on page "${page.id}"`);
  }

  return value;
}

function mismatch(column: string, page: PageObjectResponse, expected: string): never {
  throw new Error(`Property "${column}" on page "${page.id}" is not of type ${expected}`);
}

/** Read a checkbox property. */
export function getCheckbox(page: PageObjectResponse, column: string): boolean {
  const value = readProperty(page, column);

  if (value.type === "checkbox") {
    return value.checkbox;
  }

  return mismatch(column, page, "checkbox");
}

/** Read the start date of a date property; returns null when blank. */
export function getDate(page: PageObjectResponse, column: string): string | null {
  const value = readProperty(page, column);

  if (value.type === "date") {
    const start = value.date?.start ?? null;

    return start;
  }

  return mismatch(column, page, "date");
}

/** Read a boolean formula property; returns null when the formula result is null. */
export function getFormulaBoolean(page: PageObjectResponse, column: string): boolean | null {
  const value = readProperty(page, column);

  if (value.type === "formula") {
    if (value.formula.type === "boolean") {
      return value.formula.boolean;
    }

    return mismatch(column, page, "formula.boolean");
  }

  return mismatch(column, page, "formula");
}

/** Read the start date of a date formula property; returns null when blank. */
export function getFormulaDate(page: PageObjectResponse, column: string): string | null {
  const value = readProperty(page, column);

  if (value.type === "formula") {
    if (value.formula.type === "date") {
      const start = value.formula.date?.start ?? null;

      return start;
    }

    return mismatch(column, page, "formula.date");
  }

  return mismatch(column, page, "formula");
}

/** Read a number formula property; returns null when the formula result is null. */
export function getFormulaNumber(page: PageObjectResponse, column: string): number | null {
  const value = readProperty(page, column);

  if (value.type === "formula") {
    if (value.formula.type === "number") {
      return value.formula.number;
    }

    return mismatch(column, page, "formula.number");
  }

  return mismatch(column, page, "formula");
}

/** Read a string formula property; returns null when the formula result is null. */
export function getFormulaString(page: PageObjectResponse, column: string): string | null {
  const value = readProperty(page, column);

  if (value.type === "formula") {
    if (value.formula.type === "string") {
      return value.formula.string;
    }

    return mismatch(column, page, "formula.string");
  }

  return mismatch(column, page, "formula");
}

/** Read the option names of a multi-select property; returns an empty array when blank. */
export function getMultiSelect<T extends string>(
  page: PageObjectResponse,
  column: string,
  schema: z.ZodType<T>,
): T[] {
  const value = readProperty(page, column);

  if (value.type === "multi_select") {
    const names = value.multi_select.map((item) => item.name);
    const selected = names.map((name) => schema.parse(name));

    return selected;
  }

  return mismatch(column, page, "multi_select");
}

/** Read a number property as-is; returns null when blank. */
export function getNumber(page: PageObjectResponse, column: string): number | null {
  const value = readProperty(page, column);

  if (value.type === "number") {
    return value.number;
  }

  return mismatch(column, page, "number");
}

/** Read the page ids referenced by a relation property; returns an empty array when blank. */
export function getRelation(page: PageObjectResponse, column: string): string[] {
  const value = readProperty(page, column);

  if (value.type === "relation") {
    const relations = value.relation;
    const ids = relations.map((item) => item.id);

    return ids;
  }

  return mismatch(column, page, "relation");
}

/** Read a rich text property as the content of each text segment; returns an empty array when blank. */
export function getRichText(page: PageObjectResponse, column: string): string[] {
  const value = readProperty(page, column);

  if (value.type === "rich_text") {
    const richTexts = value.rich_text.filter((item) => item.type === "text");
    const contents = richTexts.map((item) => item.text.content);

    if (richTexts.length !== value.rich_text.length) {
      return mismatch(column, page, "rich_text.text");
    }

    return contents;
  }

  return mismatch(column, page, "rich_text");
}

/** Read a select option name; returns null when no option is selected. */
export function getSelect<T extends string>(
  page: PageObjectResponse,
  column: string,
  schema: z.ZodType<T>,
): T | null {
  const value = readProperty(page, column);

  if (value.type === "select") {
    const name = value.select?.name ?? null;

    if (name === null) {
      return null;
    }

    const selected = schema.parse(name);

    return selected;
  }

  return mismatch(column, page, "select");
}

/** Read a title property as the content of each text segment; returns an empty array when blank. */
export function getTitle(page: PageObjectResponse, column: string): string[] {
  const value = readProperty(page, column);

  if (value.type === "title") {
    const titles = value.title.filter((item) => item.type === "text");
    const contents = titles.map((item) => item.text.content);

    if (titles.length !== value.title.length) {
      return mismatch(column, page, "title.text");
    }

    return contents;
  }

  return mismatch(column, page, "title");
}

/** Read a URL property; returns null when blank. */
export function getURL(page: PageObjectResponse, column: string): string | null {
  const value = readProperty(page, column);

  if (value.type === "url") {
    return value.url;
  }

  return mismatch(column, page, "url");
}

/** Build a checkbox property payload. */
export function setCheckbox(value: boolean): NotionPagePropertyRequest {
  return {
    checkbox: value,
    type: "checkbox",
  };
}

/** Build a date property payload using the start date; null clears the value. */
export function setDate(value: string | null): NotionPagePropertyRequest {
  return {
    date: value === null ? null : { start: value },
    type: "date",
  };
}

/** Build a multi-select property payload; null clears the value. */
export function setMultiSelect(value: string[] | null): NotionPagePropertyRequest {
  return {
    multi_select: value?.map((v) => ({ name: v })) ?? [],
    type: "multi_select",
  };
}

/** Build a number property payload; null clears the value. */
export function setNumber(value: number | null): NotionPagePropertyRequest {
  return {
    number: value,
    type: "number",
  };
}

/** Build a relation property payload referencing the given page ids; null clears the value. */
export function setRelation(value: string[] | null): NotionPagePropertyRequest {
  return {
    relation: value?.map((v) => ({ id: v })) ?? [],
    type: "relation",
  };
}

/** Build a rich text property payload from plain text segments; null clears the value. */
export function setRichText(value: string[] | null): NotionPagePropertyRequest {
  return {
    rich_text: value?.map((v) => ({ text: { content: v }, type: "text" })) ?? [],
    type: "rich_text",
  };
}

/** Build a select property payload; null clears the value. */
export function setSelect(value: string | null): NotionPagePropertyRequest {
  return {
    select: value === null ? null : { name: value },
    type: "select",
  };
}

/** Build a title property payload from plain text segments; null clears the value. */
export function setTitle(value: string[] | null): NotionPagePropertyRequest {
  return {
    title: value?.map((v) => ({ text: { content: v }, type: "text" })) ?? [],
    type: "title",
  };
}

/** Build a URL property payload; null clears the value. */
export function setURL(value: string | null): NotionPagePropertyRequest {
  return {
    type: "url",
    url: value,
  };
}
