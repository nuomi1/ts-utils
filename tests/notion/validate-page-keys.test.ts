import { expect, test } from "vite-plus/test";

import { validatePageKeys } from "../../src/notion/validate-page-keys.ts";

test("validatePageKeys accepts page keys equal to updating plus skipped", () => {
  expect(() => validatePageKeys(["a", "b", "c"], ["a", "b"], ["c"])).not.toThrow();
});

test("validatePageKeys throws when page keys are not covered", () => {
  expect(() => validatePageKeys(["a", "b", "c"], ["a"], ["b"])).toThrow(
    "Page keys do not match updating plus skipped keys: c",
  );
});

test("validatePageKeys throws when updating and skipped keys overlap", () => {
  expect(() => validatePageKeys(["a", "b"], ["a"], ["a", "b"])).toThrow(
    "Updating and skipped keys overlap: a",
  );
});
