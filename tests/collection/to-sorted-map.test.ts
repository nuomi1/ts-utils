import { expect, test } from "vite-plus/test";

import { toSortedMap } from "../../src/collection/to-sorted-map.ts";

test("toSortedMap builds a map sorted by key", () => {
  const items = [
    { id: "c", name: "third" },
    { id: "a", name: "first" },
    { id: "b", name: "second" },
  ];

  const map = toSortedMap(items, (item) => item.id);

  expect([...map.keys()]).toEqual(["a", "b", "c"]);
  expect(map.get("a")).toEqual({ id: "a", name: "first" });
  expect(map.get("b")).toEqual({ id: "b", name: "second" });
  expect(map.get("c")).toEqual({ id: "c", name: "third" });
});

test("toSortedMap keeps the later item when keys collide", () => {
  const items = [
    { id: "a", name: "first" },
    { id: "a", name: "second" },
  ];

  const map = toSortedMap(items, (item) => item.id);

  expect(map.size).toBe(1);
  expect(map.get("a")).toEqual({ id: "a", name: "second" });
});

test("toSortedMap returns an empty map for an empty array", () => {
  const map = toSortedMap([], (item) => item);

  expect(map.size).toBe(0);
});
