import { expect, test } from "vite-plus/test";

import { validatePageKeys } from "../../src/notion/validate-page-keys.ts";
import type { NotionContext } from "../../src/notion/validate-page-keys.ts";

function createContext(
  pageKeys: string[],
  updatingKeys: string[],
  skippedKeys: string[],
): NotionContext<string> {
  const toMap = (keys: string[]): Map<string, string> => {
    return new Map(keys.map((key) => [key, key]));
  };

  return {
    pages: toMap(pageKeys),
    skippedPages: toMap(skippedKeys),
    updatingPages: toMap(updatingKeys),
  };
}

test("validatePageKeys accepts page keys equal to updating plus skipped", () => {
  const context = createContext(["a", "b", "c"], ["a", "b"], ["c"]);

  expect(() => validatePageKeys(context)).not.toThrow();
});

test("validatePageKeys throws when page keys are not covered", () => {
  const context = createContext(["a", "b", "c"], ["a"], ["b"]);

  expect(() => validatePageKeys(context)).toThrow(
    "Page keys do not match updating plus skipped keys: c",
  );
});

test("validatePageKeys throws when updating and skipped keys overlap", () => {
  const context = createContext(["a", "b"], ["a"], ["a", "b"]);

  expect(() => validatePageKeys(context)).toThrow("Updating and skipped keys overlap: a");
});
