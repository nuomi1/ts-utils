import { expect, test } from "vite-plus/test";

import { stringify } from "../../src/json/canonical-json.ts";

test("stringify sorts keys and indents with two spaces", () => {
  const input = Object.fromEntries([
    ["b", 1],
    [
      "a",
      Object.fromEntries([
        ["d", 2],
        ["c", 3],
      ]),
    ],
  ]);
  expect(stringify(input)).toBe('{\n  "a": {\n    "c": 3,\n    "d": 2\n  },\n  "b": 1\n}\n');
});

test("stringify keeps array order and appends a trailing newline", () => {
  expect(stringify([3, 2, 1])).toBe("[\n  3,\n  2,\n  1\n]\n");
});

test("stringify returns only a newline for undefined", () => {
  expect(stringify(undefined)).toBe("\n");
});
