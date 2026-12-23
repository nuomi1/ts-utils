import type { PageObjectResponse } from "@notionhq/client";
import { expect, test } from "vite-plus/test";
import { z } from "zod";

import {
  getCheckbox,
  getDate,
  getFormulaBoolean,
  getFormulaDate,
  getFormulaNumber,
  getFormulaString,
  getMultiSelect,
  getNumber,
  getRelation,
  getRichText,
  getSelect,
  getTitle,
  getURL,
  setCheckbox,
  setDate,
  setMultiSelect,
  setNumber,
  setRelation,
  setRichText,
  setSelect,
  setTitle,
  setURL,
} from "../../src/notion/property.ts";

function assertPageObjectResponse(page: unknown): asserts page is PageObjectResponse {
  if (typeof page !== "object" || page === null || !("object" in page) || page.object !== "page") {
    throw new Error("Expected a page object response");
  }
}

function pageWith(properties: Record<string, unknown>): PageObjectResponse {
  const page = {
    id: "page-id",
    object: "page",
    properties,
  };

  assertPageObjectResponse(page);

  return page;
}

test("getCheckbox returns the checkbox value", () => {
  const page = pageWith({
    Done: { checkbox: true, id: "done", type: "checkbox" },
    Empty: { checkbox: false, id: "empty", type: "checkbox" },
  });

  expect(getCheckbox(page, "Done")).toBe(true);
  expect(getCheckbox(page, "Empty")).toBe(false);
});

test("getDate returns the date or null", () => {
  const page = pageWith({
    Created: {
      date: { end: null, start: "2026-12-18", time_zone: null },
      id: "created",
      type: "date",
    },
    Empty: { date: null, id: "empty", type: "date" },
    Range: {
      date: { end: "2026-12-20", start: "2026-12-18", time_zone: "Asia/Shanghai" },
      id: "range",
      type: "date",
    },
  });

  expect(getDate(page, "Created")).toEqual({
    end: null,
    start: "2026-12-18",
    time_zone: null,
  });
  expect(getDate(page, "Range")).toEqual({
    end: "2026-12-20",
    start: "2026-12-18",
    time_zone: "Asia/Shanghai",
  });
  expect(getDate(page, "Empty")).toBeNull();
});

test("getFormulaBoolean rejects properties that are not a boolean formula", () => {
  const page = pageWith({
    Count: {
      formula: { number: 1, type: "number" },
      id: "count",
      type: "formula",
    },
    Link: { id: "link", type: "url", url: "https://example.com" },
  });

  expect(() => getFormulaBoolean(page, "Count")).toThrow(/is not of type formula.boolean/);
  expect(() => getFormulaBoolean(page, "Link")).toThrow(/is not of type formula/);
});

test("getFormulaBoolean returns the boolean formula or null", () => {
  const page = pageWith({
    Active: {
      formula: { boolean: true, type: "boolean" },
      id: "active",
      type: "formula",
    },
    Empty: {
      formula: { boolean: null, type: "boolean" },
      id: "empty",
      type: "formula",
    },
  });

  expect(getFormulaBoolean(page, "Active")).toBe(true);
  expect(getFormulaBoolean(page, "Empty")).toBeNull();
});

test("getFormulaDate rejects properties that are not a date formula", () => {
  const page = pageWith({
    Count: {
      formula: { number: 1, type: "number" },
      id: "count",
      type: "formula",
    },
    Link: { id: "link", type: "url", url: "https://example.com" },
  });

  expect(() => getFormulaDate(page, "Count")).toThrow(/is not of type formula.date/);
  expect(() => getFormulaDate(page, "Link")).toThrow(/is not of type formula/);
});

test("getFormulaDate returns the formula date or null", () => {
  const page = pageWith({
    Due: {
      formula: {
        date: { end: "2026-12-20", start: "2026-12-18", time_zone: "Asia/Shanghai" },
        type: "date",
      },
      id: "due",
      type: "formula",
    },
    Empty: {
      formula: { date: null, type: "date" },
      id: "empty",
      type: "formula",
    },
  });

  expect(getFormulaDate(page, "Due")).toEqual({
    end: "2026-12-20",
    start: "2026-12-18",
    time_zone: "Asia/Shanghai",
  });
  expect(getFormulaDate(page, "Empty")).toBeNull();
});

test("getFormulaNumber rejects properties that are not a number formula", () => {
  const page = pageWith({
    Code: {
      formula: { string: "F001", type: "string" },
      id: "code",
      type: "formula",
    },
    Link: { id: "link", type: "url", url: "https://example.com" },
  });

  expect(() => getFormulaNumber(page, "Code")).toThrow(/is not of type formula.number/);
  expect(() => getFormulaNumber(page, "Link")).toThrow(/is not of type formula/);
});

test("getFormulaNumber returns the number formula or null", () => {
  const page = pageWith({
    Empty: {
      formula: { number: null, type: "number" },
      id: "empty",
      type: "formula",
    },
    Total: {
      formula: { number: 12.5, type: "number" },
      id: "total",
      type: "formula",
    },
  });

  expect(getFormulaNumber(page, "Total")).toBe(12.5);
  expect(getFormulaNumber(page, "Empty")).toBeNull();
});

test("getFormulaString rejects properties that are not a string formula", () => {
  const page = pageWith({
    Count: {
      formula: { number: 1, type: "number" },
      id: "count",
      type: "formula",
    },
    Link: { id: "link", type: "url", url: "https://example.com" },
  });

  expect(() => getFormulaString(page, "Count")).toThrow(/is not of type formula.string/);
  expect(() => getFormulaString(page, "Link")).toThrow(/is not of type formula/);
});

test("getFormulaString returns the string formula or null", () => {
  const page = pageWith({
    Code: {
      formula: { string: "F001", type: "string" },
      id: "code",
      type: "formula",
    },
    Empty: {
      formula: { string: null, type: "string" },
      id: "empty",
      type: "formula",
    },
  });

  expect(getFormulaString(page, "Code")).toBe("F001");
  expect(getFormulaString(page, "Empty")).toBeNull();
});

test("getMultiSelect returns the selected option names", () => {
  const page = pageWith({
    Empty: { id: "empty", multi_select: [], type: "multi_select" },
    Plans: {
      id: "plans",
      multi_select: [
        { id: "option-1", name: "A" },
        { id: "option-2", name: "B" },
      ],
      type: "multi_select",
    },
  });

  expect(getMultiSelect(page, "Plans", z.enum(["A", "B"]))).toEqual(["A", "B"]);
  expect(getMultiSelect(page, "Empty", z.enum(["A", "B"]))).toEqual([]);
});

test("getNumber returns the number or null", () => {
  const page = pageWith({
    Empty: { id: "empty", number: null, type: "number" },
    Price: { id: "price", number: 12.5, type: "number" },
  });

  expect(getNumber(page, "Price")).toBe(12.5);
  expect(getNumber(page, "Empty")).toBeNull();
});

test("getRelation returns the referenced page ids", () => {
  const page = pageWith({
    Related: {
      id: "related",
      relation: [{ id: "page-1" }, { id: "page-2" }],
      type: "relation",
    },
  });

  expect(getRelation(page, "Related")).toEqual(["page-1", "page-2"]);
});

test("getRichText rejects rich text items that are not text", () => {
  const page = pageWith({
    Note: {
      id: "note",
      rich_text: [{ text: { content: "hello" }, type: "text" }, { type: "mention" }],
      type: "rich_text",
    },
  });

  expect(() => getRichText(page, "Note")).toThrow(/is not of type rich_text.text/);
});

test("getRichText returns an empty array when rich_text is empty", () => {
  const page = pageWith({
    Note: { id: "note", rich_text: [], type: "rich_text" },
  });

  expect(getRichText(page, "Note")).toEqual([]);
});

test("getRichText returns the content of each text segment", () => {
  const page = pageWith({
    Note: {
      id: "note",
      rich_text: [
        { text: { content: "hello " }, type: "text" },
        { text: { content: "world" }, type: "text" },
      ],
      type: "rich_text",
    },
  });

  expect(getRichText(page, "Note")).toEqual(["hello ", "world"]);
});

test("getSelect returns the selected option name or null", () => {
  const page = pageWith({
    Empty: { id: "empty", select: null, type: "select" },
    Status: { id: "status", select: { name: "Ready" }, type: "select" },
  });

  expect(getSelect(page, "Status", z.enum(["Ready", "Done"]))).toBe("Ready");
  expect(getSelect(page, "Empty", z.enum(["Ready", "Done"]))).toBeNull();
});

test("getters reject missing columns", () => {
  const page = pageWith({});

  expect(() => getTitle(page, "Name")).toThrow(/does not exist on page "page-id"/);
});

test("getters reject properties with an unexpected type", () => {
  const page = pageWith({
    Name: { id: "name", type: "url", url: "https://example.com" },
  });

  expect(() => getTitle(page, "Name")).toThrow(/is not of type title/);
});

test("getTitle rejects title items that are not text", () => {
  const page = pageWith({
    Name: {
      id: "name",
      title: [{ text: { content: "Hello " }, type: "text" }, { type: "mention" }],
      type: "title",
    },
  });

  expect(() => getTitle(page, "Name")).toThrow(/is not of type title.text/);
});

test("getTitle returns an empty array when the title is empty", () => {
  const page = pageWith({
    Name: { id: "name", title: [], type: "title" },
  });

  expect(getTitle(page, "Name")).toEqual([]);
});

test("getTitle returns the content of each text segment", () => {
  const page = pageWith({
    Name: {
      id: "name",
      title: [
        { text: { content: "Hello " }, type: "text" },
        { text: { content: "World" }, type: "text" },
      ],
      type: "title",
    },
  });

  expect(getTitle(page, "Name")).toEqual(["Hello ", "World"]);
});

test("getURL returns the url or null", () => {
  const page = pageWith({
    Empty: { id: "empty", type: "url", url: null },
    Link: { id: "link", type: "url", url: "https://example.com" },
  });

  expect(getURL(page, "Link")).toBe("https://example.com");
  expect(getURL(page, "Empty")).toBeNull();
});

test("setCheckbox builds a checkbox payload", () => {
  expect(setCheckbox(true)).toEqual({ checkbox: true, type: "checkbox" });
  expect(setCheckbox(false)).toEqual({ checkbox: false, type: "checkbox" });
});

test("setDate builds a date payload and clears it with null", () => {
  expect(setDate({ start: "2026-12-18" })).toEqual({
    date: { start: "2026-12-18" },
    type: "date",
  });
  expect(setDate({ end: "2026-12-20", start: "2026-12-18", time_zone: "Asia/Shanghai" })).toEqual({
    date: { end: "2026-12-20", start: "2026-12-18", time_zone: "Asia/Shanghai" },
    type: "date",
  });
  expect(setDate(null)).toEqual({ date: null, type: "date" });
});

test("setMultiSelect builds a multi-select payload and clears it with null", () => {
  expect(setMultiSelect(["A", "B"])).toEqual({
    multi_select: [{ name: "A" }, { name: "B" }],
    type: "multi_select",
  });
  expect(setMultiSelect(null)).toEqual({ multi_select: [], type: "multi_select" });
});

test("setNumber builds a number payload and clears it with null", () => {
  expect(setNumber(12.5)).toEqual({ number: 12.5, type: "number" });
  expect(setNumber(null)).toEqual({ number: null, type: "number" });
});

test("setRelation builds a relation payload and clears it with null", () => {
  expect(setRelation(["page-1", "page-2"])).toEqual({
    relation: [{ id: "page-1" }, { id: "page-2" }],
    type: "relation",
  });
  expect(setRelation(null)).toEqual({ relation: [], type: "relation" });
});

test("setRichText builds a rich_text payload and clears it with null", () => {
  expect(setRichText(["hello", "world"])).toEqual({
    rich_text: [
      { text: { content: "hello" }, type: "text" },
      { text: { content: "world" }, type: "text" },
    ],
    type: "rich_text",
  });
  expect(setRichText(null)).toEqual({ rich_text: [], type: "rich_text" });
});

test("setSelect builds a select payload and clears it with null", () => {
  expect(setSelect("Ready")).toEqual({ select: { name: "Ready" }, type: "select" });
  expect(setSelect(null)).toEqual({ select: null, type: "select" });
});

test("setTitle builds a title payload and clears it with null", () => {
  expect(setTitle(["Hello", "World"])).toEqual({
    title: [
      { text: { content: "Hello" }, type: "text" },
      { text: { content: "World" }, type: "text" },
    ],
    type: "title",
  });
  expect(setTitle(null)).toEqual({ title: [], type: "title" });
});

test("setURL builds a url payload and clears it with null", () => {
  expect(setURL("https://example.com")).toEqual({ type: "url", url: "https://example.com" });
  expect(setURL(null)).toEqual({ type: "url", url: null });
});
